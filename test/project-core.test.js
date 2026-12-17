import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Store } from "../src/core/store.js";
import { changeProject, readProject, validateProject } from "../src/core/project.js";
import { CODES } from "../src/core/errors.js";
import { emptyTree } from "../src/core/tree.js";

const taskId = "R-001-T-1";
const proposal = { action: "propose", scope: "R-001", key: "db", title: "选择存储", options: ["本机", "云端"] };
const goal = { title: "离线可用", criteria: "断网可读写", constraints: "不出本机", reason: "支持出差" };
const target = { action: "propose", scope: "项目", key: "project-goal", options: [], title: "初始目标", goal };
const resolution = { action: "resolve", id: "D-001", result: "已同意" };
const record = { action: "record", id: "D-001", result: "已同意", choice: "本机", basis: "明确选择" };
const reuse = { action: "reuse", id: "D-001", taskId, reason: "沿用存储选择" };
const review = { action: "review", version: 1, taskId, status: "方向正常", current: "接入本地存储",
  next: "断网回归", chain: "读写与验收均在范围内", reason: "无需外部服务", plan: "按计划验证" };
const ui = { ui: true };
const chat = { quote: "  选本机\n", session: "session-b", turn: 3 };

async function fixture(t) {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "compass-project-"));
  t.after(() => fs.rm(dataDir, { recursive: true, force: true }));
  const store = new Store({ dataDir, workspacePath: dataDir });
  await store.init();
  const tree = emptyTree();
  tree.root.children = [
    { id: "R-001", children: [{ id: taskId, children: [{ id: `${taskId}-T-1` }] }] },
    { id: "R-002", children: [] }
  ];
  const read = () => readProject(store);
  const write = (input, ctx = {}) => store.run(async () => changeProject(store,
    { revision: (await read()).revision, ...input }, { ui: false, tree, ...ctx }));
  async function denied(input, ctx, code = CODES.INVALID_ARG) {
    const before = await read();
    await assert.rejects(write(input, ctx), { code });
    assert.deepEqual(await read(), before);
  }
  return { store, tree, write, denied, read, file: path.join(dataDir, "project.json") };
}

test("旧板只读不建文件，损坏数据拒绝读取和覆盖，导入校验返回原对象", async t => {
  const { file, store, read } = await fixture(t);
  const initial = await read();
  assert.deepEqual(initial, { revision: 0, goals: [], decisions: [], reviews: [] });
  assert.equal(validateProject(initial), initial);
  await assert.rejects(fs.stat(file), { code: "ENOENT" });
  for (const raw of ["{", "null", "{}", JSON.stringify({ ...initial, decisions: [null] }),
    JSON.stringify({ ...initial, goals: [{ ...goal, version: 1, decisionId: "D-001" }] })]) {
    await fs.writeFile(file, raw);
    await assert.rejects(read(), { code: CODES.STORE_CORRUPT });
    await assert.rejects(store.run(() => changeProject(store, { ...target, revision: 0 }, ui)), { code: CODES.STORE_CORRUPT });
    assert.equal(await fs.readFile(file, "utf8"), raw);
  }
});

test("入口隔离与目标保护，点击无伪造原话，暂缓和验证不生效", async t => {
  const { write, denied, read } = await fixture(t);
  await denied(proposal, ui);
  await denied({ ...proposal, key: "project-goal" });
  await denied({ ...target, scope: taskId });
  await denied({ ...target, goal: { ...goal, criteria: " " } });
  await denied({ ...target, options: ["确认"] });
  await write(target, ui);
  await denied(resolution);
  await denied(record, chat);
  await denied({ ...resolution, result: "附条件同意", condition: "一周内" }, ui);
  for (const result of ["暂缓", "要求验证"]) {
    const state = await write({ ...resolution, result, note: "请补证据" }, ui);
    assert.deepEqual(state.goals, []);
  }
  const state = await write({ ...resolution, quote: "冒名" }, { ...chat, ...ui });
  assert.deepEqual(state.goals, [{ ...goal, at: state.decisions[0].history.at(-1).at, decisionId: "D-001", version: 1 }]);
  const d = state.decisions[0];
  assert.equal(d.source, "ui");
  assert.equal(d.quote, undefined);
  assert.equal(d.note, undefined);
  assert.deepEqual(d.history.map(h => h.result), ["暂缓", "要求验证", "已同意"]);
  assert.deepEqual(await read(), state);
  await denied(resolution, ui, CODES.CONFLICT);
  await denied({ ...target, goal: { ...goal, reason: "重复提交" } });
});

