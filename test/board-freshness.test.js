import assert from "node:assert/strict";
import test from "node:test";

import {
  BOARD_FRESHNESS_CONTEXT_NAME,
  BOARD_FRESHNESS_ORDER,
  boardFreshnessContext,
  boardFreshnessText,
  workspaceKey
} from "../src/host/board-freshness.js";
import { TurnTracker } from "../src/host/turn.js";

const session = { header: { id: "session-1" } };

test("boardFreshnessText：无会话 / 未初始化 / 无活动轮 ⇒ 空串（框架丢弃空贡献）", () => {
  const tracker = new TurnTracker();
  assert.equal(boardFreshnessText({ turns: tracker, boardMtimeMs: 0, sessionId: "session-1" }), "");
  assert.equal(boardFreshnessText({ turns: tracker, boardMtimeMs: 5000, sessionId: null }), "");

  // 只有纯读轮 ⇒ 不算活动轮
  tracker.record(session, { type: "turn/start", data: { turn: 1 }, time: 6000 });
  tracker.record(session, { type: "tool/call", data: { name: "read" }, time: 6100 });
  assert.equal(boardFreshnessText({ turns: tracker, boardMtimeMs: 5000, sessionId: "session-1" }), "");

  // 板面比所有调用都新 ⇒ 也不提示（窗口外）
  tracker.record(session, { type: "tool/call", data: { name: "write" }, time: 6200 });
  assert.equal(boardFreshnessText({ turns: tracker, boardMtimeMs: 7000, sessionId: "session-1" }), "");
});

test("boardFreshnessText：活动轮存在时给出机械提醒（时间 + 轮数 + 落板指引）", () => {
  const boardMtimeMs = new Date(2026, 11, 1, 9, 5, 0).getTime();
  const tracker = new TurnTracker();
  tracker.record(session, { type: "turn/start", data: { turn: 1 }, time: boardMtimeMs + 1000 });
  tracker.record(session, { type: "tool/call", data: { name: "write" }, time: boardMtimeMs + 2000 });

  const text = boardFreshnessText({ turns: tracker, boardMtimeMs, sessionId: "session-1" });
  assert.match(text, /09:05/);
  assert.match(text, /1 轮带工具活动/);
  assert.match(text, /compass_\*/);
  assert.match(text, /已有需求或任务的追问及结论性答复用 compass_comment 记录/);
});

test("boardFreshnessContext：order 130、optional、不插值，text 同步返回且随缓存变化", () => {
  const tracker = new TurnTracker();
  tracker.record(session, { type: "turn/start", data: { turn: 2 }, time: 6000 });
  tracker.record(session, { type: "tool/call", data: { name: "edit" }, time: 6100 });

  let boardMtimeMs = 0;
  const context = boardFreshnessContext({
    turns: tracker,
    sessionId: "session-1",
    boardMtimeMs: () => boardMtimeMs
  });

  assert.equal(context.name, BOARD_FRESHNESS_CONTEXT_NAME);
  assert.equal(context.order, BOARD_FRESHNESS_ORDER);
  assert.equal(context.order, 130);
  assert.equal(context.required, false, "必须是可选贡献（可被 suppressRuntimeContext 抑制）");
  assert.equal(context.interpolate, false);
  assert.equal(context.text(), "", "缓存未读到板面 ⇒ 不提示");

  boardMtimeMs = 5000;
  assert.match(context.text(), /1 轮带工具活动/);
});

test("workspaceKey：绝对路径规范化（同一工作区不同写法得到同一缓存键）", () => {
  assert.equal(workspaceKey("."), process.cwd());
  assert.equal(workspaceKey(process.cwd()), process.cwd());
});
