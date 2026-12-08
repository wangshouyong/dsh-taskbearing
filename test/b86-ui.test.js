import assert from "node:assert/strict";
import test from "node:test";

import { formatHandoff } from "../src/client/copy-format.js";
import {
  POINTER_FILTERS,
  changeGroups,
  describeTransition,
  filterPointers,
  formatPointerAt,
  openQuestions,
  pointerRow,
  staleDetailHint
} from "../src/client/pointer-view.js";

const at = (hour) => `2026-12-08T${String(hour).padStart(2, "0")}:00:00+08:00`;
/** 把任意 ISO 时间按**本地钟**格式化：CI 跑在 UTC，断言不能写死 +08 的墙上时间 */
const localStamp = (iso) => {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};
const state = (hour, note) => ({ kind: "state", session: "s-1", at: at(hour), note });
const legacyState = (hour, note) => ({ session: "s-1", at: at(hour), note });
const user = (hour, note, extra = {}) => ({ kind: "comment", author: "user", session: "s-1", at: at(hour), note, ...extra });
const agent = (hour, note) => ({ kind: "comment", author: "agent", session: "s-1", at: at(hour), note });

test("filterPointers：全部/变更/问答三种筛选，缺省 kind 视为变更", () => {
  const list = [state(9, "建任务"), user(10, "为什么先做这条？"), agent(11, "因为它是验收项"), legacyState(12, "改状态")];
  assert.deepEqual(filterPointers(list, POINTER_FILTERS.ALL).map((p) => p.note), list.map((p) => p.note));
  assert.deepEqual(filterPointers(list, POINTER_FILTERS.STATE).map((p) => p.note), ["建任务", "改状态"]);
  assert.deepEqual(filterPointers(list, POINTER_FILTERS.COMMENT).map((p) => p.note), ["为什么先做这条？", "因为它是验收项"]);
  assert.equal(filterPointers(null, POINTER_FILTERS.ALL).length, 0);
});

test("openQuestions：只取最后一条 AI 答复之后的用户追问；无答复时取全部", () => {
  assert.deepEqual(openQuestions([state(9, "建任务"), user(10, "q1")]).map((p) => p.note), ["q1"]);
  assert.deepEqual(openQuestions([user(9, "q1"), user(10, "q2"), agent(11, "a1")]).map((p) => p.note), []);
  assert.deepEqual(
    openQuestions([user(9, "q1"), agent(10, "a1"), user(11, "q2"), user(12, "q3")]).map((p) => p.note),
    ["q2", "q3"]
  );
});

test("pointerRow：comment 带作者标签，state 不带", () => {
  const userRow = pointerRow(user(10, "q"), 0);
  assert.equal(userRow.isComment, true);
  assert.equal(userRow.authorLabel, "你");
  assert.equal(userRow.at, localStamp(at(10)));

  const agentRow = pointerRow(agent(11, "a"), 1);
  assert.equal(agentRow.authorLabel, "AI");

  const stateRow = pointerRow(state(9, "n"), 2);
  assert.equal(stateRow.isComment, false);
  assert.equal(stateRow.authorLabel, "");
});

test("staleDetailHint：讨论比详情新才提示，且只提示不改数据", () => {
  const pointers = [state(9, "建任务"), user(12, "这条过期了吧？")];
  const detailMs = Date.parse(at(10));
  const hint = staleDetailHint({ detailMtime: detailMs, pointers });
  // 详情时间按本地钟展示（与追溯链口径一致），故只断言形状与先后，不写死时区
  assert.equal(hint, `详情写于 ${localStamp(at(10))}，讨论更新到 ${localStamp(at(12))}（1 条），结论可能已过期`);

  assert.equal(staleDetailHint({ detailMtime: Date.parse(at(13)), pointers }), null, "详情更新则不提示");
  assert.equal(staleDetailHint({ detailMtime: detailMs, pointers: [state(9, "n")] }), null, "没有问答不提示");
  assert.equal(staleDetailHint({ detailMtime: 0, pointers }), null, "详情不存在不提示");
});

