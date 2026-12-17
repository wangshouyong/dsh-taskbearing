import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import zlib from "node:zlib";

import { apply, compassFromExec, createToolDefinitions } from "../src/host/index.js";
import { workspaceSessionKey } from "../src/host/history.js";
import { RULE_BEGIN } from "../src/host/rules.js";
import { TurnTracker } from "../src/host/turn.js";

const REMINDER = "<system-reminder>技能清单注入块</system-reminder>";

/** 造一个假宿主上下文与一段会话。 */
async function makeHost(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "compass-host-"));
  const workspace = path.join(root, "ws");
  await fs.mkdir(workspace, { recursive: true });
  const home = path.join(root, "home");
  process.env.DSH_COMPASS_HOME = home;

  const messages = [
    { role: "system", content: "系统提示" },
    { role: "user", content: `${REMINDER}\n把 PPT 里的图变成能拖顶点的形状，原来的静态显示别弄坏` },
    { role: "assistant", content: "收到" },
    { role: "user", content: "另外矩形也要能拖" }
  ];
  const exec = { agent: { session: { header: { id: "sess-1", cwd: workspace }, deriveMessages: () => messages } } };

  /** @type {Map<string, any>} */
  const registered = new Map();
  /** @type {Map<string, Function>} */
  const handlers = new Map();
  /** @type {Array<Function>} */
  const effects = [];
  const ctx = {
    tools: { register(def) { registered.set(def.name, def); } },
    on(name, fn) { handlers.set(name, fn); },
    /** 模拟 Cordis ctx.effect：立即执行回调并记录其返回的释放器 */
    effect(fn) {
      const disposer = fn();
      if (typeof disposer === "function") effects.push(disposer);
      return disposer;
    }
  };
  apply(ctx);

  t.after(async () => {
    delete process.env.DSH_COMPASS_HOME;
    await fs.rm(root, { recursive: true, force: true });
  });
  return { root, workspace, home, messages, exec, registered, handlers, effects, ctx };
}

/** @param {any} result */
function parseResult(result) {
  assert.equal(typeof result?.text, "string");
  return JSON.parse(result.text);
}

test("apply：注册十三个工具并订阅 session/event", async (t) => {
  const host = await makeHost(t);
  assert.deepEqual([...host.registered.keys()].sort(), [
    "compass_change",
    "compass_comment",
    "compass_import",
    "compass_init",
    "compass_merge",
    "compass_migrate",
    "compass_move",
    "compass_plan",
    "compass_project",
    "compass_read",
    "compass_require",
    "compass_status",
    "compass_update"
  ]);
  assert.equal(typeof host.handlers.get("session/event"), "function");
  assert.equal(typeof host.handlers.get("session/disposed"), "function");
});

test("init → require → plan → update → read：宿主端到端（假 exec）", async (t) => {
  const host = await makeHost(t);
  // 先发一条 turn/start，验证轮次注入
  host.handlers.get("session/event")({ header: { id: "sess-1" } }, { type: "turn/start", data: { turn: 3 } });

  const init = parseResult(await host.registered.get("compass_init").execute({}, host.exec));
  assert.equal(init.created, true);
  assert.equal(init.rule_block, "installed");
  const agentsMd = await fs.readFile(path.join(host.home, "AGENTS.md"), "utf8");
  assert.ok(agentsMd.includes(RULE_BEGIN));
  const dataDir = init.data_dir;
  assert.ok(dataDir.startsWith(path.join(host.home, "storages", "compass")));

  const requirement = parseResult(
    await host.registered.get("compass_require").execute(
      {
        title: "PPT 矢量转可拖顶点形状",
        human_line: "把 PPT 里的图变成能拖顶点的形状",
        surface: "把 PPT 里的图变成能拖顶点的形状"
      },
      host.exec
    )
  );
  assert.equal(requirement.requirement_id, "R-001");
  assert.equal(requirement.original_locked, true);

  // 原话：剥离注入块后的最后一条用户消息
  const baseline = parseResult(await host.registered.get("compass_read").execute({ scope: "baseline" }, host.exec));
  assert.equal(baseline.requirements[0].versions[0].original, "另外矩形也要能拖");

  const task = parseResult(
    await host.registered.get("compass_plan").execute(
      { parent_id: "R-001", title: "曲线能拖控制点", human_line: "让曲线也能拖控制点" },
      host.exec
    )
  );
  assert.equal(task.task_id, "R-001-T-1");

  const updated = parseResult(
    await host.registered.get("compass_update").execute(
      { task_ids: ["R-001-T-1"], exec_state: "进行中", pointer_note: "开始做" },
      host.exec
    )
  );
  assert.deepEqual(updated.updated, ["R-001-T-1"]);

  const tree = parseResult(await host.registered.get("compass_read").execute({ scope: "tree" }, host.exec));
  const node = tree.root.children[0].children[0];
  assert.equal(node.exec_state, "进行中");
  assert.equal(node.pointers.at(-1).session, "sess-1");
  assert.equal(node.pointers.at(-1).turn, 3);

  const lite = parseResult(await host.registered.get("compass_read").execute({ scope: "tree-lite" }, host.exec));
  assert.deepEqual(
    lite.map((entry) => entry.id),
    ["R-001", "R-001-T-1"]
  );
});

