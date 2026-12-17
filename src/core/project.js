/** v1.63 项目中心。调用方在 Store.run 内取得原始树并提交变更，避免锁重入。 */
import path from "node:path";
import { CODES, fail } from "./errors.js";
import { ancestorIds, collectSubtreeIds, findNode, pruneTrashed } from "./tree.js";

const PROJECT = "项目";
const GOAL = "project-goal";
const OPEN = ["待裁决", "暂缓", "要求验证"];
const APPROVAL = ["已同意", "附条件同意"];
const RESULTS = [...APPROVAL, "已拒绝", "暂缓", "要求验证"];
const BASIS = ["明确选择", "上下文同意", "行为推断"];
const STATUSES = ["方向正常", "发现更优路径", "任务链过度延伸", "偏离项目目标", "涉及目标变更"];
const GOAL_FIELDS = ["title", "criteria", "constraints", "reason"];
const REVIEW_FIELDS = ["current", "next", "chain", "reason", "plan"];
const isText = value => typeof value === "string" && value.trim().length > 0;
const isOpen = d => !d.supersededBy && OPEN.includes(d.result);
// 新方案被拒并不撤销旧结论，仍保留拒绝记录供追溯。
const effective = d => !d.supersededBy && !OPEN.includes(d.result) && !(d.supersedes && d.result === "已拒绝");

function check(ok, message, code = CODES.INVALID_ARG) {
  if (!ok) fail(code, message);
}

function text(value, name) {
  check(isText(value), `${name} 必须是非空文本`);
  return value.trim();
}

function fields(input, keys) {
  return Object.fromEntries(keys.map(key => [key, text(input?.[key], key)]));
}

function optionsValid(options, goal) {
  return Array.isArray(options) && (goal ? options.length === 0 : options.length > 0) &&
    options.every(isText) && new Set(options.map(s => s.trim())).size === options.length;
}

function validEvent(d, event) {
  if (!isText(event?.at) || !RESULTS.includes(event.result)) return false;
  if (event.source === "ui") {
    if (event.quote !== undefined || event.basis !== undefined) return false;
  } else if (event.source === "chat") {
    if (!isText(event.quote) || !BASIS.includes(event.basis)) return false;
    if (d.goal && event.basis !== "明确选择") return false;
    if (event.result === "已拒绝" && event.basis !== "明确选择") return false;
    if (APPROVAL.includes(event.result) && event.basis === "行为推断") return false;
  } else return false;
  if (d.goal && (event.choice !== undefined || event.result === "附条件同意")) return false;
  const options = event.options ?? d.options;
  if (!d.goal && (APPROVAL.includes(event.result) || event.choice !== undefined) &&
      (!Array.isArray(options) || !options.includes(event.choice))) return false;
  return event.result === "附条件同意" ? isText(event.condition) : event.condition === undefined;
}