test("formatHandoff：有待回复时加「未答复问题」一节，否则整节省略", () => {
  const node = { id: "R-001-T-1", title: "曲线能拖控制点", exec_state: "进行中", verdict_state: null, pointers: [] };
  const base = formatHandoff(node, ["需求 › 任务"], { id: "R-001", surface: "把图变成能拖的形状" }, "详情正文", "备注正文");
  assert.doesNotMatch(base, /未答复问题/);

  const withPending = formatHandoff(
    node,
    ["需求 › 任务"],
    { id: "R-001", surface: "把图变成能拖的形状" },
    "详情正文",
    "备注正文",
    [user(12, "这个 1px padding 能删吗？")]
  );
  assert.match(withPending, /## 未答复问题/);
  assert.match(withPending, /\[2026-12-08 12:00\] 这个 1px padding 能删吗？（等待回答）/);

  // 顺序：详情 → 备注 → 未答复问题
  assert.ok(withPending.indexOf("## 详情（AI 写）") < withPending.indexOf("## 用户备注"));
  assert.ok(withPending.indexOf("## 用户备注") < withPending.indexOf("## 未答复问题"));

  // 空内容不产生空行条目
  const blank = formatHandoff(node, ["x"], null, "", "", [{ at: at(12), note: "   " }]);
  assert.doesNotMatch(blank, /未答复问题/);
});

test("formatPointerAt：UTC 的 at 按本地钟显示（与详情 mtime 同口径），非法输入返回空串", () => {
  const utc = "2026-12-08T08:51:50.270Z";
  const d = new Date(utc);
  const pad = (n) => String(n).padStart(2, "0");
  const expect = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  assert.equal(formatPointerAt(utc), expect);
  assert.equal(formatPointerAt("not-a-time"), "");
  assert.equal(formatPointerAt(undefined), "");
});
test("changeGroups：按变更分组，问答挂在所属变更下，无前置的进 leading 组", () => {
  const s1 = { ...state(9, "建任务"), from: null, to: { exec_state: "未开始", verdict_state: null } };
  const s2 = { ...state(11, "开工"), from: { exec_state: "未开始", verdict_state: null }, to: { exec_state: "进行中", verdict_state: null } };
  const groups = changeGroups([s1, user(10, "q1"), agent(10, "a1"), s2, user(12, "q2")]);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].state.note, "建任务");
  assert.deepEqual(groups[0].comments.map((c) => c.note), ["q1", "a1"]);
  assert.equal(groups[1].comments.length, 1);
  assert.equal(groups[1].pending, true, "末条是用户追问 ⇒ 该组待回复");
  assert.equal(groups[0].pending, false);

  const leading = changeGroups([user(9, "先问一句"), s1]);
  assert.equal(leading[0].key, "leading");
  assert.equal(leading[0].comments.length, 1);
});

test("describeTransition：创建 / 状态迁移 / 未变 / 未记前后态", () => {
  assert.equal(
    describeTransition({ kind: "state", from: null, to: { exec_state: "未开始", verdict_state: null } }),
    "创建 · 未开始"
  );
  assert.equal(
    describeTransition({
      kind: "state",
      from: { exec_state: "进行中", verdict_state: null },
      to: { exec_state: "已执行", verdict_state: null }
    }),
    "进行中 → 已执行"
  );
  assert.match(
    describeTransition({
      kind: "state",
      from: { exec_state: "进行中", verdict_state: null },
      to: { exec_state: "进行中", verdict_state: "待裁决" }
    }),
    /裁决 无 → 待裁决/
  );
  assert.match(
    describeTransition({
      kind: "state",
      from: { exec_state: "进行中", verdict_state: null },
      to: { exec_state: "进行中", verdict_state: null }
    }),
    /状态未变/
  );
  assert.equal(describeTransition({ kind: "state" }), "（未记前后态）");
  assert.equal(describeTransition({ kind: "comment", author: "user", note: "x" }), "");
});