test("turn 退化（B-61）：没有 turn/start 且没有会话日志 ⇒ 留空，不用注入消息计数猜测", async (t) => {
  const host = await makeHost(t);
  await host.registered.get("compass_init").execute({}, host.exec);
  await host.registered.get("compass_require").execute(
    { title: "需求", human_line: "人话", surface: "明面" },
    host.exec
  );
  const tree = parseResult(await host.registered.get("compass_read").execute({ scope: "tree" }, host.exec));
  assert.equal(tree.root.children[0].pointers[0].turn, undefined, "取不到权威轮次时留空（不写错误的轮次）");
});

test("turn 退化（B-61）：插件中途加载时用会话日志还原当前轮（不再数注入消息）", async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "compass-host-turn-log-"));
  const workspace = path.join(root, "ws");
  await fs.mkdir(workspace, { recursive: true });
  const home = path.join(root, "home");
  const fakeDshHome = path.join(root, "dsh");
  const sessionId = "session-6fcb8ef0-8d0e-4acf-8e2d-e56f7356437d";
  process.env.DSH_COMPASS_HOME = home;
  process.env.DSH_HOME = fakeDshHome;

  // 会话日志：第 1 轮已结束、第 2 轮未结束；另有大量注入 user 消息（旧实现会数成 30+ 轮）
  const logDir = path.join(fakeDshHome, "sessions", workspaceSessionKey(workspace), sessionId);
  await fs.mkdir(logDir, { recursive: true });
  const time = Date.parse("2026-11-11T08:00:00.000Z");
  const events = [
    { type: "turn/start", data: { turn: 1 }, time },
    { type: "turn/end", data: { turn: 1 }, time: time + 60000 },
    { type: "turn/start", data: { turn: 2 }, time: time + 120000 }
  ];
  for (let index = 0; index < 30; index += 1) {
    events.push({
      type: "user/message",
      time: time + 130000 + index,
      data: { source: { kind: "agent-message" }, message: { role: "user", content: `注入消息 ${index}` } }
    });
  }
  const logFile = path.join(logDir, "session.v4.jsonl.zstd");
  await fs.writeFile(logFile, zlib.zstdCompressSync(Buffer.from(`${events.map((event) => JSON.stringify(event)).join("\n")}\n`, "utf8")));

  const injectedMessages = [{ role: "system", content: "系统提示" }];
  for (let index = 0; index < 30; index += 1) injectedMessages.push({ role: "user", content: `注入消息 ${index}` });
  const exec = {
    agent: { session: { header: { id: sessionId, cwd: workspace }, deriveMessages: () => injectedMessages } }
  };

  /** @type {Map<string, any>} */
  const registered = new Map();
  const ctx = {
    tools: { register(definition) { registered.set(definition.name, definition); } },
    on() {}
  };
  t.after(async () => {
    delete process.env.DSH_COMPASS_HOME;
    delete process.env.DSH_HOME;
    await fs.rm(root, { recursive: true, force: true });
  });
  apply(ctx);

  await registered.get("compass_init").execute({}, exec);
  await registered.get("compass_require").execute({ title: "需求", human_line: "人话", surface: "明面" }, exec);
  const tree = parseResult(await registered.get("compass_read").execute({ scope: "tree" }, exec));
  assert.equal(tree.root.children[0].pointers[0].turn, 2, "以会话日志的当前轮为准（不是 30 条注入消息）");
});

