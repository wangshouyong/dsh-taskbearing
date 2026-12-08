import assert from "node:assert/strict";
import fs from "node:fs/promises";
import test from "node:test";

import { CODES } from "../src/core/errors.js";
import {
  POINTER_KIND_COMMENT,
  POINTER_KIND_STATE,
  TREE_SCHEMA,
  isAwaitingReply,
  isCommentPointer,
  pendingCommentIds,
  validateTree
} from "../src/core/tree.js";
import { makeEnv, rejectsWith } from "./helpers.js";

const ORIGINAL = "把 PPT 里的图变成能拖顶点的形状";
const captureOk = async () => ({ text: ORIGINAL, session: "s-8f3a", at: "2026-11-11T14:30:52.000Z" });

async function boot(t, opts = {}) {
  const env = await makeEnv({ capture: captureOk, ...opts });
  t.after(() => env.cleanup());
  await env.compass.init();
  return env;
}

async function seed(env) {
  const { requirement_id } = await env.compass.require({
    title: "PPT 矢量转可拖顶点形状",
    human_line: "把 PPT 里的图变成能拖顶点的形状",
    surface: "把 PPT 里的图变成能拖顶点的形状"
  });
  const { task_id } = await env.compass.plan({
    parent_id: requirement_id,
    title: "曲线能拖控制点",
    human_line: "让曲线也能拖控制点"
  });
  return { requirement_id, task_id };
}

