// 项目中心的视图投影。只读取执行 AI 留下的审查，不推断方向。
export function actionable(item) {
  return !item.supersededBy && ["待裁决", "暂缓", "要求验证"].includes(item.result);
}

export function projectSummary(state) {
  const goal = state.goals.at(-1);
  const latest = new Map();
  for (const review of state.reviews) {
    if (goal && review.version === goal.version) latest.set(review.taskId, review);
  }
  const alerts = [...latest.values()].filter(r => r.status !== "方向正常");
  return { goal, alerts, pending: state.decisions.filter(actionable) };
}

export function relatedDecisions(state, id, tree) {
  const scopes = new Set([id,'项目']);
  function visit(node) {
    if (!node) return false;
    if (node.id !== id && !(node.children ?? []).some(visit)) return false;
    scopes.add(node.id);
    return true;
  }
  visit(tree?.root);
  const linked = new Set(state.reviews.filter(r => r.taskId === id).map(r => r.decisionId));
  return state.decisions.filter(d => d.scope === id || (scopes.has(d.scope) && !d.supersededBy && !d.goal) || linked.has(d.id) || d.refs?.some(ref => ref.taskId === id));
}

export function goalProposal(revision, fields) {
  const goal = Object.fromEntries(["title", "criteria", "constraints", "reason"].map(k => [k, fields[k].trim()]));
  return { action: "propose", revision, key: "project-goal", scope: "项目", title: goal.title, options: [], goal };
}

export function resolution(revision, item, {result, choice, condition, note}) {
  if (!actionable(item) || !["已同意", "附条件同意", "已拒绝", "暂缓", "要求验证"].includes(result)) return null;
  const payload = { action: "resolve", revision, id: item.id, result };
  if (result === "附条件同意") {
    if (item.goal || !condition?.trim()) return null;
    payload.condition = condition.trim();
  }
  if (item.options.length && (result === "已同意" || result === "附条件同意")) {
    if (!item.options.includes(choice)) return null;
    payload.choice = choice;
  }
  if (note?.trim()) payload.note = note.trim();
  return payload;
}

export function projectHandoff(state, id, tree) {
  const { goal } = projectSummary(state);
  const review = state.reviews.filter(r => r.taskId === id && r.version === goal?.version).at(-1);
  const lines = ["", "【项目中心】", goal ? `目标 v${goal.version} · ${goal.decisionId} · ${goal.title}\n达成标准 ${goal.criteria}\n约束 ${goal.constraints || '未填写'}` : "尚无已确认目标",
    review ? [review.status, review.current, review.next, review.chain, review.reason, review.plan, review.decisionId].filter(Boolean).join(" · ") : "当前目标下此节点尚无方向审查"];
  for (const d of relatedDecisions(state, id, tree)) {
    lines.push([d.id, d.title, d.result, d.scope, d.choice, d.condition && `条件 ${d.condition}`, d.note, d.supersededBy && `已由 ${d.supersededBy} 替代`].filter(Boolean).join(" · "));
  }
  return lines.join("\n");
}