/** 读盘与导入共用。历史允许引用后来移走或删除的任务，不按当前树重写。 */
export function validateProject(state) {
  function valid(ok) {
    check(ok, "project.json 数据结构或关联损坏，请先检查文件", CODES.STORE_CORRUPT);
  }
  valid(Number.isSafeInteger(state?.revision) && state.revision >= 0 && Array.isArray(state.goals) &&
    Array.isArray(state.decisions) && Array.isArray(state.reviews));
  const ids = new Map();
  for (const d of state.decisions) {
    valid(d?.id === `D-${String(ids.size + 1).padStart(3, "0")}` && isText(d.key) && isText(d.title) &&
      isText(d.scope) && isText(d.at) && (d.result === "待裁决" || RESULTS.includes(d.result)) &&
      optionsValid(d.options, d.goal) && Array.isArray(d.history) && d.history.every((h, i) =>
        validEvent(d, h) && (i === d.history.length - 1 || OPEN.includes(h.result))) &&
      Array.isArray(d.refs) && d.refs.every(r => isText(r?.taskId) && isText(r.at)) &&
      (d.proposalHistory === undefined || (Array.isArray(d.proposalHistory) && d.proposalHistory.every(p => isText(p?.at) && isText(p.title) && optionsValid(p.options, p.goal)))));
    valid((d.key === GOAL) === Boolean(d.goal));
    if (d.goal) valid(d.scope === PROJECT && GOAL_FIELDS.every(k => isText(d.goal[k])));
    const latest = d.history.at(-1);
    const reopened = d.result === "待裁决" && latest && OPEN.includes(latest.result);
    valid(reopened || d.result === (latest?.result ?? "待裁决"));
    for (const k of ["source", "choice", "condition", "note", "basis", "quote", "turn"]) {
      valid(reopened ? d[k] === undefined : d[k] === latest?.[k]);
    }
    if (d.supersedes) {
      const old = ids.get(d.supersedes);
      valid(old && old.key === d.key && old.scope === d.scope && !OPEN.includes(old.result));
      if (APPROVAL.includes(d.result)) valid(old.supersededBy === d.id);
    }
    ids.set(d.id, d);
  }
  for (const d of ids.values()) {
    if (d.supersededBy) {
      const replacement = ids.get(d.supersededBy);
      valid(replacement?.supersedes === d.id && APPROVAL.includes(replacement.result));
    }
  }
  const approved = new Set();
  for (const g of state.goals) {
    const d = ids.get(g?.decisionId);
    valid(d?.goal && d.result === "已同意" && !approved.has(d.id) && g.version === approved.size + 1 &&
      isText(g.at) && GOAL_FIELDS.every(k => g[k] === d.goal[k]));
    approved.add(d.id);
  }
  for (const d of ids.values()) if (d.goal && d.result === "已同意") valid(approved.has(d.id));
  for (const r of state.reviews) {
    valid(Number.isInteger(r?.version) && r.version > 0 && r.version <= state.goals.length && isText(r.taskId) &&
      STATUSES.includes(r.status) && REVIEW_FIELDS.every(k => isText(r[k])) && isText(r.at));
    if (r.status === "涉及目标变更") valid(ids.get(r.decisionId)?.goal);
  }
  return state;
}

async function snapshot(store) {
  const file = path.join(store.dataDir, "project.json");
  const { text: raw, version } = await store._readSnapshot(file);
  let state;
  try {
    state = raw === null ? { revision: 0, goals: [], decisions: [], reviews: [] } : JSON.parse(raw);
  } catch {
    fail(CODES.STORE_CORRUPT, "project.json 不是合法 JSON，请先检查文件");
  }
  return { file, version, state: validateProject(state) };
}

export async function readProject(store) {
  return (await snapshot(store)).state;
}

function decision(state, id) {
  const d = state.decisions.find(item => item.id === id);
  check(d, `找不到裁决 ${id}，请重新读取项目`);
  return d;
}

// 每次从当前树推导范围，移动或丢弃整棵子树后不沿用过期的父链。
function taskScope(tree, id) {
  check(isText(id) && tree?.root && id !== tree.root.id && findNode(tree, id),
    `节点 ${id} 不存在或已在回收站`, CODES.TASK_NOT_FOUND);
  return new Set([PROJECT, id, ...ancestorIds(tree, id)]);
}

function overlapping(tree, scope) {
  if (scope === PROJECT) return () => true;
  const scopes = taskScope(tree, scope);
  for (const id of collectSubtreeIds(findNode(tree, scope))) scopes.add(id);
  return other => scopes.has(other);
}

function propose(state, input, tree, at, ctx) {
  const { decisions, goals } = state;
  const { key, title, scope } = fields(input, ["key", "title", "scope"]);
  const goal = input.goal === undefined ? undefined : fields(input.goal, GOAL_FIELDS);
  check(goal ? key === GOAL && scope === PROJECT : key !== GOAL, "目标专用 key 为 project-goal，范围必须是项目");
  check(optionsValid(input.options, goal), goal ? "目标的 options 必须为空数组" : "请提供至少一个明确方案，不能空白或重复");
  const overlaps = overlapping(tree, scope);
  const row = {
    id: `D-${String(decisions.length + 1).padStart(3, "0")}`, key, title, scope,
    options: [...input.options], result: "待裁决", at, refs: [], history: []
  };
  if (!ctx.ui && ctx.session !== undefined) {
    row.proposedSession = text(ctx.session, "session");
    row.session = row.proposedSession;
  }
  if (goal) {
    const current = goals.at(-1);
    const same = other => other && ["title", "criteria", "constraints"].every(k => goal[k] === other[k]);
    check(!same(current), "该目标与当前版本相同，请勿重复提交");
    const refused = decisions.findLast(d => d.result === "已拒绝" && same(d.goal));
    check(!refused || goal.reason !== refused.goal.reason, "相同目标已被拒绝，请在变更原因中说明新的依据");
    row.goal = goal;
  }
  const related = decisions.filter(d => d.key === key && overlaps(d.scope));
  const pending = related.find(isOpen);
  check(!pending, `同范围已有待处理裁决 ${pending?.id}，请先处理`, CODES.CONFLICT);
  const oldId = input.supersedes ?? (goal ? goals.at(-1)?.decisionId : undefined);
  if (oldId !== undefined) {
    const old = decision(state, oldId);
    check(effective(old) && old.key === key && old.scope === scope, "替代对象必须是同 key、同范围的有效已决记录");
    if (goal && goals.length) check(old.id === goals.at(-1).decisionId, "目标只能替代当前版本");
    row.supersedes = old.id;
  }
  const duplicate = related.find(d => effective(d) && d.id !== oldId && !(goal && d.result === "已拒绝"));
  check(!duplicate, `同范围已有有效裁决 ${duplicate?.id}，请 reuse，变更时指定 supersedes`, CODES.CONFLICT);
  decisions.push(row);
}