test("compass_comment：追加 comment 事件，不改状态/详情", async (t) => {
  const env = await boot(t);
  const { task_id } = await seed(env);

  const before = await env.compass.read({ scope: "detail:" + task_id });
  const result = await env.compass.comment({ task_id, text: "这个 1px padding 能删吗？" });

  assert.equal(result.node_id, task_id);
  assert.equal(result.pointer.kind, POINTER_KIND_COMMENT);
  assert.equal(result.pointer.author, "agent");
  assert.equal(result.pointer.session, "s-test");
  assert.equal(result.pointer.turn, 7);
  assert.match(result.pointer.at, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(result.open_questions, 0, "AI 的答复落地后该节点不再是待回复");

  const tree = await env.compass.read({ scope: "tree" });
  const task = tree.root.children[0].children[0];
  const last = task.pointers[task.pointers.length - 1];
  assert.equal(last.kind, POINTER_KIND_COMMENT);
  assert.equal(task.exec_state, "未开始", "评论不得改执行态");
  assert.equal(task.verdict_state, null);
  assert.equal(await env.store.readDetail(task_id), before.detail, "详情不得被评论改写");
});

test("compass_comment：空正文 / 超长 / 节点不存在 / 回收站分别报错", async (t) => {
  const env = await boot(t);
  const { task_id } = await seed(env);

  await rejectsWith(env.compass.comment({ task_id, text: "   " }), CODES.COMMENT_TEXT_REQUIRED);
  await rejectsWith(env.compass.comment({ task_id, text: "x".repeat(2001) }), CODES.COMMENT_TOO_LONG);
  await rejectsWith(env.compass.comment({ task_id: "R-999-T-9", text: "hi" }), CODES.TASK_NOT_FOUND);
  await rejectsWith(env.compass.comment({ task_id, text: "hi", reply_to: "not-a-time" }), CODES.INVALID_ARG);
  await rejectsWith(env.compass.comment({ task_id, text: "hi", reply_to: "2999-01-01T00:00:00Z" }), CODES.INVALID_ARG);

  // 边界：正好 2000 字通过
  const ok = await env.compass.comment({ task_id, text: "y".repeat(2000) });
  assert.equal(ok.node_id, task_id);
});

test("待回复派生：末条是 user comment 才算，agent 回复或 state 事件都不算", async (t) => {
  const env = await boot(t);
  const { task_id } = await seed(env);
  const tree = await env.store.readTree();
  const task = tree.root.children[0].children[0];
  assert.equal(isAwaitingReply(task), false, "只有建树的 state 事件");

  task.pointers.push({
    kind: "comment",
    author: "user",
    session: "s-test",
    at: "2026-11-11T15:00:00+08:00",
    note: "这条为什么要先做？"
  });
  assert.equal(isAwaitingReply(task), true);
  assert.deepEqual(pendingCommentIds(tree), [task_id]);

  await env.compass.comment({ task_id, text: "因为它是本期验收项" });
  const after = await env.store.readTree();
  assert.equal(isAwaitingReply(after.root.children[0].children[0]), false, "agent 回复后不再待回复");
  assert.deepEqual(pendingCommentIds(after), []);
});

test("schema 迁移：schema 1 的树读入后按 state 补齐、升为当前版本", async () => {
  const env = await makeEnv({ capture: captureOk });
  try {
    const legacy = {
      schema: 1,
      root: {
        id: "ROOT",
        kind: "project",
        children: [
          {
            id: "R-001",
            kind: "requirement",
            title: "旧板",
            human_line: "旧板",
            exec_state: "未开始",
            verdict_state: null,
            dead_reason: null,
            merged_into: null,
            pointers: [{ session: "s-old", at: "2026-11-11T14:31:07+08:00", note: "建需求" }],
            children: []
          }
        ]
      }
    };
    await fs.mkdir(
      (await import("node:path")).dirname(env.store.treePath),
      { recursive: true }
    );
    await fs.writeFile(env.store.treePath, JSON.stringify(legacy, null, 2), "utf8");

    const tree = await env.store.readTree();
    assert.equal(tree.schema, TREE_SCHEMA);
    const ptr = tree.root.children[0].pointers[0];
    assert.equal(ptr.kind, POINTER_KIND_STATE, "缺省 kind 按 state 补齐");
    assert.equal(ptr.note, "建需求", "历史内容逐字保留");
  } finally {
    await env.cleanup();
  }
});

test("tree 校验：kind / author / reply_to 非法组合被拒", () => {
  const base = () => ({
    schema: TREE_SCHEMA,
    root: {
      id: "ROOT",
      kind: "project",
      children: [
        {
          id: "R-001",
          kind: "requirement",
          title: "t",
          human_line: "h",
          exec_state: "未开始",
          verdict_state: null,
          dead_reason: null,
          merged_into: null,
          pointers: [{ kind: "state", session: "s", at: "2026-11-11T14:31:07+08:00", note: "n" }],
          children: []
        }
      ]
    }
  });

  const withPointer = (ptr) => {
    const tree = base();
    tree.root.children[0].pointers.push(ptr);
    return tree;
  };
  const at = "2026-11-11T15:00:00+08:00";

  assert.throws(() => validateTree(withPointer({ kind: "weird", session: "s", at, note: "n" })), /kind 非法/);
  assert.throws(
    () => validateTree(withPointer({ kind: "comment", session: "s", at, note: "n" })),
    /author 必须是 user 或 agent/
  );
  assert.throws(
    () => validateTree(withPointer({ kind: "state", author: "user", session: "s", at, note: "n" })),
    /state 事件，不应带 author/
  );
  assert.throws(
    () => validateTree(withPointer({ kind: "comment", author: "user", session: "s", at, note: "n", reply_to: "2999-01-01T00:00:00Z" })),
    /reply_to 不能晚于自身 at/
  );
  assert.throws(
    () => validateTree(withPointer({ kind: "state", session: "s", at, note: "n", reply_to: at })),
    /reply_to 只能出现在 comment 上/
  );

  const ok = withPointer({ kind: "comment", author: "user", session: "s", at, note: "n" });
  validateTree(ok);
  assert.equal(isCommentPointer(ok.root.children[0].pointers[1]), true);
});

test("from/to：建树记 from=null，状态变更记前后态，移动/合并记同态", async (t) => {
  const env = await boot(t);
  const { requirement_id, task_id } = await seed(env);

  let tree = await env.store.readTree();
  const reqPtr = tree.root.children[0].pointers[0];
  assert.equal(reqPtr.kind, POINTER_KIND_STATE);
  assert.equal(reqPtr.from, null, "创建没有前态");
  assert.deepEqual(reqPtr.to, { exec_state: "未开始", verdict_state: null });

  await env.compass.update({ task_ids: [task_id], exec_state: "进行中", pointer_note: "开工" });
  tree = await env.store.readTree();
  const task = tree.root.children[0].children[0];
  const last = task.pointers[task.pointers.length - 1];
  assert.deepEqual(last.from, { exec_state: "未开始", verdict_state: null });
  assert.deepEqual(last.to, { exec_state: "进行中", verdict_state: null });

  await env.compass.move({ source_id: task_id, parent_id: requirement_id });
  tree = await env.store.readTree();
  const moved = tree.root.children[0].children[0];
  const movePtr = moved.pointers[moved.pointers.length - 1];
  assert.deepEqual(movePtr.from, movePtr.to, "移动不改双线状态：前后态相同（事实）");
});

test("from/to 校验：comment 带 from、to 为 null、exec 非法都拒绝", () => {
  const base = (extra) => ({
    schema: TREE_SCHEMA,
    root: {
      id: "ROOT",
      kind: "project",
      children: [
        {
          id: "R-001",
          kind: "requirement",
          title: "t",
          human_line: "h",
          exec_state: "未开始",
          verdict_state: null,
          dead_reason: null,
          merged_into: null,
          pointers: [Object.assign({ kind: "state", session: "s", at: "2026-12-08T10:00:00+08:00", note: "n" }, extra)],
          children: []
        }
      ]
    }
  });

  validateTree(base({ from: null, to: { exec_state: "未开始", verdict_state: null } }));
  assert.throws(() => validateTree(base({ to: null })), /to 不能为 null/);
  assert.throws(() => validateTree(base({ to: { exec_state: "乱写" } })), /exec_state 非法/);
  assert.throws(() => validateTree(base({ to: { exec_state: "未开始", extra: 1 } })), /未知字段/);
  assert.throws(
    () => validateTree(base({ kind: "comment", author: "user", from: null })),
    /是 comment，不应带 from\/to/
  );
});