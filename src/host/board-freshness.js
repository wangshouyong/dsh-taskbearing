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
 * 触发条件（全部满足才输出）：
 * 1. 有当前会话 id；
 * 2. 板面已初始化（`tree.json` mtime > 0）；
 * 3. 窗口内有活动轮（`turns_with_activity_since_board_update` > 0）。
 *
 * @param {{turns: {activityTurnsSince?: (sessionId: string, sinceMs: number) => number}|null, boardMtimeMs: number, sessionId: string|null}} input
 * @returns {string} 空串 = 不提示（框架丢弃空贡献）
 */
export function boardFreshnessText({ turns, boardMtimeMs, sessionId }) {
  if (!sessionId || !(boardMtimeMs > 0)) return "";
  const activeTurns = turns?.activityTurnsSince?.(sessionId, boardMtimeMs) ?? 0;
  if (activeTurns <= 0) return "";
  const at = new Date(boardMtimeMs);
  const hh = String(at.getHours()).padStart(2, "0");
  const mm = String(at.getMinutes()).padStart(2, "0");
  return `板面自 ${hh}:${mm} 起已有 ${activeTurns} 轮带工具活动但未落板。若本轮确实产生了板面变化（进度/新任务/裁决/详情/补录），结束前用 compass_* 落板；纯问答/纯阅读无需落板。`;
}

/**
 * 组装 runtime context 注册项（host 只负责把它注册到 agent 作用域）。
 * @param {{turns: import("./turn.js").TurnTracker|null, boardMtimeMs: () => number, sessionId: string|null}} input
 * @returns {{name: string, order: number, required: boolean, interpolate: boolean, text: () => string}}
 */
export function boardFreshnessContext(input) {
  return {
    name: BOARD_FRESHNESS_CONTEXT_NAME,
    order: BOARD_FRESHNESS_ORDER,
    required: false,
    interpolate: false,
    text: () =>
      boardFreshnessText({
        turns: input.turns,
        boardMtimeMs: input.boardMtimeMs(),
        sessionId: input.sessionId
      })
  };
}
