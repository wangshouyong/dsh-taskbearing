/**
 * 追溯指针视图逻辑（B-43 / A28）：会话可用性判定 / 降级文案 / 显示格式化。
 * 纯函数，不依赖 DOM 或宿主：entry.js 从 ctx 取快照后传入，CompassTab 只按结果渲染。
 *
 * 契约：v1.19 §8.5 / §11.2（SP-9）。
 */

export const SESSION_STATES = Object.freeze({
  AVAILABLE: "available",
  UNAVAILABLE: "unavailable",
  ARCHIVED: "archived",
  LOADING: "loading",
  UNSUPPORTED: "unsupported",
  FILE: "file"
});

/**
 * 会话 id 形态（v1.30 / B-61）：`session-<…>`（主会话）或裸 UUID（子代理会话，DSH 实测）。
 * 非会话指针（迁移的 file:<path>#Lx-Ly）走 FILE 分支。
 */
export function isValidSessionId(value) {
  const text = typeof value === "string" ? value.trim() : "";
  return /^(?:session-[A-Za-z0-9._-]+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.test(text);
}

/**
 * 判定一条 pointer 的跳转可用性。
 * @param {string} sessionId
 * @param {{
 *   canOpen?: boolean,
 *   sessions?: {ids?: string[], phase?: string} | null,
 *   workspaces?: {state?: string, archivedSessionIds?: string[]} | null
 * }} ctx
 * @returns {string} SESSION_STATES 之一
 */
export function sessionLinkState(sessionId, ctx = {}) {
  if (typeof sessionId !== "string" || !sessionId.trim()) return SESSION_STATES.UNAVAILABLE;
  // 迁移来源是文件段（file:<path>#Lx-Ly），不是会话
  if (/^file:/i.test(sessionId.trim())) return SESSION_STATES.FILE;
  if (!isValidSessionId(sessionId)) return SESSION_STATES.UNAVAILABLE;
  if (!ctx.canOpen) return SESSION_STATES.UNSUPPORTED;
  if (!ctx.sessions || !ctx.workspaces) return SESSION_STATES.UNSUPPORTED;
  if (ctx.workspaces.state === "error") return SESSION_STATES.UNAVAILABLE;
  if (ctx.sessions.phase === "pending" || ctx.workspaces.phase === "pending") return SESSION_STATES.LOADING;
  if (Array.isArray(ctx.workspaces.archivedSessionIds) && ctx.workspaces.archivedSessionIds.includes(sessionId)) {
    return SESSION_STATES.ARCHIVED;
  }
  if (Array.isArray(ctx.sessions.ids) && ctx.sessions.ids.includes(sessionId)) return SESSION_STATES.AVAILABLE;
  return SESSION_STATES.UNAVAILABLE;
}

/**
 * 会话可跳转性终判（v1.30 / B-61）：客户端会话快照只含「已加载」会话，
 * 历史会话会被误判成「会话不可用」（假阴性）。宿主按会话日志核验存在后，
 * 只把 UNAVAILABLE 覆盖成 AVAILABLE；归档/加载中/文件段/宿主不支持等状态保持原样。
 * @param {string} snapshotState sessionLinkState 的结果
 * @param {boolean|undefined} hostExists 宿主核验结果（undefined = 未核验/核验失败）
 * @returns {string} SESSION_STATES 之一
 */
export function resolveSessionLinkState(snapshotState, hostExists) {
  // 只覆盖「快照里没有，但宿主磁盘上明明有日志」这一种假阴性；
  // 归档/加载中/文件段/宿主不支持（canOpen=false）都保持原判，不越权承诺可跳转。
  if (snapshotState !== SESSION_STATES.UNAVAILABLE) {
    return snapshotState ?? SESSION_STATES.UNAVAILABLE;
  }
  if (hostExists === true) return SESSION_STATES.AVAILABLE;
  return SESSION_STATES.UNAVAILABLE;
}

/**
 * 跳转成功后是否关闭详情弹窗（v1.40 / B-67）。
 * 只有「真的定位到轮次」才关：弹窗会挡住聊天，用户看不到高亮；
 * 失败/降级一律留在弹窗里展示原因（不静默、不谎报成已定位）。
 * @param {{ok?: boolean}|null|undefined} result
 */
export function shouldCloseDetailAfterJump(result) {
  return result?.ok === true;
}

/**
 * 降级文案（不可跳转时可见提示，不静默失败）。
 * @param {string} state
 */
export function describeSessionLink(state) {
  switch (state) {
    case SESSION_STATES.AVAILABLE:
      return "";
    case SESSION_STATES.ARCHIVED:
      return "会话已归档";
    case SESSION_STATES.LOADING:
      return "会话加载中…";
    case SESSION_STATES.UNSUPPORTED:
      return "宿主不支持会话跳转";
    case SESSION_STATES.FILE:
      return "文件段（不可跳转）";
    default:
      return "会话不可用";
  }
}

/**
 * 会话 id 缩略（完整 id 放 title）。
 * @param {string} sessionId
 */
export function shortSessionId(sessionId) {
  const value = String(sessionId ?? "");
  if (value.length <= 20) return value;
  return `${value.slice(0, 12)}…${value.slice(-4)}`;
}

/**
 * 追溯链时间显示（ISO → 本地 `YYYY-MM-DD HH:mm:ss`）。
 *
 * v1.58 修正：旧实现直接切 ISO 字符串，遇到 `...Z`（UTC）会显示成 08:51 而本地是 16:51，
 * 与「详情写于 …（本地 mtime）」并排时看起来自相矛盾。现在统一按本地钟换算。
 * 无效输入返回空串，不编造。
 * @param {unknown} at
 */
export function formatPointerAt(at) {
  if (typeof at !== "string") return "";
  const ms = Date.parse(at);
  if (!Number.isFinite(ms)) return "";
  return formatLocalStamp(ms);
}

/**
 * 问答/变更筛选（v1.58 / B-86f）：纯前端过滤，不改数据、不改计数口径。
 * 幂等、无副作用；未知 filter 视同 all。
 */
export const POINTER_FILTERS = Object.freeze({ ALL: "all", STATE: "state", COMMENT: "comment" });

/** @param {any} pointer */
export function pointerKind(pointer) {
  return pointer?.kind === "comment" ? POINTER_FILTERS.COMMENT : POINTER_FILTERS.STATE;
}

/** @param {any} pointer */
export function isCommentPointer(pointer) {
  return pointerKind(pointer) === POINTER_FILTERS.COMMENT;
}

/**
 * @param {any[]} pointers
 * @param {string} filter POINTER_FILTERS 之一
 */
export function filterPointers(pointers, filter) {
  const list = Array.isArray(pointers) ? pointers : [];
  if (filter === POINTER_FILTERS.STATE) return list.filter((p) => !isCommentPointer(p));
  if (filter === POINTER_FILTERS.COMMENT) return list.filter((p) => isCommentPointer(p));
  return list.slice();
}

/**
 * 「待回复」派生（与 core/tree.js 同口径）：末条是 author=user 的 comment。
 * @param {any} node
 */
export function nodeAwaitingReply(node) {
  const pointers = Array.isArray(node?.pointers) ? node.pointers : [];
  const last = pointers[pointers.length - 1];
  return isCommentPointer(last) && last.author === "user";
}

/** 该节点上一页里最后一条 comment 的时间（无则 null）。 */
export function latestCommentAt(pointers) {
  const list = Array.isArray(pointers) ? pointers : [];
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (isCommentPointer(list[i]) && typeof list[i].at === "string") return list[i].at;
  }
  return null;
}

