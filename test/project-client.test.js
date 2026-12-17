import test from "node:test";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { CompassApi } from "../src/client/api.js";
import { actionable, goalProposal, projectHandoff, projectSummary, relatedDecisions, resolution } from "../src/client/project-view.js";

const goal = {title: "迁移", criteria: "回归通过", constraints: "数据保留", reason: "升级"};
const item = {id: "D-002", title: "路径", scope: "项目", options: ["方案甲", "方案乙"], result: "待裁决", refs: [{taskId: "T-1"}]};

test("目标仅能明确确认，不把提案或附条件同意变为授权", () => {
  const proposal = goalProposal(4, goal);
  assert.deepEqual(proposal, {action: "propose", revision: 4, key: "project-goal", scope: "项目", title: goal.title, options: [], goal});
  const d = {...proposal, id: "D-001", result: "待裁决"};
  assert.equal(resolution(5, d, {}), null);
  assert.equal(resolution(5, d, {result: "附条件同意", condition: "验证"}), null);
  assert.deepEqual(resolution(5, d, {result: "已同意"}), {action: "resolve", id: "D-001", result: "已同意", revision: 5});
});

test("精确选择方案、条件非空，切换拒绝后不发送旧选择或条件", () => {
  const draft = {choice: "方案乙", result: "附条件同意", condition: "通过验证", note: " 复查 "};
  assert.equal(resolution(1, item, {...draft, choice: "乙"}), null);
  assert.equal(resolution(1, item, {...draft, condition: " "}), null);
  assert.deepEqual(resolution(1, item, draft), {...draft, note: "复查", action: "resolve", revision: 1, id: item.id});
  assert.deepEqual(resolution(1, item, {...draft, result: "已拒绝"}), {result: "已拒绝", note: "复查", action: "resolve", revision: 1, id: item.id});
  for (const result of ["暂缓", "要求验证"]) assert.ok(actionable({...item, result}));
  assert.equal(actionable({...item, supersededBy: "D-003"}), false);
});

test("按目标版本与节点取最新审查，交接与追溯共用引用编号", () => {
  const state = {goals: [{...goal, version: 2, decisionId: "D-001"}], decisions: [item, {...item, id: "D-003", refs: [], scope: "T-3"}], reviews: []};
  assert.doesNotMatch(projectHandoff(state, "T-1"), /方向正常/);
  state.reviews.push({version: 1, taskId: "T-2", status: "偏离项目目标"}, {version: 2, taskId: "T-1", status: "发现更优路径"});
  assert.equal(projectSummary(state).alerts.length, 1);
  state.reviews.push({version: 2, taskId: "T-1", status: "方向正常", decisionId: item.id});
  assert.deepEqual(projectSummary(state).alerts, []);
  assert.deepEqual(relatedDecisions(state, "T-1"), [item]);
  assert.match(projectHandoff(state, "T-1"), /D-002 · 路径/);
  assert.doesNotMatch(projectHandoff(state, "T-1"), /D-003/);
});

test("项目请求携带工作区，读取裸状态，冲突保留宿主错误", async t => {
  const cwd = "D:\\项目 & A";
  const data = {revision: 0, goals: [], decisions: [], reviews: []};
  const payload = goalProposal(0, goal);
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(data));
  assert.deepEqual(await CompassApi.project(cwd), data);
  assert.equal(new URL(fetch.mock.calls[0].arguments[0], "http://localhost").searchParams.get("cwd"), cwd);
  assert.deepEqual(await CompassApi.saveProject(cwd, payload), data);
  const [url, init] = fetch.mock.calls[1].arguments;
  assert.equal(url, "/api/compass/project");
  assert.equal(init.method, "POST");
  assert.deepEqual(JSON.parse(init.body), {...payload, cwd});
  fetch.mock.mockImplementation(async () => Response.json({error: {code: "E_CONFLICT", message: "版本过期"}}, {status: 409}));
  await assert.rejects(CompassApi.saveProject(cwd, payload), /版本过期/);
});

test("项目中心复用任务清单行，只有详情按钮打开记录弹窗", async () => {
  const center = await readFile(new URL("../src/client/ProjectCenter.js", import.meta.url), "utf8");
  const board = await readFile(new URL("../src/client/CompassTab.js", import.meta.url), "utf8");
  const css = await readFile(new URL("../src/client/styles.css", import.meta.url), "utf8");
  assert.match(center, /function DecisionRow[\s\S]*?tree-row pc-list-row/);
  assert.match(center, /function GoalRow[\s\S]*?tree-row pc-list-row/);
  assert.match(center, /focused && h\(PortalDialog/);
  assert.match(center, /DialogHead/);
  assert.doesNotMatch(center, /return h\(PortalDialog/);
  assert.match(center, /ProjectNavigation/);
  assert.match(center, /className: "tree pc-tree"/);
  assert.match(center, /className: "view-tabs project-navigation"/);
  assert.doesNotMatch(center, /aria-label": "项目中心"/);
  assert.match(board, /project\.target \? h\(ProjectCenter/);
  assert.match(board, /className: "topbar compass-main-tabs"/);
  assert.equal(board.match(/h\(ProjectNavigation/g)?.length, 1);
  assert.doesNotMatch(center, /h\(ProjectNavigation/);
  assert.match(center, /goalView/);
  assert.match(center, /decisionView/);
  assert.match(center, /label: "方向审查"/);
  assert.doesNotMatch(center, /h\("h3", null, "待处理"\)/);
  assert.doesNotMatch(center, /h\("h3", null, "任务链方向审查"\)/);
  assert.doesNotMatch(board, /ProjectEntry/);
  assert.doesNotMatch(css, /\.pc-dialog|\.pc-entry|\.dsh-compass-portal \.pc-content/);
});
