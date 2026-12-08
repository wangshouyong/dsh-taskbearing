import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { Store } from "../src/core/store.js";
import { createCompass } from "../src/core/tools.js";
import { findNode } from "../src/core/tree.js";
import { registerCompassRoutes } from "../src/host/routes.js";

/** 路由测试环境（与 routes-trash.test.js 同款：临时 storage + 临时工作区 + 真实 handler）。 */
async function makeEnv(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "compass-b86-routes-"));
  const workspace = path.join(root, "ws");
  await fs.mkdir(workspace, { recursive: true });
  const storageRoot = path.join(root, "storages");
  const captured = { spec: null };
  const dispose = registerCompassRoutes(
    {
      register(spec) {
        captured.spec = spec;
        return () => {};
      }
    },
    { storageRoot, pluginVersion: "0.1.58" }
  );
  t.after(async () => {
    dispose();
    await fs.rm(root, { recursive: true, force: true });
  });

  const handler = captured.spec.handler;
  const call = async (method, url, body) => {
    const req = { url: `http://localhost${url}`, method, body };
    const res = {
      status: 0,
      body: "",
      headers: {},
      writeHead(code, headers) {
        this.status = code;
        this.headers = headers ?? {};
      },
      end(data) {
        this.body = String(data ?? "");
      }
    };
    await handler(req, res);
    return { status: res.status, body: res.body ? JSON.parse(res.body) : null };
  };

  const store = Store.forWorkspace({ storageRoot, workspacePath: workspace });
  const compass = createCompass({ store, sessionId: "s-test", turn: 3, now: () => new Date("2026-12-08T04:00:00.000Z") });
  return { root, workspace, store, compass, call };
}

async function seed(env) {
  await env.compass.init();
  const requirement = await env.compass.require({ title: "需求A", human_line: "做 A", surface: "做 A" });
  const task = await env.compass.plan({ parent_id: requirement.requirement_id, title: "任务1", human_line: "改东西" });
  return { requirementId: requirement.requirement_id, taskId: task.task_id };
}

test("POST /comment：追加 user comment、不改状态、status 立刻报待回复", async (t) => {
  const env = await makeEnv(t);
  const { taskId } = await seed(env);

  const res = await env.call("POST", "/api/compass/comment", {
    cwd: env.workspace,
    id: taskId,
    text: "这个 1px padding 能删吗？",
    session: "s-user"
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.pointer.kind, "comment");
  assert.equal(res.body.pointer.author, "user");
  assert.equal(res.body.pointer.session, "s-user");
  assert.equal(res.body.awaiting, true);

  const tree = await env.call("GET", `/api/compass/tree?cwd=${encodeURIComponent(env.workspace)}`);
  const node = findNode(tree.body.tree, taskId);
  const last = node.pointers[node.pointers.length - 1];
  assert.equal(last.kind, "comment");
  assert.equal(last.author, "user");
  assert.equal(last.note, "这个 1px padding 能删吗？");
  assert.equal(node.exec_state, "未开始", "追问不得改执行态");
  assert.equal(node.verdict_state, null, "追问不得改裁决态");

  const status = await env.call("GET", `/api/compass/status?cwd=${encodeURIComponent(env.workspace)}&sessionId=s-test`);
  assert.equal(status.status, 200);
  assert.equal(status.body.pending_comment_count, 1);
  assert.deepEqual(status.body.pending_comments, [taskId]);

  // AI 答复后派生归零
  await env.compass.comment({ task_id: taskId, text: "能删，见 0.2.15" });
  const after = await env.call("GET", `/api/compass/status?cwd=${encodeURIComponent(env.workspace)}&sessionId=s-test`);
  assert.equal(after.body.pending_comment_count, 0);
  assert.deepEqual(after.body.pending_comments, []);
});

test("POST /comment：空正文 / 不存在 / 回收站节点分别报错", async (t) => {
  const env = await makeEnv(t);
  const { taskId } = await seed(env);

  const empty = await env.call("POST", "/api/compass/comment", { cwd: env.workspace, id: taskId, text: "  " });
  assert.equal(empty.status, 400);
  assert.equal(empty.body.error.code, "E_COMMENT_TEXT_REQUIRED");

  const tooLong = await env.call("POST", "/api/compass/comment", { cwd: env.workspace, id: taskId, text: "x".repeat(2001) });
  assert.equal(tooLong.status, 400);
  assert.equal(tooLong.body.error.code, "E_COMMENT_TOO_LONG");

  const missing = await env.call("POST", "/api/compass/comment", { cwd: env.workspace, id: "R-999-T-9", text: "hi" });
  assert.equal(missing.status, 400);
  assert.equal(missing.body.error.code, "E_TASK_NOT_FOUND");

  const discarded = await env.call("POST", "/api/compass/discard", { cwd: env.workspace, ids: [taskId] });
  assert.equal(discarded.status, 200);
  const trashed = await env.call("POST", "/api/compass/comment", { cwd: env.workspace, id: taskId, text: "hi" });
  assert.equal(trashed.status, 400);
  assert.equal(trashed.body.error.code, "E_COMMENT_TARGET_TRASHED");
});