/**
 * 待回复的追问（v1.58 /〔B-86g〕）：最后一条 AI 答复之后、由用户发出的 comment。
 * 没有任何 AI 答复时就取全部用户 comment。返回值保持原顺序（旧 → 新）。
 * @param {any[]} pointers
 * @returns {any[]}
 */
export function openQuestions(pointers) {
  const list = Array.isArray(pointers) ? pointers : [];
  /** @type {any[]} */
  const out = [];
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const item = list[i];
    if (!isCommentPointer(item)) continue;
    if (item.author === "agent") break;
    if (item.author === "user") out.push(item);
  }
  return out.reverse();
}

/**
 * 毫秒时间戳 → 本地 `YYYY-MM-DD HH:mm:ss`（与追溯链 at 的展示口径一致；不做时区换算）。
 * @param {number} ms
 */
function formatLocalStamp(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * 「详情早于讨论」提示（v1.58）：讨论的最后一条比详情文件新 ⇒ 结论可能过期。
 * 纯派生、只提示，不自动改写详情。
 * @param {{detailMtime?: number|string|null, pointers?: any[]}} input
 * @returns {string|null}
 */
export function staleDetailHint(input = {}) {
  const detailRaw = input.detailMtime;
  const detailMs = typeof detailRaw === "number" ? detailRaw : Date.parse(String(detailRaw ?? ""));
  const lastComment = latestCommentAt(input.pointers);
  if (!lastComment || !Number.isFinite(detailMs) || detailMs <= 0) return null;
  const commentMs = Date.parse(lastComment);
  if (!Number.isFinite(commentMs) || commentMs <= detailMs) return null;
  const count = filterPointers(input.pointers, POINTER_FILTERS.COMMENT).length;
  return `详情写于 ${formatLocalStamp(detailMs)}，讨论更新到 ${formatPointerAt(lastComment)}（${count} 条），结论可能已过期`;
}

/**
 * 状态快照 → 人话（`进行中` / `进行中 / 待裁决`）。
 * @param {any} snap
 */
function describeSnap(snap) {
  if (!snap || typeof snap !== "object") return "";
  const exec = typeof snap.exec_state === "string" ? snap.exec_state : "";
  const verdict = typeof snap.verdict_state === "string" ? snap.verdict_state : "";
  if (!exec) return "";
  return verdict ? `${exec} / ${verdict}` : exec;
}

/**
 * 一次变更的「怎么变的」（v1.58 /〔B-86〕）：from → to。
 * 没有 from/to 的是历史记录，如实说「未记前后态」，不猜。
 * @param {any} pointer
 */
export function describeTransition(pointer) {
  if (!pointer || isCommentPointer(pointer)) return "";
  const from = pointer.from;
  const to = pointer.to;
  if (!to) return "（未记前后态）";
  if (from === null) return `创建 · ${describeSnap(to)}`;
  if (!from) return `→ ${describeSnap(to)}`;
  const sameExec = from.exec_state === to.exec_state;
  const sameVerdict = (from.verdict_state ?? null) === (to.verdict_state ?? null);
  if (sameExec && sameVerdict) return `${describeSnap(to)}（状态未变）`;
  const parts = [];
  if (!sameExec) parts.push(`${from.exec_state} → ${to.exec_state}`);
  if (!sameVerdict) parts.push(`裁决 ${from.verdict_state ?? "无"} → ${to.verdict_state ?? "无"}`);
  return parts.join(" · ");
}

/**
 * 按「变更」折叠分组（v1.58 /〔B-86〕）：每条 state 事件开一组，
 * 其后的问答（直到下一条 state）挂在该组下；没有前置变更的问答归入 leading 组。
 * 纯展示结构，不落字段、不改锚点——每行仍带自己的 session/turn。
 * @param {any[]} pointers
 * @returns {Array<{key: string, state: any|null, comments: any[], pending: boolean}>}
 */
export function changeGroups(pointers) {
  const list = Array.isArray(pointers) ? pointers : [];
  /** @type {Array<{key: string, state: any|null, comments: any[], pending: boolean}>} */
  const groups = [];
  for (const pointer of list) {
    if (isCommentPointer(pointer)) {
      if (groups.length === 0) groups.push({ key: "leading", state: null, comments: [], pending: false });
      groups[groups.length - 1].comments.push(pointer);
    } else {
      groups.push({ key: `state:${pointer?.at ?? ""}:${groups.length}`, state: pointer, comments: [], pending: false });
    }
  }
  for (const group of groups) group.pending = openQuestions(group.comments).length > 0;
  return groups;
}

/**
 * 追溯链展示行（只做格式化，不判断语义）。
 * @param {any} pointer
 * @param {number} index
 */
export function pointerRow(pointer, index) {
  const session = typeof pointer?.session === "string" ? pointer.session : "";
  const kind = pointerKind(pointer);
  return {
    key: `${session}#${pointer?.at ?? ""}#${index}`,
    at: formatPointerAt(pointer?.at),
    turn: Number.isInteger(pointer?.turn) && pointer.turn >= 0 ? pointer.turn : null,
    note: typeof pointer?.note === "string" ? pointer.note : "",
    session,
    shortSession: shortSessionId(session),
    kind,
    isComment: kind === POINTER_FILTERS.COMMENT,
    author: kind === POINTER_FILTERS.COMMENT ? pointer?.author ?? "" : "",
    authorLabel: kind === POINTER_FILTERS.COMMENT ? (pointer?.author === "user" ? "你" : "AI") : "",
    replyTo: kind === POINTER_FILTERS.COMMENT && typeof pointer?.reply_to === "string" ? pointer.reply_to : ""
  };
}
