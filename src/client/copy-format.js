/**
 * 复制交接格式（契约 §8.6 模板）。
 * 纯函数：给定节点、父链标题、所属需求明面、AI 详情、用户备注 → 交接文本。
 *
 * v1.58 /〔B-86g〕：额外接收「未答复问题」列表（末条为 user comment 的节点 pointers）。
 * 只列待回复的原文；已答复的讨论不进稿（稿可以挑，数据不截断）。
 */

/**
 * @param {any} node 任务/需求节点
 * @param {string[]} pathTitles 父链标题（含自身，按从根到当前）
 * @param {{id?: string, surface?: string}|null} [requirement] 所属需求（id + 明面）
 * @param {string} detail AI 栏详情
 * @param {string} note 用户备注
 * @param {Array<{at?: string, note?: string}>} [openQuestions] 待回复的 comment
 * @returns {string}
 */
export function formatHandoff(node, pathTitles, requirement, detail, note, openQuestions = []) {
  const path = pathTitles.join(" › ");
  const verdict = node.verdict_state ?? "无";
  // v1.58：这一行只放「变更」事件（state）；问答进「未答复问题」一节，不挤进追溯链摘要
  const pointers = (node.pointers ?? [])
    .filter((p) => (p?.kind ?? "state") !== "comment")
    .map((p) => `${p.session} · ${p.at}${p.note ? ` ${p.note}` : ""}`)
    .join("；");
  const reqLine = requirement?.id
    ? `- 所属需求：${requirement.id} 明面——${requirement.surface ?? "（无明面）"}`
    : null;

  const sections = [
    `# 任务交接：${node.id} ${node.title}`,
    `- 任务路径：${path}`,
    `- 执行状态：${node.exec_state}`,
    `- 裁决状态：${verdict}`,
    `- 追溯链：${pointers || "无"}`,
    reqLine,
    "",
    "## 详情（AI 写）",
    detail?.trim() ? detail : "（暂无详情）"
  ];

  if (note?.trim()) {
    sections.push("", "## 用户备注", note);
  }
  // v1.58：未答复问题（只列待回复的原文；已答复的留在板上，不进稿）
  const pending = (Array.isArray(openQuestions) ? openQuestions : []).filter(
    (item) => typeof item?.note === "string" && item.note.trim()
  );
  if (pending.length > 0) {
    sections.push("", "## 未答复问题");
    for (const item of pending) {
      const at = typeof item.at === "string" && item.at.length >= 16 ? `${item.at.slice(0, 10)} ${item.at.slice(11, 16)}` : "";
      sections.push(`- ${at ? `[${at}] ` : ""}${item.note.trim()}（等待回答）`);
    }
  }
  return sections.join("\n");
}

/**
 * 由节点 id 推需求 id（R-001 / R-001-T-1 / R-001-T-1-T-1 → R-001）。
 * @param {string} id
 */
export function requirementIdOf(id) {
  const match = /^(R-\d{3,4})/.exec(id ?? "");
  return match ? match[1] : null;
}
