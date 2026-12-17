import * as React from "react";
import { CompassApi } from "./api.js";
import { Icon } from "./icons.js";
import { PortalDialog, DialogHead } from "./modal.js";
import { actionable, goalProposal, projectSummary, relatedDecisions, resolution } from "./project-view.js";

const { createElement: h, useState, useRef, useEffect, useCallback } = React;
const time = at => at ? new Date(at).toLocaleString("zh-CN", { hour12: false }) : "";
const button = (label, onClick, props = {}) => h("button", { type: "button", className: "btn", onClick, ...props }, label);
const hint = text => h("div", { className: "pc-hint" }, text);
const line = (label, text) => text ? h("div", { className: "pc-line" }, h("span", null, label), h("div", null, text)) : null;
const goalFields = { title: "目标", criteria: "达成标准", constraints: "约束", reason: "提出原因" };
const showGoal = goal => [["criteria", "达成标准"], ["constraints", "约束"], ["reason", "变更原因"]].map(([key, label]) => h(React.Fragment, { key }, line(label, goal[key] || "未填写")));

export function useProject(cwd, visible) {
  const [snapshot, setSnapshot] = useState(null);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sequence = useRef(0);
  const writing = useRef(false);
  const drafts = useRef(new Map());
  const request = useCallback(async (payload, background = false) => {
    if (!cwd || writing.current) return false;
    const token = ++sequence.current;
    writing.current = !!payload;
    if (!background) setBusy(true);
    try {
      const data = await (payload ? CompassApi.saveProject(cwd, payload) : CompassApi.project(cwd));
      if (token !== sequence.current) return false;
      if (!Number.isInteger(data.revision) || ![data.goals, data.decisions, data.reviews].every(Array.isArray)) throw new Error("项目数据格式异常");
      setSnapshot({ cwd, data });
      setError("");
      return true;
    } catch (err) {
      if (token === sequence.current) setError(err.message || String(err));
      return false;
    } finally {
      if (token === sequence.current) {
        writing.current = false;
        setBusy(false);
      }
    }
  }, [cwd]);
  useEffect(() => {
    setTarget(null);
    setError("");
    setBusy(false);
    drafts.current.clear();
    return () => { sequence.current++; writing.current = false; };
  }, [cwd]);
  useEffect(() => {
    if (!cwd || !visible) return;
    const refresh = () => { if (document.visibilityState === "visible") void request(null, true); };
    refresh();
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [request, visible, cwd]);
  return { data: snapshot?.cwd === cwd ? snapshot?.data : null, error, busy, request, target, drafts,
    open: (page = "goal", id = null) => { setTarget({ page, id }); void request(); },
    close: () => { if (!writing.current) setTarget(null); } };
}

/** 与任务看板共用的侧栏一级导航，不新增宿主入口。 */
export function ProjectNavigation({ project, active = "tasks" }) {
  const summary = project.data && projectSummary(project.data);
  const tab = (id, label) => h("button", { type: "button", className: `view-tab ${active === id ? "on" : ""}`, onClick: () => id === "tasks" ? project.close() : project.open(id), "aria-pressed": active === id },
    label, id === "decision" && summary?.pending.length ? h("span", { className: "nav-count" }, summary.pending.length) : null);
  return h("div", { className: "view-tabs project-navigation", role: "group", "aria-label": "任务板栏目" },
    tab("tasks", "任务看板"), tab("goal", "项目目标"), tab("decision", "用户裁决"));
}

function record(item) {
  if (!item.source) return null;
  return h("div", { className: "pc-record" },
    hint([item.result, item.source === "ui" ? "用户界面操作" : item.source === "chat" ? "会话记录" : null, time(item.at)].filter(Boolean).join(" · ")),
    line("选择", item.choice), line("条件", item.condition), line("备注", item.note), line("依据", item.basis), line("原话", item.quote),
    line("来源", item.session && item.turn ? `会话第 ${item.turn} 轮` : item.session ? "AI 提案" : null));
}

export function ProjectTrace({ project, id }) {
  if (project.error || !project.data) return button(project.error ? `项目引用读取失败 · ${project.error}` : "正在读取项目引用…", () => project.open());
  const data = project.data;
  const decisions = relatedDecisions(data, id, project.tree);
  const reviews = data.reviews.filter(r => r.taskId === id);
  if (!decisions.length && !reviews.length) return null;
  return h("details", { className: "pc-trace" },
    h("summary", null, `项目追溯 · ${decisions.map(d => d.id).join("、")} ${reviews.length} 次审查`),
    decisions.map(d => h("div", { key: d.id }, button(`${d.id} · ${d.title} · ${d.result}`, () => project.open("decision", d.id), { className: "link-btn" }),
      d.refs?.filter(ref => ref.taskId === id).map((ref, i) => h("div", { key: i }, `${time(ref.at)} · ${ref.reason || "引用"}`)),
      d.history?.map((event, i) => h("div", { key: i }, record(event))))),
    reviews.slice().reverse().map((r, i) => h("div", { key: i }, `v${r.version} · ${r.status} · ${time(r.at)} ${r.decisionId || ""}`, line("原因", r.reason), line("计划", r.plan))));
}

function useDraft(cache, key, initial) {
  const [value, setValue] = useState(() => cache.current.get(key) ?? initial);
  return [value, next => { cache.current.set(key, next); setValue(next); }];
}

function Proposal({ goal, submit, revision, drafts }) {
  const [editing, setEditing] = useDraft(drafts, "editing", false);
  const [fields, setFields] = useDraft(drafts, "fields", { title: goal?.title || "", criteria: goal?.criteria || "", constraints: goal?.constraints || "", reason: "", base: goal?.version ?? 0 });
  const stale = fields.base !== (goal?.version ?? 0);
  if (!editing) return button(goal ? "提出目标变更" : "提出目标", () => setEditing(true));
  return h("div", { className: "pc-editor" },
    Object.entries(goalFields).map(([key, label]) => h("label", { key }, label,
      h("textarea", { rows: key === "title" ? 1 : 3, value: fields[key], onChange: e => setFields({ ...fields, [key]: e.target.value }) }))),
    stale && button("当前目标已更新，核对草稿后点击此处继续", () => setFields({ ...fields, base: goal?.version ?? 0 })),
    hint("提交后进入待确认列表，确认后才生成新版本。"),
    h("div", { className: "pc-actions" }, button("取消", () => setEditing(false)),
      button("提交目标提案", () => submit(goalProposal(revision, fields)), { className: "btn primary", disabled: stale || Object.keys(goalFields).some(k => !fields[k].trim()) })));
}

function GoalConfirmation({ item, revision, submit }) {
  const decide = result => () => submit({ action: "resolve", revision, id: item.id, result });
  return h("div", { className: "pc-confirm" },
    hint("确认后，后续任务链按这个目标审查。"),
    h("div", { className: "pc-actions" },
      button("同意并启用", decide("已同意"), { className: "btn primary" }),
      button("拒绝", decide("已拒绝")),
      button("暂缓", decide("暂缓"), { className: "link-btn" }),
      button("要求验证", decide("要求验证"), { className: "link-btn" })));
}

function decisionTone(item) {
  if (item.supersededBy || item.result === "已拒绝") return { badge: "tone-gray", dot: "exec-idle" };
  if (item.result === "已同意") return { badge: "tone-green", dot: "exec-done" };
  if (item.result === "附条件同意") return { badge: "tone-orange", dot: "exec-doing" };
  if (actionable(item)) return { badge: "tone-orange", dot: "exec-blocked" };
  return { badge: "tone-gray", dot: "exec-idle" };
}

function DecisionRow({ item, onOpen }) {
  const tone = decisionTone(item);
  return h("div", { className: "tree-row pc-list-row" },
    h("span", { className: `row-dot ${tone.dot}` }),
    h("div", { className: "row-main", title: `${item.id} · ${item.scope}` }, h("span", { className: "row-text" }, item.title)),
    h("span", { className: `badge ${tone.badge}` }, item.supersededBy ? "已替代" : item.result),
    h("button", { type: "button", className: "row-detail-btn pc-row-detail", onClick: onOpen, "aria-label": `查看裁决详情：${item.title}` }, "详情"));
}

function GoalRow({ goal, current, onOpen }) {
  return h("div", { className: "tree-row pc-list-row" },
    h("span", { className: `row-dot ${current ? "exec-done" : "exec-idle"}` }),
    h("div", { className: "row-main", title: goal.decisionId }, h("span", { className: "row-text" }, goal.title)),
    h("span", { className: `badge ${current ? "tone-green" : "tone-gray"}` }, current ? `v${goal.version} 当前` : `v${goal.version}`),
    h("button", { type: "button", className: "row-detail-btn pc-row-detail", onClick: onOpen, "aria-label": `查看目标详情：${goal.title}` }, "详情"));
}

function SectionTabs({ value, onChange, items, label }) {
  return h("div", { className: "view-tabs pc-section-tabs", role: "tablist", "aria-label": label },
    items.map(item => h("button", { key: item.value, type: "button", className: `view-tab ${value === item.value ? "on" : ""}`, onClick: () => onChange(item.value), role: "tab", "aria-selected": value === item.value }, item.label)));
}

function Decision({ item, revision, submit, source, drafts }) {
  const [draft, setDraft] = useDraft(drafts, item.id, { revision, choice: "", condition: "", note: "", result: "" });
  const payload = resolution(revision, item, draft);
  const update = key => e => setDraft({ ...draft, [key]: e.target.value });
  const results = ["已同意", "附条件同意", "已拒绝", "暂缓", "要求验证"].filter(r => !item.goal || r !== "附条件同意");
  const agreeing = ["已同意", "附条件同意"].includes(draft.result);
  const stale = draft.revision !== revision;
  const tone = decisionTone(item).badge;
  return h("article", { className: "pc-item pc-detail" },
    h("div", { className: "pc-item-head" }, h("strong", null, item.title), h("span", { className: `badge ${tone}` }, item.supersededBy ? "已替代" : item.result)),
    hint(`${item.id} · ${item.scope} · ${time(item.at)}${item.supersededBy ? ` · 由 ${item.supersededBy} 替代` : ""}`),
    item.goal && showGoal(item.goal),
    item.options.length > 0 && h("ol", { className: "pc-options" }, item.options.map((opt, i) => h("li", { key: i }, opt))),
    line("拟替代", item.supersedes), record(item.history?.at(-1) ?? item),
    item.refs?.map((ref, i) => h("div", { key: i }, line(`引用 ${ref.taskId}`, [time(ref.at), ref.reason].filter(Boolean).join(" · ")))),
    item.quote && item.session && !!item.turn && button(`跳到第 ${item.turn} 轮`, () => source(item.history.at(-1)), { className: "link-btn" }),
    !!item.history?.length && h("details", null, h("summary", null, `查看历史（${item.history.length}）`), item.history.slice().reverse().map((event, i) => h("div", { key: i }, record(event)))),
    !!item.proposalHistory?.length && h("details", null, h("summary", null, `提案修订（${item.proposalHistory.length}）`), item.proposalHistory.slice().reverse().map((event, i) => h("div", { key: i }, hint(time(event.at)), event.goal ? h(React.Fragment, null, line("原目标", event.goal.title), showGoal(event.goal)) : line("提案", event.title)))),
    actionable(item) && h(React.Fragment, null,
      hint("请在会话中回复 AI：同意、拒绝或需要修改。"),
      h("details", { className: "pc-manual" }, h("summary", null, "在面板中处理"),
        item.goal ? h(GoalConfirmation, { item, revision, submit }) : h("div", { className: "pc-editor" },
          stale && button("项目已更新，核对后保留本条草稿", () => setDraft({ ...draft, revision })),
          h("label", null, "裁决结果", h("select", { value: draft.result, onChange: update("result") }, h("option", { value: "" }, "请选择"), results.map(r => h("option", { key: r, value: r }, r === "已同意" ? "同意" : r === "已拒绝" ? "拒绝" : r)))),
          agreeing && item.options.length > 0 && h("label", null, "选择方案", h("select", { value: draft.choice, onChange: update("choice") }, h("option", { value: "" }, "请选择方案"), item.options.map((opt, i) => h("option", { key: i, value: opt }, `${i + 1}. ${opt}`)))),
          draft.result === "附条件同意" && h("label", null, "生效条件", h("textarea", { value: draft.condition, onChange: update("condition") })),
          draft.result && h("label", null, "备注（可选）", h("textarea", { value: draft.note, rows: 2, onChange: update("note") })),
          button("提交裁决", () => submit(payload), { className: payload && !stale ? "btn primary" : "btn", disabled: !payload || stale })))));
}

function Review({ review: r, jump }) {
  return h("article", { className: "pc-item" },
    h("div", { className: "pc-item-head" }, h("strong", { className: r.status === "方向正常" ? "" : "pc-warning" }, r.status), h("span", { className: "badge tone-gray" }, `目标 v${r.version}`)),
    hint(`${r.taskId} · ${time(r.at)}`),
    line("当前任务", r.current), line("后续任务", r.next), line("整条任务链", r.chain), line("判断依据", r.reason), line("建议方案", r.plan),
    r.decisionId && button(`查看裁决 ${r.decisionId}`, () => jump(r.decisionId), { className: "link-btn" }));
}

/** 桌面右侧栏内页。沿用 CompassTab 根节点、设计令牌和底部状态栏。 */
export function ProjectCenter({ project, cwd, jumpSource }) {
  const { data, busy, error, target, request, drafts } = project;
  const [page, setPage] = useState(target.page);
  const [focus, setFocus] = useState(target.id);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("全部");
  const [goalView, setGoalView] = useState("goals");
  const [decisionView, setDecisionView] = useState("pending");
  const body = useRef(null);
  useEffect(() => {
    setPage(target.page);
    setFocus(target.id);
    body.current?.scrollTo(0, 0);
  }, [target.page, target.id]);
  const source = async item => { try { setNotice(await jumpSource(item) || ""); } catch (e) { setNotice(e.message); } };
  const match = d => (filter === "全部" || (d.supersededBy ? "已替代" : d.result) === filter) && JSON.stringify(d).toLowerCase().includes(query.trim().toLowerCase());
  const jump = id => {
    setQuery("");
    setFilter("全部");
    setPage("decision");
    const selected = data?.decisions.find(d => d.id === id);
    if (selected) setDecisionView(actionable(selected) ? "pending" : "history");
    setFocus(id);
    body.current?.scrollTo(0, 0);
  };
  const submit = async payload => {
    setNotice("");
    if (await request(payload)) {
      if (payload.id) drafts.current.delete(payload.id);
      else { drafts.current.delete("fields"); drafts.current.delete("editing"); }
      setNotice(payload.action === "propose" ? "已提出目标，等待明确确认。" : `${payload.id} · ${payload.result}`);
      if (page === "decision") setFocus(null);
      else body.current?.scrollTo(0, 0);
    }
  };
  const { goal, pending, alerts } = data ? projectSummary(data) : { pending: [], alerts: [] };
  const decision = d => h(DecisionRow, { key: d.id, item: d, onOpen: () => setFocus(d.id) });
  const focused = data?.decisions.find(d => d.id === focus);
  const history = data?.decisions.filter(d => !actionable(d) && match(d)).reverse();
  const proposals = pending.filter(d => d.goal);
  const reviews = data?.reviews.slice().reverse();
  const review = (r, i) => h(Review, { key: `${r.at}-${r.taskId}-${i}`, review: r, jump });
  return h(React.Fragment, null,
    page === "decision" && h("div", { className: "topbar" },
      h("div", { className: "topbar-tools" },
        h("div", { className: "search-box" }, h("span", { className: "search-icon" }, h(Icon, { name: "search", size: 14 })),
          h("input", { type: "search", className: "search-input", value: query, placeholder: "搜索裁决、原话或任务…", "aria-label": "搜索裁决", onChange: e => { setFocus(null); setQuery(e.target.value); }, onKeyDown: e => { if (e.key === "Escape") setQuery(""); } })),
        h("select", { className: "decision-filter", value: filter, "aria-label": "按结果筛选", onChange: e => { setFocus(null); setFilter(e.target.value); } }, ["全部", "待裁决", "已同意", "附条件同意", "已拒绝", "暂缓", "要求验证", "已替代"].map(v => h("option", { key: v }, v))),
        h("button", { type: "button", className: "icon-btn", title: "刷新项目中心", onClick: () => { setNotice(""); void request(); }, disabled: busy, "aria-label": "刷新项目中心" }, h(Icon, { name: "refresh" })))),
    h("div", { className: "tree pc-tree", ref: body, role: "tabpanel" },
      error && h("div", { role: "alert", className: "pc-message pc-warning" }, `${error}。请刷新并核对最新状态。`),
      (busy || notice) && h("div", { role: "status", className: "pc-message" }, busy ? "正在同步…" : notice),
      !data && !error ? hint("正在读取项目数据…") : data && h("fieldset", { disabled: busy || !!error, className: "pc-content" },
        page === "goal" ? h("section", { className: "pc-section" },
          h(SectionTabs, { value: goalView, onChange: setGoalView, label: "目标内容", items: [
            { value: "goals", label: `项目目标${data.goals.length ? ` ${data.goals.length}` : ""}` },
            { value: "pending", label: `待确认目标${proposals.length ? ` ${proposals.length}` : ""}` },
            { value: "reviews", label: "方向审查" }
          ] }),
          goalView === "goals" && h(React.Fragment, null,
            data.goals.length ? data.goals.slice().reverse().map(g => h(GoalRow, { key: g.version, goal: g, current: g.version === goal?.version, onOpen: () => setFocus(g.decisionId) })) : hint("尚无已确认目标。"),
            !proposals.length && h(Proposal, { drafts, goal, revision: data.revision, submit })),
          goalView === "pending" && (proposals.length ? proposals.map(decision) : hint("暂无待确认目标。")),
          goalView === "reviews" && h(React.Fragment, null,
            alerts.length > 0 && h("div", { className: "pc-warning" }, `当前版本有 ${alerts.length} 条审查告警`),
            !reviews.some(r => r.version === goal?.version) && hint("当前版本尚无审查记录。"),
            alerts.length ? alerts.map(review) : reviews.filter(r => r.version === goal?.version).slice(0, 1).map(review),
            !!reviews.length && h("details", { className: "pc-history" }, h("summary", null, `全部审查（${reviews.length}）`), reviews.map(review)))) :
          h("section", { className: "pc-section" },
            h(SectionTabs, { value: decisionView, onChange: setDecisionView, label: "裁决内容", items: [
              { value: "pending", label: `待处理${pending.length ? ` ${pending.length}` : ""}` },
              { value: "history", label: `裁决历史${history.length ? ` ${history.length}` : ""}` }
            ] }),
            decisionView === "pending" && h(React.Fragment, null,
              !pending.some(match) && hint("暂无匹配的待处理裁决。"), pending.filter(match).map(decision)),
            decisionView === "history" && h(React.Fragment, null,
              !history.length && hint("暂无历史裁决。"), history.map(decision))))),
    focused && h(PortalDialog, { label: focused.goal ? "目标详情" : "裁决详情", className: "project-detail-card", onClose: () => setFocus(null) },
      h(DialogHead, { title: focused.goal ? "目标详情" : "裁决详情", subtitle: `${focused.id} · ${focused.scope}`, onClose: () => setFocus(null) }),
      h("div", { className: "modal-body" }, h(Decision, { key: `${focused.id}-${data.revision}`, item: focused, revision: data.revision, submit, source, drafts }))));
}
