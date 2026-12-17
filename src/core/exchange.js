import {readProject,validateProject} from './project.js';
/**
 * 导出 / 导入（B-41 / A15）：任务板打包为单文件 bundle，可跨工作区/新环境还原。
 * 契约：docs/dsh-compass 技术方案 v1.19 §12.5。
 *
 * 约束：
 * - 导出只读、不修改任何数据；包含 tree + baseline 原文 + 全部存在的详情/备注。
 * - 导入只允许目标板为空（未初始化或空板），不做合并；整段在 Store.run（写锁）内，
 *   失败回滚到导入前状态（未初始化目标删除新建目录；空板目标重写空树/空基线）。
 * - bundle 里的原路径只作展示，不用于定位（§4.1）。
 */

import fs from "node:fs/promises";
import path from "node:path";

import { emptyBaseline, parseBaseline } from "./baseline.js";
import { CODES, CompassError, fail, failAggregate } from "./errors.js";
import { assertId } from "./ids.js";
import { Store } from "./store.js";
import { emptyTree, syncRequirementExecStates, validateTree } from "./tree.js";

export const BUNDLE_FORMAT = "dsh-taskboard-bundle";
export const BUNDLE_SCHEMA = 1;
export const MAX_BUNDLE_BYTES = 20 * 1024 * 1024;
export const MAX_DETAIL_BYTES = 2 * 1024 * 1024;

/**
 * 遍历树节点（不含 project 根）。
 * @param {any} tree
 * @param {(node: any) => void} visit
 */
function walkNodes(tree, visit) {
  const walk = (node) => {
    for (const child of node.children ?? []) {
      visit(child);
      walk(child);
    }
  };
  walk(tree?.root ?? { children: [] });
}

/**
 * @param {any} tree
 * @returns {string[]}
 */
function nodeIdsOf(tree) {
  const ids = [];
  walkNodes(tree, (node) => ids.push(node.id));
  return ids;
}

/**
 * @param {any} tree
 * @returns {number}
 */
function countNodes(tree) {
  return nodeIdsOf(tree).length;
}

/**
 * 组装导出包（只读）。
 * @param {import("./store.js").Store} store
 * @param {{now?: () => Date, pluginVersion?: string}} [options]
 */
export async function buildBundle(store, options = {}) {
  const now = options.now ?? (() => new Date());
  return store.run(async () => {
    const project = await readProject(store);
    const meta = await store.readMeta();
    const tree = await store.readTree();
    const { raw } = await store.readBaseline();
    /** 只包含存在的详情/备注文件（缺省视为空，减小包体） */
    /** @type {Record<string, {md: string, note: string}>} */
    const details = {};
    for (const id of nodeIdsOf(tree)) {
      const [md, note] = await Promise.all([store.readDetail(id), store.readNote(id)]);
      if (md !== "" || note !== "") details[id] = { md, note };
    }
    return {
      format: BUNDLE_FORMAT,
      ...(project.revision ? {project} : {}),
      schema: BUNDLE_SCHEMA,
      exported_at: now().toISOString(),
      plugin_version: options.pluginVersion ?? store.pluginVersion,
      workspace: {
        workspace_id: store.workspaceId,
        name: meta.workspace_name ?? store.workspaceName,
        original_path: meta.original_path ?? store.workspacePath
      },
      meta,
      tree,
      baseline: { raw },
      details
    };
  });
}

/**
 * 校验 bundle（不写任何数据）；返回规范化后的中间形态。
 * @param {any} bundle
 * @param {{maxBytes?: number}} [options]
 */