function revise(state, input, tree, at, ctx) {
  check(ctx.ui === false, "只有 AI 工具可以修订待确认提案");
  const d = decision(state, input.id);
  check(isOpen(d), `${d.id} 已结案，不能修订；已生效目标请重新 propose`, CODES.CONFLICT);
  if (d.scope !== PROJECT) taskScope(tree, d.scope);
  const goal = d.goal ? fields(input.goal, GOAL_FIELDS) : undefined;
  const title = text(input.title ?? goal?.title, "title");
  const options = d.goal ? [] : input.options ?? d.options;
  check(optionsValid(options, d.goal), d.goal ? "目标的 options 必须为空数组" : "请提供至少一个明确方案，不能空白或重复");
  if (goal) {
    const current = state.goals.at(-1);
    check(!(current && ["title", "criteria", "constraints"].every(k => goal[k] === current[k])), "该目标与当前生效版本相同");
    const refused = state.decisions.findLast(other => other.id !== d.id && other.result === "已拒绝" && other.goal &&
      ["title", "criteria", "constraints"].every(k => goal[k] === other.goal[k]));
    check(!refused || goal.reason !== refused.goal.reason, "相同目标已被拒绝，请说明新的依据");
  }
  check(title !== d.title || JSON.stringify(goal) !== JSON.stringify(d.goal) || JSON.stringify(options) !== JSON.stringify(d.options), "提案内容没有变化");
  d.proposalHistory ??= [];
  d.proposalHistory.push({ title: d.title, options: [...d.options], goal: d.goal ? { ...d.goal } : undefined, at: d.at });
  d.title = title;
  d.options = [...options];
  if (goal) d.goal = goal;
  d.at = at;
  d.result = "待裁决";
  // 旧的暂缓/验证原话只属于历史，不能留在当前待确认提案上冒充最新决定。
  for (const k of ["source", "choice", "condition", "note", "basis", "quote", "turn"]) delete d[k];
  if (d.proposedSession) d.session = d.proposedSession;
}