test("工具错误带 E_* 前缀与 code 属性", async (t) => {
  const host = await makeHost(t);
  await host.registered.get("compass_init").execute({}, host.exec);
  await assert.rejects(
    () => host.registered.get("compass_plan").execute({ title: "x", human_line: "y" }, host.exec),
    (err) => {
      assert.equal(err.code, "E_PARENT_REQUIRED");
      assert.match(err.message, /^E_PARENT_REQUIRED: /);
      return true;
    }
  );
});

test("compassFromExec：缺 cwd 时报 E_INVALID_ARG；同一工作区共享 Store 实例", async (t) => {
  const host = await makeHost(t);
  const deps = { turns: new TurnTracker(), stores: new Map() };
  assert.throws(() => compassFromExec({ agent: { session: { header: { id: "s" } } } }, deps), /E_INVALID_ARG/);
  const a = compassFromExec(host.exec, deps);
  const b = compassFromExec(host.exec, deps);
  assert.equal(a.store, b.store);
});

test("createToolDefinitions：可独立构造（不经过 apply）", async (t) => {
  const host = await makeHost(t);
  const defs = createToolDefinitions({ turns: new TurnTracker(), stores: new Map(), rulesPath: path.join(host.home, "AGENTS.md") });
  assert.equal(Object.keys(defs).length, 13);
  const result = parseResult(await defs.compass_init.execute({}, host.exec));
  assert.equal(result.created, true);
});

test("compass_require(original_text)：宿主侧逐字校验通过/拒绝（A38 宿主端）", async (t) => {
  const host = await makeHost(t);
  await host.registered.get("compass_init").execute({}, host.exec);
  const exact = "另外矩形也要能拖";

  const ok = parseResult(
    await host.registered.get("compass_require").execute(
      { title: "需求", human_line: "人话", surface: "明面", original_text: exact },
      host.exec
    )
  );
  assert.equal(ok.original_locked, true);
  const baseline = parseResult(await host.registered.get("compass_read").execute({ scope: "baseline" }, host.exec));
  assert.equal(baseline.requirements[0].versions[0].original, exact);

  await assert.rejects(
    () =>
      host.registered.get("compass_require").execute(
        { title: "需求2", human_line: "人话2", surface: "明面2", original_text: "另外矩形也要能拖动" },
        host.exec
      ),
    (err) => {
      assert.equal(err.code, "E_ORIGINAL_MISMATCH");
      assert.match(err.message, /E_ORIGINAL_MISMATCH: /);
      return true;
    }
  );
  const tree = parseResult(await host.registered.get("compass_read").execute({ scope: "tree" }, host.exec));
  assert.equal(tree.root.children.length, 1, "校验失败不写数据");
});

test("compass_update(detail)：缺失路径经宿主返回 E_DETAIL_PATH_NOT_FOUND（A40 宿主端）", async (t) => {
  const host = await makeHost(t);
  await host.registered.get("compass_init").execute({}, host.exec);
  await host.registered.get("compass_require").execute(
    { title: "需求", human_line: "人话", surface: "明面" },
    host.exec
  );
  await host.registered.get("compass_plan").execute(
    { parent_id: "R-001", title: "任务", human_line: "任务" },
    host.exec
  );

  await assert.rejects(
    () =>
      host.registered.get("compass_update").execute(
        {
          task_ids: ["R-001-T-1"],
          detail: "核心文件：`src/api/user.ts`\n契约/文档：无\n避坑指南：无"
        },
        host.exec
      ),
    (err) => {
      assert.equal(err.code, "E_DETAIL_PATH_NOT_FOUND");
      assert.match(err.message, /^E_DETAIL_PATH_NOT_FOUND: \[Error\] 详情写入被拒绝。/);
      assert.match(err.message, /原因：检测到详情内容中包含不存在的文件路径 "src\/api\/user\.ts"。/);
      assert.match(err.message, /建议操作：请使用终端命令或文件工具核实当前工作区的真实文件结构/);
      assert.match(err.message, /严禁捏造路径。/);
      return true;
    }
  );
  const tree = parseResult(await host.registered.get("compass_read").execute({ scope: "tree" }, host.exec));
  assert.equal(tree.root.children[0].children[0].pointers.length, 1, "追溯链未变（未写 pointer）");
});