test("拒绝的目标无版本，补充依据可重提，旧目标只在新版本确认后失效", async t => {
  const { write, denied } = await fixture(t);
  await write(target);
  const rejected = await write({ ...resolution, result: "已拒绝" }, ui);
  assert.deepEqual(rejected.goals, []);
  await denied(target);
  await write({ ...target, goal: { ...goal, reason: "用户补充了约束" }, supersedes: "D-001" });
  await write({ ...resolution, id: "D-002" }, ui);
  const next = { ...target, goal: { ...goal, criteria: "离线连续工作七天" } };
  await write(next);
  await denied({ ...next, goal: { ...goal, title: "其他" } }, ui, CODES.CONFLICT);
  const old = await write({ ...resolution, id: "D-003", result: "已拒绝" }, ui);
  assert.equal(old.goals.length, 1);
  assert.equal(old.decisions[1].supersededBy, undefined);
  await write({ ...next, goal: { ...next.goal, reason: "已补充验证" } });
  const updated = await write({ ...resolution, id: "D-004" }, ui);
  assert.deepEqual(updated.goals.map(g => g.version), [1, 2]);
  assert.equal(updated.decisions[1].supersededBy, "D-004");
  assert.deepEqual(updated.goals[0], old.goals[0]);
});

test("原话仅取自上下文，选项逐字匹配，行为推断不能授权，附条件保留证据", async t => {
  const { write, denied } = await fixture(t);
  for (const options of [[], [" "], ["本机", " 本机 "], [null]]) await denied({ ...proposal, options });
  const state = await write(proposal, { session: "session-a" });
  assert.equal(state.decisions[0].session, "session-a");
  await denied(record, ui);
  await denied({ ...record, quote: "冒名" }, {}, CODES.ORIGINAL_UNRESOLVED);
  await denied(record, { quote: " \n" }, CODES.ORIGINAL_UNRESOLVED);
  for (const patch of [{ choice: undefined }, { choice: " 本机" }, { basis: "猜测" }, { basis: "行为推断" },
    { result: "附条件同意" }, { result: "已拒绝", basis: "上下文同意" }]) await denied({ ...record, ...patch }, chat);
  const saved = await write({ ...record, result: "附条件同意", condition: "备份", quote: "冒名" }, chat);
  const d = saved.decisions[0];
  assert.equal(d.quote, chat.quote);
  assert.equal(d.turn, 3);
  assert.equal(d.proposedSession, "session-a");
  assert.equal(d.session, "session-b");
  assert.equal(d.condition, "备份");
  assert.equal(d.history[0].source, "chat");
  await denied({ ...proposal, scope: taskId }, {}, CODES.CONFLICT);
});

test("拒绝是可追溯的有效结论，同 key 父子不能重提，兄弟范围独立", async t => {
  const { write, denied, tree } = await fixture(t);
  await write(proposal);
  await denied(reuse);
  await denied({ ...proposal, scope: taskId }, {}, CODES.CONFLICT);
  await write({ ...record, result: "已拒绝", choice: undefined }, { quote: "这两个都不要" });
  for (const scope of ["项目", "R-001", taskId]) await denied({ ...proposal, scope }, {}, CODES.CONFLICT);
  await write({ ...proposal, scope: "R-002" });
  await denied({ ...reuse, taskId: "R-002" });
  await denied({ ...reuse, taskId: "ROOT" }, {}, CODES.TASK_NOT_FOUND);
  const saved = await write({ ...reuse, taskId: `${taskId}-T-1` });
  assert.equal(saved.decisions[0].refs[0].reason, reuse.reason);
  await denied({ ...reuse, taskId: `${taskId}-T-1` }, {}, CODES.CONFLICT);
  tree.root.children[0].trashedAt = new Date().toISOString();
  await denied(reuse, {}, CODES.TASK_NOT_FOUND);
  tree.root.children[1].children.push(tree.root.children[0].children.pop());
  await denied(reuse);
});