function resolve(state, input, ctx, tree, at) {
  const d = decision(state, input.id);
  check(isOpen(d), `${d.id} 已结案，请重新读取项目`, CODES.CONFLICT);
  const overlaps = overlapping(tree, d.scope);
  const { result, choice, condition, note } = input;
  // 两项原本互不包含的任务可能在提案后移动，确认前重新核对已生效裁决。
  if (!d.goal && APPROVAL.includes(result)) {
    const conflict = state.decisions.find(other => other.key === d.key && other.id !== d.supersedes &&
      effective(other) && overlaps(other.scope));
    check(!conflict, `任务范围变化后与 ${conflict?.id} 冲突，请先核对适用范围`, CODES.CONFLICT);
  }
  check(RESULTS.includes(result), "请指定有效的裁决结果");
  const event = { result, source: ctx.ui ? "ui" : "chat", at };
  if (d.goal) {
    check((ctx.ui || input.basis === "明确选择") && result !== "附条件同意" && choice === undefined,
      "项目目标需用户在会话中明确答复或在界面确认，不支持附条件同意或选项");
  } else if (APPROVAL.includes(result) || choice !== undefined) {
    check(d.options.includes(choice), "choice 必须是本议题的选项原文");
    event.choice = choice;
    event.options = [...d.options];
  }
  if (result === "附条件同意") event.condition = text(condition, "condition");
  else check(condition === undefined, "仅附条件同意可填写 condition");
  if (note !== undefined) event.note = text(note, "note");
  if (!ctx.ui) {
    check(isText(ctx.quote), "记录裁决必须有当前会话用户原话", CODES.ORIGINAL_UNRESOLVED);
    check(BASIS.includes(input.basis), "basis 须为明确选择、上下文同意或行为推断");
    check(result !== "已拒绝" || input.basis === "明确选择", "拒绝需要用户明确选择");
    check(!APPROVAL.includes(result) || input.basis !== "行为推断", "行为推断不能授权方案，请先要求验证或暂缓");
    event.basis = input.basis;
    event.quote = ctx.quote;
    if (ctx.session !== undefined) event.session = text(ctx.session, "session");
    if (ctx.turn !== undefined) {
      check(Number.isSafeInteger(ctx.turn) && ctx.turn >= 0, "turn 必须是非负整数");
      event.turn = ctx.turn;
    }
  }
  // 历史保留每次裁决的独立证据。顶层显示最近一次，不能将上次原话归给本次点击。
  for (const k of ["choice", "condition", "note", "basis", "quote", "session", "turn"]) delete d[k];
  if (ctx.ui && d.proposedSession) d.session = d.proposedSession;
  d.history.push(event);
  const { at: resolvedAt, ...latest } = event;
  Object.assign(d, latest);
  if (!APPROVAL.includes(result)) return;
  if (d.supersedes) {
    const old = decision(state, d.supersedes);
    check(effective(old), "替代对象已失效，请重新读取项目", CODES.CONFLICT);
    old.supersededBy = d.id;
  }
  if (d.goal) state.goals.push({ ...d.goal, version: state.goals.length + 1, decisionId: d.id, at: resolvedAt });
}

function reuse(state, input, tree, at) {
  const d = decision(state, input.id);
  check(effective(d), "只能复用有效的已决记录");
  const { taskId, reason } = fields(input, ["taskId", "reason"]);
  check(taskScope(tree, taskId).has(d.scope), `${taskId} 超出 ${d.id} 的适用范围`);
  check(!d.refs.some(ref => ref.taskId === taskId), `${taskId} 已引用 ${d.id}`, CODES.CONFLICT);
  d.refs.push({ taskId, reason, at });
}

function review(state, input, tree, at) {
  const { version, taskId, status, decisionId } = input;
  check(state.goals.length > 0 && version === state.goals.length, "请先确认目标并按最新目标版本审查", CODES.CONFLICT);
  const scopes = taskScope(tree, taskId);
  check(STATUSES.includes(status), "请选择有效的方向审查结论");
  const row = { version, taskId, status, ...fields(input, REVIEW_FIELDS), at };
  if (status === "涉及目标变更" || decisionId !== undefined) {
    const d = decision(state, decisionId);
    check(scopes.has(d.scope), "关联裁决超出任务范围");
    if (status === "涉及目标变更") check(d.goal && isOpen(d), "目标变更须关联待确认的目标提案");
    row.decisionId = d.id;
  }
  state.reviews.push(row);
}

export async function changeProject(store, input, ctx) {
  const action = input?.action;
  check(ctx?.ui === true ? action === "resolve" || (action === "propose" && input.goal) :
    ctx?.ui === false && ["propose", "revise", "record", "reuse", "review"].includes(action), "当前入口不允许此项目操作");
  const { file, version, state } = await snapshot(store);
  check(input.revision === state.revision, `项目版本已更新，请重新读取后提交 revision=${state.revision}`, CODES.CONFLICT);
  const tree = pruneTrashed(ctx.tree);
  const at = new Date().toISOString();
  switch (action) {
    case "propose": propose(state, input, tree, at, ctx); break;
    case "revise": revise(state, input, tree, at, ctx); break;
    case "resolve":
    case "record": resolve(state, input, ctx, tree, at); break;
    case "reuse": reuse(state, input, tree, at); break;
    case "review": review(state, input, tree, at); break;
  }
  state.revision++;
  validateProject(state);
  await store._assertUnchanged("project.json", file, version);
  await store._writeFileAtomic(file, `${JSON.stringify(state, null, 2)}\n`);
  return state;
}