export function validateBundle(bundle, options = {}) {
  const maxBytes = options.maxBytes ?? MAX_BUNDLE_BYTES;
  // 结构性前置（无法继续）：不是对象 / 格式不对 / schema 不对——这些给单条 + 下一步
  if (!bundle || typeof bundle !== "object" || Array.isArray(bundle)) {
    fail(
      CODES.INVALID_ARG,
      '导入包必须是 JSON 对象。下一步：确认导入的是「导出任务板」生成的文件，而不是空文件或别的内容。'
    );
  }
  if (bundle.format !== BUNDLE_FORMAT) {
    fail(
      CODES.INVALID_ARG,
      `导入包格式不匹配：期望 ${BUNDLE_FORMAT}，实际 ${String(bundle.format ?? "(空)")}。下一步：在任务板重新「导出」一份再导入。`
    );
  }
  const schema = Number(bundle.schema);
  if (!Number.isInteger(schema) || schema < 1) {
    fail(CODES.INVALID_ARG, `导入包 schema 非法：${String(bundle.schema ?? "(空)")}。下一步：重新导出后再导入。`);
  }
  if (schema > BUNDLE_SCHEMA) {
    fail(
      CODES.SCHEMA_VERSION,
      `导入包 schema=${schema} 高于当前插件支持的 ${BUNDLE_SCHEMA}。下一步：升级插件后重试。`
    );
  }

  // 树不合法 ⇒ 其余检查全部依赖它，直接单条报，并说明后续检查已跳过（不制造级联噪音）
  let tree;
  try {
    tree = validateTree(bundle.tree);
  } catch (err) {
    const code = err instanceof CompassError ? err.code : CODES.STORE_CORRUPT;
    const reason = err instanceof Error ? err.message : String(err);
    failAggregate(
      code,
      `导入包中的任务树不合法：${reason}`,
      [{ code, message: `导入包中的任务树不合法：${reason}` }],
      '修正任务树后重新导入；树不合法时其余检查已跳过。本次未写入任何数据。'
    );
  }

  const treeIds = new Set(nodeIdsOf(tree));
  const requirementIds = new Set(
    (tree.root.children ?? []).filter((node) => node.kind === "requirement").map((node) => node.id)
  );

  // v1.61 /〔B-89〕：以下检查**逐项收集**，最后一次性报全（import 是天然多项输入）
  /** @type {Array<{code: string, message: string, details?: any}>} */
  const problems = [];
  const add = (code, message, details) => problems.push({ code, message, ...(details ? { details } : {}) });

  let baselineRaw = "";
  let model = parseBaseline("");
  if (bundle.baseline !== undefined) {
    if (!bundle.baseline || typeof bundle.baseline !== "object" || typeof bundle.baseline.raw !== "string") {
      add(CODES.INVALID_ARG, '导入包 baseline 必须是 {raw: string}（缺了基线，需求原话就恢复不了）');
    } else {
      baselineRaw = bundle.baseline.raw;
      try {
        model = parseBaseline(baselineRaw);
      } catch (err) {
        add(CODES.STORE_CORRUPT, `导入包 baseline 解析失败：${err instanceof Error ? err.message : String(err)}`);
        model = null;
      }
    }
  }
  if (model) {
    const baselineIds = new Set(model.requirements.map((req) => req.id));
    const missingInTree = [...baselineIds].filter((id) => !requirementIds.has(id));
    const missingInBaseline = [...requirementIds].filter((id) => !baselineIds.has(id));
    if (missingInTree.length > 0 || missingInBaseline.length > 0) {
      add(
        CODES.STORE_CORRUPT,
        `导入包不一致：任务树需求集合与基线需求集合必须完全相同（树里缺 ${missingInTree.join("、") || "无"}；基线里缺 ${missingInBaseline.join("、") || "无"}）`,
        { missing_in_tree: missingInTree, missing_in_baseline: missingInBaseline }
      );
    }
  }

  /** @type {Record<string, {md: string, note: string}>} */
  const details = {};
  let detailBytes = 0;
  const rawDetails = bundle.details ?? {};
  if (typeof rawDetails !== "object" || Array.isArray(rawDetails)) {
    add(CODES.INVALID_ARG, "导入包 details 必须是对象");
  } else {
    for (const [id, entry] of Object.entries(rawDetails)) {
      try {
        assertId(id);
      } catch {
        add(CODES.INVALID_ARG, `导入包 details 的 id 非法：${id}`);
        continue;
      }
      if (!treeIds.has(id)) {
        add(CODES.STORE_CORRUPT, `导入包 details 中的 id 不在任务树中：${id}`);
        continue;
      }
      const md = entry?.md ?? "";
      const note = entry?.note ?? "";
      if (typeof md !== "string" || typeof note !== "string") {
        add(CODES.INVALID_ARG, `导入包 details.${id} 的 md/note 必须是字符串`);
        continue;
      }
      const bytes = Buffer.byteLength(md, "utf8") + Buffer.byteLength(note, "utf8");
      if (bytes > MAX_DETAIL_BYTES) {
        add(CODES.INVALID_ARG, `导入包 details.${id} 超过单文件上限（${MAX_DETAIL_BYTES} 字节，实际 ${bytes}）`);
        continue;
      }
      detailBytes += bytes;
      details[id] = { md, note };
    }
  }
  if (detailBytes > maxBytes) {
    add(CODES.INVALID_ARG, `导入包内容超过上限（${maxBytes} 字节，实际 ${detailBytes}）`);
  }

  if (problems.length > 0) {
    failAggregate(
      problems[0].code,
      problems[0].message,
      problems,
      '按上面逐条修正后重新导入（必须显式传 confirm:"IMPORT"）；本次未写入任何数据。'
    );
  }

  const meta = bundle.meta && typeof bundle.meta === "object" ? bundle.meta : {};
  const workspace = bundle.workspace && typeof bundle.workspace === "object" ? bundle.workspace : {};
  return {
    schema,
    exported_at: typeof bundle.exported_at === "string" ? bundle.exported_at : null,
    plugin_version: typeof bundle.plugin_version === "string" ? bundle.plugin_version : null,
    workspace: {
      workspace_id: typeof workspace.workspace_id === "string" ? workspace.workspace_id : null,
      name: typeof workspace.name === "string" ? workspace.name : null,
      original_path: typeof workspace.original_path === "string" ? workspace.original_path : null
    },
    project: bundle.project === undefined ? null : validateProject(bundle.project),
    source_created_at: typeof meta.created_at === "string" ? meta.created_at : null,
    tree,
    baseline: { raw: baselineRaw, model },
    details
  };
}