test("原话优先取 session/event 的 source.kind=user 消息（避开 runtime-context 注入）", async (t) => {
  const host = await makeHost(t);
  // 真实会话事件：先真实用户原话，后注入的 runtime-context / 技能清单
  host.handlers.get("session/event")(
    { header: { id: "sess-1" } },
    {
      type: "user/message",
      time: 1794383000000,
      data: { source: { kind: "user" }, message: { role: "user", content: [{ type: "text", text: "把 PPT 里的图变成能拖顶点的形状" }] } }
    }
  );
  host.handlers.get("session/event")(
    { header: { id: "sess-1" } },
    {
      type: "user/message",
      time: 1794383001000,
      data: { source: { kind: "runtime-context" }, message: { role: "user", content: "Current runtime context. This snapshot supersedes earlier runtime-context snapshots." } }
    }
  );

  // deriveMessages：最后一条 user 是注入内容（真实 DSH 行为）
  const injectedExec = {
    agent: {
      session: {
        header: { id: "sess-1", cwd: host.workspace },
        deriveMessages: () => [
          { role: "system", content: "system" },
          { role: "user", content: "Current runtime context. This snapshot supersedes earlier runtime-context snapshots." }
        ]
      }
    }
  };

  await host.registered.get("compass_init").execute({}, injectedExec);
  await host.registered.get("compass_require").execute(
    { title: "需求", human_line: "人话", surface: "明面" },
    injectedExec
  );
  const baseline = parseResult(await host.registered.get("compass_read").execute({ scope: "baseline" }, injectedExec));
  assert.equal(baseline.requirements[0].versions[0].original, "把 PPT 里的图变成能拖顶点的形状");
});

test("agent/created：注册每步板面新鲜度 context；新鲜/无活动时为空串；disposed 释放（v1.38 / B-64）", async (t) => {
  const host = await makeHost(t);

  /** @type {Array<any>} 已注册的 runtime context 项 */
  const contexts = [];
  const fakeAgent = {
    session: { header: { id: "sess-1", cwd: host.workspace } },
    ctx: {
      systemPrompt: {
        context(entry) {
          contexts.push(entry);
          return () => {
            const index = contexts.indexOf(entry);
            if (index >= 0) contexts.splice(index, 1);
          };
        }
      },
      effect(fn) {
        return fn();
      }
    }
  };

  assert.equal(typeof host.handlers.get("agent/created"), "function");
  assert.equal(typeof host.handlers.get("agent/disposed"), "function");
  host.handlers.get("agent/created")({ agent: fakeAgent });

  assert.equal(contexts.length, 1, "应注册一个 runtime context");
  const entry = contexts[0];
  assert.equal(entry.name, "compass:board-freshness");
  assert.equal(entry.order, 130);
  assert.equal(entry.required, false);
  assert.equal(entry.interpolate, false);
  assert.equal(typeof entry.text, "function");
  // 板面未初始化 ⇒ 空串（框架丢弃空贡献，不产生 snapshot）
  assert.equal(entry.text(), "");

  // 初始化板面 + 一轮活动（写工具）⇒ 文本出现活动轮数
  await host.registered.get("compass_init").execute({}, host.exec);
  const now = Date.now();
  const session = { header: { id: "sess-1", cwd: host.workspace } };
  host.handlers.get("session/event")(session, { type: "turn/start", data: { turn: 1 }, time: now + 1000 });
  host.handlers.get("session/event")(session, { type: "tool/call", data: { name: "write" }, time: now + 1500 });
  assert.match(entry.text(), /1 轮带工具活动/);

  // 只读工具不触发（窗口内无活动轮）
  const readOnly = { header: { id: "sess-2", cwd: host.workspace } };
  host.handlers.get("session/event")(readOnly, { type: "turn/start", data: { turn: 1 }, time: now + 2000 });
  host.handlers.get("session/event")(readOnly, { type: "tool/call", data: { name: "read" }, time: now + 2100 });
  const readAgent = {
    ...fakeAgent,
    session: { header: { id: "sess-2", cwd: host.workspace } },
    ctx: {
      systemPrompt: fakeAgent.ctx.systemPrompt,
      effect(fn) {
        return fn();
      }
    }
  };
  host.handlers.get("agent/created")({ agent: readAgent });
  const readEntry = contexts.find((item) => item !== entry);
  assert.ok(readEntry, "第二个 agent 也应注册");
  assert.equal(readEntry.text(), "", "纯读轮不提示");

  // agent 释放后注册被移除
  host.handlers.get("agent/disposed")({ agent: fakeAgent });
  assert.ok(!contexts.includes(entry), "agent/disposed 应释放其 runtime context");
});