test("任务移到已决父级之下后，重新核对待决方案的范围", async t => {
  const { tree, write, denied } = await fixture(t);
  await write({ ...proposal, scope: taskId });
  await write({ ...proposal, scope: "R-002" });
  await write({ ...resolution, id: "D-002", choice: "云端" }, ui);
  tree.root.children[1].children.push(tree.root.children[0].children.pop());
  await denied(record, chat, CODES.CONFLICT);
  await write({ ...reuse, id: "D-002" });
});

test("替代须同 key 同范围，拒绝新方案不使旧结论失效，确认后不可再用旧结论", async t => {
  const { write, denied } = await fixture(t);
  const replacement = { ...proposal, supersedes: "D-001", options: ["内网"] };
  await write(proposal);
  await write(record, chat);
  await denied({ ...replacement, key: "other" });
  await denied({ ...replacement, scope: taskId });
  await denied({ ...target, supersedes: "D-001" });
  await write(replacement);
  await write({ ...resolution, id: "D-002", result: "已拒绝" }, ui);
  await write(reuse);
  await write(replacement);
  const saved = await write({ ...resolution, id: "D-003", choice: "内网" }, ui);
  assert.equal(saved.decisions[0].supersededBy, "D-003");
  await denied({ ...reuse, taskId: `${taskId}-T-1` });
  await write({ ...reuse, id: "D-003" });
});

test("审查需当前目标和完整任务链，变更须关联尚未确认的目标", async t => {
  const { write, denied } = await fixture(t);
  await denied(review, {}, CODES.CONFLICT);
  await write(target);
  await write(resolution, ui);
  await denied(review, ui);
  await denied({ ...review, taskId: "不存在" }, {}, CODES.TASK_NOT_FOUND);
  for (const k of ["current", "next", "chain", "reason", "plan", "status"]) await denied({ ...review, [k]: "" });
  for (const status of ["方向正常", "发现更优路径", "任务链过度延伸", "偏离项目目标"]) await write({ ...review, status });
  const change = { ...review, status: "涉及目标变更" };
  await denied(change);
  await denied({ ...change, decisionId: "D-001" });
  await write(proposal);
  await denied({ ...change, decisionId: "D-002" });
  await write({ ...target, goal: { ...goal, title: "离线优先" } });
  const saved = await write({ ...change, decisionId: "D-003" });
  assert.equal(saved.reviews.length, 5);
  assert.equal(saved.reviews.at(-1).decisionId, "D-003");
  await write({ ...resolution, id: "D-003" }, ui);
  await denied(review, {}, CODES.CONFLICT);
  await denied({ ...change, version: 2, decisionId: "D-003" });
});

test("暂缓后点击确认只在历史保留原话，导入拒绝篡改记录及越权目标", async t => {
  const { write } = await fixture(t);
  await write(proposal, { session: "session-a" });
  await write({ ...record, result: "暂缓", choice: undefined }, { ...chat, quote: "先等等" });
  await write({ ...resolution, choice: "本机" }, ui);
  await write(target);
  const state = await write({ ...resolution, id: "D-002" }, ui);
  const [d] = state.decisions;
  assert.equal(d.history[0].quote, "先等等");
  assert.equal(d.history[0].session, "session-b");
  assert.equal(d.history[1].quote, undefined);
  assert.equal(d.quote, undefined);
  assert.equal(d.session, "session-a");
  for (const tamper of [
    s => { s.decisions[0].choice = "云端"; },
    s => { s.decisions[0].history[0].quote = ""; },
    s => { s.decisions[1].history[0].source = "chat"; },
    s => { s.decisions[1].history = []; },
    s => { s.goals[0].criteria = "擅改标准"; },
    s => { s.decisions[0].supersededBy = "D-002"; }
  ]) {
    const copy = structuredClone(state);
    tamper(copy);
    assert.throws(() => validateProject(copy), { code: CODES.STORE_CORRUPT });
  }
});