/**
 * @param {string[]} ids
 */
function safeDetailIds(ids) {
  return ids.filter((id) => {
    try {
      assertId(id);
      return true;
    } catch {
      return false;
    }
  });
}

/**
 * 目标板是否为空：未初始化，或树无节点且基线无需求。
 * @param {Store} store
 * @returns {Promise<{exists: boolean, initialized: boolean, empty: boolean}>}
 */
async function inspectTarget(store) {
  const exists = await store.exists();
  if (!exists) return { exists, initialized: false, empty: true };
  let tree;
  try {
    tree = await store.readTree();
  } catch {
    return { exists, initialized: false, empty: false };
  }
  let model;
  try {
    model = (await store.readBaseline()).model;
  } catch {
    return { exists, initialized: true, empty: false };
  }
  const empty = countNodes(tree) === 0 && model.requirements.length === 0;
  return { exists, initialized: true, empty };
}

/**
 * 导入 bundle（整段在写锁内；失败回滚）。
 * @param {Store} store
 * @param {any} bundle
 * @param {{confirm?: string, now?: () => Date}} [options]
 */
export async function importBundle(store, bundle, options = {}) {
  if (options.confirm !== "IMPORT") {
    fail(CODES.INVALID_ARG, '导入必须显式传 confirm: "IMPORT"（强二次确认）');
  }
  const normalized = validateBundle(bundle);
  const now = options.now ?? (() => new Date());

  return store.run(async () => {
    const target = await inspectTarget(store);
    if (!target.empty || (await readProject(store)).revision) {
      fail(
        CODES.INVALID_ARG,
        "导入目标板非空：为避免半覆盖，只允许导入到空板（新工作区，或先清空当前工作区任务板数据）"
      );
    }

    const createdDirs = !target.exists;
    /** @type {string[]} */
    const writtenDetails = [];
    try {
      await fs.mkdir(path.join(store.dataDir, "tasks", "details"), { recursive: true });
      if (createdDirs) {
        await store.writeMeta({
          schema: 1,
          plugin: "dsh-compass",
          workspace_name: normalized.workspace.name ?? store.workspaceName,
          original_path: store.workspacePath,
          path_hash: path.basename(store.dataDir).split("-").pop(),
          created_at: normalized.source_created_at ?? now().toISOString(),
          plugin_version: store.pluginVersion,
          imported_from: {
            workspace_id: normalized.workspace.workspace_id,
            name: normalized.workspace.name,
            original_path: normalized.workspace.original_path,
            exported_at: normalized.exported_at,
            plugin_version: normalized.plugin_version
          }
        });
      }
      // 先记录当前版本（空板），写 tree/baseline 时校验不会被并发改动
      if (target.initialized) {
        await store.readTree();
        await store.readBaseline();
      }
      syncRequirementExecStates(normalized.tree);
      await store.writeTree(normalized.tree);
      await store.writeBaseline(normalized.baseline.model);
      for (const id of safeDetailIds(Object.keys(normalized.details))) {
        const entry = normalized.details[id];
        if (entry.md !== "") await store.writeDetail(id, entry.md);
        if (entry.note !== "") await store.writeNote(id, entry.note);
        if (entry.md !== "" || entry.note !== "") writtenDetails.push(id);
      }
      if (normalized.project) await store._writeFileAtomic(path.join(store.dataDir,"project.json"), JSON.stringify(normalized.project,null,2)+"\n");
      return {
        imported: {
          nodes: countNodes(normalized.tree),
          details: writtenDetails.length,
          baseline_requirements: normalized.baseline.model.requirements.length
        },
        workspace: {
          workspace_id: store.workspaceId,
          name: normalized.workspace.name ?? store.workspaceName,
          source: normalized.workspace,
          exported_at: normalized.exported_at
        }
      };
    } catch (err) {
      // 回滚：未初始化目标删掉本次新建的数据目录；空板目标恢复空树/空基线并删除已写详情
      if (createdDirs) {
        await fs.rm(store.dataDir, { recursive: true, force: true }).catch(() => {});
      } else {
        try {
          await store.writeTree(emptyTree());
          await store.writeBaseline(emptyBaseline());
          for (const id of writtenDetails) {
            await fs.rm(store.detailPath(id), { force: true }).catch(() => {});
            await fs.rm(store.notePath(id), { force: true }).catch(() => {});
          }
        } catch {
          // 回滚失败：保留原始错误，交由上层提示（不静默）
        }
      }
      throw err;
    }
  });
}

/**
 * 导入包的人类可读摘要（UI 确认面板用，纯函数）。
 * @param {any} bundle
 */
export function summarizeBundle(bundle) {
  const workspace = bundle?.workspace ?? {};
  let nodes = 0;
  let requirements = 0;
  const walk = (node) => {
    for (const child of node?.children ?? []) {
      nodes += 1;
      if (child.kind === "requirement") requirements += 1;
      walk(child);
    }
  };
  walk(bundle?.tree?.root);
  return {
    format: bundle?.format ?? null,
    schema: bundle?.schema ?? null,
    exported_at: typeof bundle?.exported_at === "string" ? bundle.exported_at : null,
    plugin_version: typeof bundle?.plugin_version === "string" ? bundle.plugin_version : null,
    workspace_name: typeof workspace.name === "string" ? workspace.name : null,
    original_path: typeof workspace.original_path === "string" ? workspace.original_path : null,
    nodes,
    requirements,
    details: Object.keys(bundle?.details ?? {}).length
  };
}
