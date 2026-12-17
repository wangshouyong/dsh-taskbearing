/**
 * 步骤级板面新鲜度上下文（v1.38 / B-64）。
 *
 * 把「板面是否落后」从只给人看的 UI 信号，变成模型**每步可见**的 runtime context：
 * host 在 `agent/created` 时经 `agent.ctx.systemPrompt.context()` 注册，
 * 框架每次组装时同步调用 `text()`；陈旧时输出一句机械提醒，新鲜时输出空串
 * （`renderContextSections` 丢弃空贡献，不产生 snapshot、不占 token）。
 *
 * 本模块只读 `TurnTracker` 与板面 mtime 缓存：不做 IO（读 mtime 由 host 异步刷新）、
 * 不做语义判断、不改变任何数据。
 */

import fsp from "node:fs/promises";
import path from "node:path";

/** runtime context 名称（同一作用域内唯一）。 */
export const BOARD_FRESHNESS_CONTEXT_NAME = "compass:board-freshness";

/** 排序：紧跟 SUBAGENT_DELEGATION(120) 之后、HARNESS_SOURCE(200) 之前。 */
export const BOARD_FRESHNESS_ORDER = 130;

/**
 * 工作区缓存键（与 Store 的规范化口径一致：绝对路径）。
 * @param {string} cwd
 * @returns {string}
 */
export function workspaceKey(cwd) {
  return path.resolve(cwd);
}

/**
 * 读板面 mtime；板面未初始化（`tree.json` 不存在）返回 0。
 * @param {{treePath: string}} store
 * @returns {Promise<number>}
 */
export async function readBoardMtime(store) {
  try {
    const stat = await fsp.stat(store.treePath);
    return stat.mtimeMs;
  } catch {
    return 0;
  }
}

/**
 * 当前该不该提示、提示什么（纯函数，同步；provider 必须同步）。
 *
 * 触发条件（各自独立，全部来自缓存、不做 IO）：
 * 1. 板面陈旧：有当前会话 id + 板面已初始化（mtime > 0）+ 窗口内有活动轮；
 * 2. 有待回复追问（v1.58 /〔B-86e〕）：`pendingComments` 非空（末条为 user comment 的节点）。
 *
 * @param {{turns: {activityTurnsSince?: (sessionId: string, sinceMs: number) => number}|null, boardMtimeMs: number, sessionId: string|null, pendingComments?: string[]}} input
 * @returns {string} 空串 = 不提示（框架丢弃空贡献）
 */
export function boardFreshnessText({ turns, boardMtimeMs, sessionId, pendingComments = [], anchorMs }) {
  /** @type {string[]} */
  const lines = [];
  // v1.58 /〔B-86〕：锚点优先取「最后一次变更（state 事件）」的时间——问答只刷新文件，不算推进度。
  const since = Number.isFinite(anchorMs) && anchorMs > 0 ? anchorMs : boardMtimeMs;
  if (sessionId && since > 0) {
    const activeTurns = turns?.activityTurnsSince?.(sessionId, since) ?? 0;
    if (activeTurns > 0) {
      const at = new Date(since);
      const hh = String(at.getHours()).padStart(2, "0");
      const mm = String(at.getMinutes()).padStart(2, "0");
      lines.push(
        `板面自 ${hh}:${mm} 起已有 ${activeTurns} 轮带工具活动但未落板。若本轮有进度、新任务、裁决、详情或补录，结束前用 compass_* 落板。已有需求或任务的追问及结论性答复用 compass_comment 记录。`
      );
    }
  }
  const pending = (Array.isArray(pendingComments) ? pendingComments : []).filter(
    (id) => typeof id === "string" && id.trim()
  );
  if (pending.length > 0) {
    const head = pending.slice(0, 3).join("、");
    const more = pending.length > 3 ? ` 等 ${pending.length} 条` : "";
    lines.push(
      `有 ${pending.length} 条任务追问未答复（${head}${more}）。与当前工作相关时用 compass_status 查看，再用 compass_comment 答复；无关则忽略。`
    );
  }
  return lines.join("\n");
}

/**
 * 组装 runtime context 注册项（host 只负责把它注册到 agent 作用域）。
 * @param {{turns: import("./turn.js").TurnTracker|null, boardMtimeMs: () => number, sessionId: string|null, pendingComments?: () => string[]}} input
 * @returns {{name: string, order: number, required: boolean, interpolate: boolean, text: () => string}}
 */
export function boardFreshnessContext(input) {
  return {
    name: BOARD_FRESHNESS_CONTEXT_NAME,
    order: BOARD_FRESHNESS_ORDER,
    required: false,
    interpolate: false,
    text: () =>
      [boardFreshnessText({
        turns: input.turns,
        boardMtimeMs: input.boardMtimeMs(),
        sessionId: input.sessionId,
        pendingComments: input.pendingComments ? input.pendingComments() : [],
        anchorMs: input.anchorMs ? input.anchorMs() : undefined
      }), input.project?.()].filter(Boolean).join("\n")
  };
}