test("目标可在会话中明确同意或拒绝，推断不能批准且保留真实原话", async t => {
  const { write, denied } = await fixture(t);
  await write(target, { session: "session-a" });
  await denied({ action: "record", id: "D-001", result: "已同意", basis: "上下文同意" }, chat);
  await denied({ action: "record", id: "D-001", result: "已同意", basis: "行为推断" }, chat);
  const accepted = await write({ action: "record", id: "D-001", result: "已同意", basis: "明确选择" }, chat);
  assert.equal(accepted.goals.length, 1);
  assert.equal(accepted.decisions[0].source, "chat");
  assert.equal(accepted.decisions[0].quote, chat.quote);
  assert.equal(accepted.decisions[0].turn, 3);
  await write({ ...target, goal: { ...goal, title: "新的目标", criteria: "新的验收" } });
  const rejected = await write({ action: "record", id: "D-002", result: "已拒绝", basis: "明确选择" }, { ...chat, quote: "不同意这个目标" });
  assert.equal(rejected.goals.length, 1);
  assert.equal(rejected.decisions[0].supersededBy, undefined);
  assert.equal(rejected.decisions[1].history[0].quote, "不同意这个目标");
});

test("两个 Store 并发提交同 revision 只有一个成功，缺版本和过期写均被拒绝", async t => {
  const { store, tree, read, denied } = await fixture(t);
  const other = new Store({ dataDir: store.dataDir, workspacePath: store.workspacePath });
  const results = await Promise.allSettled([store, other].map((s, i) => s.run(() =>
    changeProject(s, { ...proposal, key: `db-${i}`, revision: 0 }, { ui: false, tree }))));
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  assert.equal(results.find(r => r.status === "rejected").reason.code, CODES.CONFLICT);
  assert.equal((await read()).revision, 1);
  for (const revision of [0, undefined, "1"]) await denied({ ...resolution, revision, choice: "本机" }, ui, CODES.CONFLICT);
});

test("AI 可修订待确认目标并保留原提案，但不能修改已生效目标", async t => {
  const { write, read, denied } = await fixture(t);
  const first = await write(target, { session: "session-a" });
  const originalAt = first.decisions[0].at;
  const revisedGoal = { ...goal, title: "离线优先", reason: "根据讨论修正目标表述" };
  const revised = await write({ action: "revise", id: "D-001", title: revisedGoal.title, goal: revisedGoal });
  assert.equal(revised.decisions[0].id, "D-001");
  assert.equal(revised.decisions[0].title, "离线优先");
  assert.equal(revised.decisions[0].proposalHistory[0].goal.title, goal.title);
  assert.equal(revised.decisions[0].proposalHistory[0].at, originalAt);
  assert.equal(revised.goals.length, 0);
  await denied({ action: "revise", id: "D-001", title: revisedGoal.title, goal: revisedGoal });
  await denied({ action: "revise", id: "D-001", title: revisedGoal.title, goal: revisedGoal }, ui);
  await write({ ...resolution, id: "D-001" }, ui);
  assert.equal((await read()).goals[0].title, "离线优先");
  await denied({ action: "revise", id: "D-001", title: "擅改", goal: { ...revisedGoal, title: "擅改" } }, {}, CODES.CONFLICT);
});

test("普通待确认提案也可修订，历史方案选择按当时快照核验", async t => {
  const { write, read } = await fixture(t);
  await write(proposal, { session: "session-a" });
  await write({ ...record, result: "暂缓", choice: "本机", basis: "明确选择" }, { ...chat, quote: "先按本机暂缓" });
  const state = await write({ action: "revise", id: "D-001", title: "重新选择存储", options: ["本地文件", "本地数据库"] });
  assert.equal(state.decisions[0].result, "待裁决");
  assert.equal(state.decisions[0].choice, undefined);
  assert.deepEqual(state.decisions[0].history[0].options, ["本机", "云端"]);
  assert.equal(state.decisions[0].proposalHistory.length, 1);
  assert.equal(validateProject(state), state);
  assert.equal((await read()).decisions[0].title, "重新选择存储");
});
