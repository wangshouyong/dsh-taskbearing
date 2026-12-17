/**
 * 追溯轮次定位 + 高亮（B-50 / A33，v1.21；v1.32 修真实滚动）。
 * 平台事实（2026-11-12 CDP 实测，DSH 0.2.0-rc.2）：
 * - 聊天虚拟列表只渲染最近若干轮；顶部「加载更早 / Load earlier」按钮每点一次加载一段；
 * - 轮次尾巴节点带 `[data-turn-tail="<turn>"]`；右侧「轮次导航」轨道的按钮 aria-label 为
 *   「跳转到第 N 轮 / 加载并跳转到第 N 轮」（英文 Jump to turn N / Load and jump to turn N），
 *   点击走宿主自己的 ChatNavigation（会先加载历史再落位）。
 * - **scrollIntoView 在聊天滚动容器里是空操作**（外层 `overflow: visible clip` + 宿主的滚动保持/
 *   锚定逻辑会吞掉它）：曾经「提示已跳转、高亮，但画面没动」就是这个原因。改为直接计算目标在
 *   滚动容器内的偏移并设置 `scrollTop`，再校验目标真的进入视口；不成功就如实返回失败。
 * 纯前端导航：不写数据、不改 pointer；失败必须显式返回原因（不静默）。
 */

export const TURN_ATTR = "data-turn-tail";
export const FLASH_ATTR = "data-dsh-compass-flash";
export const FLASH_STYLE_ID = "dsh-compass-flash-style";
/** 聊天滚动容器的公开稳定属性（DSH ui-conversation 渲染）。 */
export const CHAT_SCROLL_SELECTOR = "[data-conversation-scroll]";

const LOAD_EARLIER_LABELS = ["加载更早", "Load earlier", "加载更早的消息", "Load earlier turns"];
const VISIBLE_TOLERANCE_PX = 6;
const SCROLL_SETTLE_MS = 260;
/** 宿主分页/锚定会在我们滚动后再把位置顶回去：滚动后要做「稳定复检」，被顶回去就重滚。 */
const ANCHOR_RETRIES = 3;
const ANCHOR_STABLE_MS = 180;
const ANCHOR_TOLERANCE_PX = 4;
/** 延迟渲染/分页时最多循环多少轮（防止 now 注入异常时死循环）。 */
const MAX_LOCATE_ATTEMPTS = 40;
const SESSION_READY_POLL_MS = 100;

export function turnSelector(turn) {
  return `[${TURN_ATTR}="${Number(turn)}"]`;
}

export function isLoadEarlierLabel(text) {
  const value = String(text ?? "").trim();
  return LOAD_EARLIER_LABELS.some((label) => value === label || value.startsWith(label));
}

export function findLoadEarlier(doc) {
  const buttons = doc?.querySelectorAll?.("button") ?? [];
  for (const button of buttons) {
    if (isLoadEarlierLabel(button.textContent)) return button;
  }
  return null;
}

/** 轮次导航轨道按钮文案（中/英）：用于走宿主自己的跳转实现。 */
export function isTurnRailLabel(text, turn) {
  const value = String(text ?? "").trim();
  if (!value) return false;
  const n = String(Number(turn));
  return (
    value === `跳转到第 ${n} 轮` ||
    value === `加载并跳转到第 ${n} 轮` ||
    new RegExp(`^(?:Load and )?jump to turn\\s*${n}$`, "i").test(value)
  );
}

/** 在 DOM 中找目标轮次的导航按钮（可能因虚拟化不在 DOM；找不到返回 null）。 */
export function findTurnRailButton(doc, turn) {
  const buttons = doc?.querySelectorAll?.("button") ?? [];
  for (const button of buttons) {
    const label = button.getAttribute?.("aria-label") ?? "";
    if (isTurnRailLabel(label, turn)) return button;
  }
  return null;
}

/** @param {any} node */
function isScrollable(node) {
  if (!node) return false;
  const view = node.ownerDocument?.defaultView ?? null;
  const style = typeof view?.getComputedStyle === "function" ? view.getComputedStyle(node) : null;
  const overflowY = style ? String(style.overflowY ?? "") : "auto";
  const scrollableStyle = /(auto|scroll|overlay)/.test(overflowY);
  return scrollableStyle && Number(node.scrollHeight) > Number(node.clientHeight);
}

/**
 * 找聊天滚动容器：优先宿主稳定属性 `[data-conversation-scroll]`，退化到轮次节点的可滚动祖先。
 * @param {any} doc
 */
export function findChatScroller(doc) {
  const direct = doc?.querySelector?.(CHAT_SCROLL_SELECTOR) ?? null;
  if (direct && isScrollable(direct)) return direct;
  const anchors = doc?.querySelectorAll?.(`[${TURN_ATTR}]`) ?? [];
  if (anchors.length === 0) return null;
  let node = anchors[0].parentElement ?? null;
  while (node) {
    if (isScrollable(node)) return node;
    node = node.parentElement ?? null;
  }
  return null;
}

/** 目标是否已进入滚动容器的可视区域（带容差）。 */
export function isVisibleInScroller(el, scroller, tolerance = VISIBLE_TOLERANCE_PX) {
  if (!el || !scroller) return false;
  const rect = el.getBoundingClientRect?.();
  const base = scroller.getBoundingClientRect?.();
  if (!rect || !base) return false;
  return rect.bottom >= base.top - tolerance && rect.top <= base.bottom + tolerance;
}

/**
 * 把目标滚进滚动容器（居中）。不依赖 scrollIntoView：直接算偏移并设 scrollTop。
 * @param {any} doc
 * @param {any} el
 * @param {{scroller?: any}} [options]
 * @returns {{ok: boolean, scroller: any, before: number, after: number, target: number}}
 */
export function scrollIntoScroller(doc, el, options = {}) {
  const scroller = options.scroller ?? findChatScroller(doc);
  const before = Number(scroller?.scrollTop ?? 0);
  if (!el || !scroller) {
    el?.scrollIntoView?.({ block: "center" });
    return { ok: false, scroller: scroller ?? null, before, after: before, target: before };
  }
  const rect = el.getBoundingClientRect?.();
  const base = scroller.getBoundingClientRect?.();
  if (!rect || !base) return { ok: false, scroller, before, after: before, target: before };
  const offset = rect.top - base.top + before;
  const max = Math.max(0, Number(scroller.scrollHeight) - Number(scroller.clientHeight));
  const target = Math.max(0, Math.min(max, offset - Math.max(0, (Number(scroller.clientHeight) - rect.height) / 2)));
  try {
    scroller.scrollTo?.({ top: target, behavior: "instant" });
  } catch {
    // 老浏览器不认 options 对象时退化为直接赋值
  }
  if (Math.abs(Number(scroller.scrollTop) - target) > 2) {
    try {
      scroller.scrollTop = target;
    } catch {
      // 忽略；下面统一读实际值
    }
  }
  return { ok: true, scroller, before, after: Number(scroller.scrollTop), target };
}

export function ensureFlashStyle(doc) {
  if (!doc || typeof doc.createElement !== "function") return;
  if (typeof doc.getElementById === "function" && doc.getElementById(FLASH_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = FLASH_STYLE_ID;
  style.textContent =
    "@keyframes dsh-compass-flash-pulse{0%,100%{box-shadow:0 0 0 0 rgba(59,130,246,0);background-color:rgba(59,130,246,0)}" +
    "25%,75%{box-shadow:0 0 0 3px rgba(59,130,246,.85);background-color:rgba(59,130,246,.12)}}" +
    `[${FLASH_ATTR}]{animation:dsh-compass-flash-pulse 1s ease-in-out 2;border-radius:8px}`;
  (doc.head ?? doc.documentElement)?.appendChild?.(style);
}

export function highlight(el, doc = el?.ownerDocument, ms = 3000) {
  if (!el || typeof el.setAttribute !== "function") return false;
  ensureFlashStyle(doc);
  el.setAttribute(FLASH_ATTR, "1");
  const view = doc?.defaultView ?? null;
  const timer = (typeof view?.setTimeout === "function" ? view.setTimeout : setTimeout)(() => {
    el.removeAttribute?.(FLASH_ATTR);
  }, ms);
  if (timer && typeof timer.unref === "function") timer.unref();
  return true;
}

/**
 * 打断宿主的「自动跟随底部」模式（B-71 / v1.44）。
 * 实测：聊天在 following-tail 状态时，任何程序化 scrollTop 都会被宿主在下一拍拉回底部
 * （所以「稍微手动上滚一下再点」就好——用户操作会把 follow 打断）。这里用一次合成的
 * wheel 意图事件（宿主在 scroller 上以 capture 监听 wheel/touchstart/pointerdown/keydown）
 * 主动打断 follow，再滚我们的目标。
 * @param {any} scroller @param {any} doc
 * @returns {boolean} 是否成功派发
 */
export function breakFollowMode(scroller, doc = scroller?.ownerDocument) {
  if (!scroller || typeof scroller.dispatchEvent !== "function") return false;
  const view = doc?.defaultView ?? null;
  const Wheel = view?.WheelEvent ?? (typeof WheelEvent === "function" ? WheelEvent : null);
  try {
    const event = Wheel
      ? new Wheel({ type: "wheel", deltaY: -1, bubbles: true, cancelable: false })
      : new Event("wheel", { bubbles: true });
    scroller.dispatchEvent(event);
    return true;
  } catch {
    return false;
  }
}

/**
 * 滚到目标并做「稳定复检」（B-68 / v1.41）：宿主加载更早 / 锚定保持会在我们设置 scrollTop 之后
 * 再把位置顶回去（表现为「点了没动」，隔一会儿再点又好了）。所以每次滚动后：
 * 1) 等 SCROLL_SETTLE_MS 看目标是否进视口；2) 再等 ANCHOR_STABLE_MS 看 scrollTop 是否被改回；
 * 被改回就重滚（最多 ANCHOR_RETRIES 次），不把「被顶回去」当成功。
 * @param {any} doc @param {any} target @param {any} scroller @param {(ms:number)=>Promise<void>} sleep
 * @returns {Promise<{ok: boolean, moved: boolean}>} moved=false 表示目标本来就在视野内、没产生位移
 */
async function scrollAndCheck(doc, target, scroller, sleep) {
  let moved = false;
  for (let attempt = 0; attempt < ANCHOR_RETRIES; attempt += 1) {
    const active = scroller ?? findChatScroller(doc);
    const before = Number(active?.scrollTop ?? 0);
    // 先打断宿主 follow-tail，否则设了 scrollTop 也会被拉回底部
    if (attempt === 0) breakFollowMode(active, doc);
    scrollIntoScroller(doc, target, { scroller: active });
    await sleep(SCROLL_SETTLE_MS);
    const now = scroller ?? findChatScroller(doc);
    if (Math.abs(Number(now?.scrollTop ?? 0) - before) >= 1) moved = true;
    if (!now || isVisibleInScroller(target, now)) {
      const topBefore = Number(now?.scrollTop ?? 0);
      await sleep(ANCHOR_STABLE_MS);
      const topAfter = Number(now?.scrollTop ?? 0);
      if (Math.abs(topAfter - topBefore) <= ANCHOR_TOLERANCE_PX) return { ok: true, moved };
      // 被宿主锚定/分页重排顶回去了：再滚一次（而不是当作已定位）
      continue;
    }
  }
  return { ok: false, moved };
}

/**
 * 是否是「给读屏器用的隐形镜像」等不可见容器（B-74 / v1.47）。
 * 真机诊断抓到：选中的滚动容器是 `*_visuallyHidden`（sr-only，1x1），对它设 scrollTop 读回值不变，
 * 目标永远「不可见」——所以候选容器与目标节点都必须排除这类隐形节点。
 * @param {any} el @param {any} [doc]
 */
export function isVisuallyHidden(el, doc = el?.ownerDocument) {
  if (!el) return true;
  const className = typeof el.className === "string" ? el.className : "";
  if (/(visually[-_]?hidden|sr-only|a11y-hidden)/i.test(className)) return true;
  const view = doc?.defaultView ?? null;
  const style = typeof view?.getComputedStyle === "function" ? view.getComputedStyle(el) : null;
  if (style) {
    if (style.visibility === "hidden" || style.display === "none") return true;
    if (Number(style.opacity) === 0) return true;
    if (String(style.clipPath ?? "").includes("inset(50%)")) return true;
  }
  const rect = el.getBoundingClientRect?.();
  if (rect && (Number(rect.width) <= 1 || Number(rect.height) <= 1)) return true;
  const rects = el.getClientRects?.();
  if (rects && rects.length === 0) return true;
  // 只对真实 DOM 生效（测试替身可能没有 clientHeight/clientWidth）
  if (typeof el.clientHeight === "number" && el.clientHeight > 0 && el.clientHeight < 8) return true;
  if (typeof el.clientHeight === "number" && el.clientHeight === 0) return true;
  if (typeof el.clientWidth === "number" && el.clientWidth > 0 && el.clientWidth < 8) return true;
  return false;
}

/**
 * 只取「当前会话」的那棵会话根（B-77）。
 * 宿主 DOM 里每个会话面板都有自己的 `[data-conversation-session="<id>"]` 与其内的
 * `[data-conversation-scroll]`；多标签/多面板同时挂载时，`document.querySelector` 拿到的是
 * 第一个（可能是非活动、高度为 0 的面板），滚动它自然一步不动。按会话 id 定位才是确定的。
 * @param {any} doc @param {string|null|undefined} sessionId
 */
export function conversationScope(doc, sessionId) {
  if (!doc || typeof sessionId !== "string" || !sessionId) return null;
  const safe = sessionId.replace(/["\\]/g, "\\$&");
  try {
    return doc.querySelector?.(`[data-conversation-session="${safe}"]`) ?? null;
  } catch {
    return null;
  }
}

/**
 * 找「真的能滚」的聊天容器（B-69 / v1.42）。
 * 宿主 DOM 有两层：外层 `[data-conversation-scroll]` 标记 + 内层滚动层（实测内层在标记下会退化成
 * `overflow: clip visible`，滚动其实在外层或页面级容器上）。只看 computed overflow 会挑错对象：
 * 对不可滚的容器设 scrollTop 是空操作，目标轮次永远「不可见」→ 误报「锚定拦截了滚动」。
 * 这里按候选顺序做「设置 scrollTop 能否读回」的活性探测（+1px 后立刻还原），挑真正响应的那个；
 * **隐形镜像（sr-only/1x1）一律跳过**（B-74）。
 * @param {any} doc @param {any} target
 */
export function findLiveChatScroller(doc, target = null, root = null, onlyInRoot = false) {
  const scoped = root?.querySelector?.(CHAT_SCROLL_SELECTOR) ?? null;
  const direct = onlyInRoot ? scoped : doc?.querySelector?.(CHAT_SCROLL_SELECTOR) ?? null;
  const candidates = [scoped, direct];
  let node = target?.parentElement ?? null;
  while (node) {
    candidates.push(node);
    if (onlyInRoot && node === root) break;
    node = node.parentElement ?? null;
  }
  if (!onlyInRoot) candidates.push(doc?.scrollingElement ?? doc?.documentElement ?? null);
  const seen = new Set();
  for (const el of candidates) {
    if (!el || seen.has(el)) continue;
    seen.add(el);
    if (isVisuallyHidden(el, doc)) continue;
    // 页面级滚动容器（html/body）的 overflow 可能是 visible，但 scrollHeight 会大于 clientHeight
    if (Number(el.scrollHeight) <= Number(el.clientHeight)) continue;
    if (typeof el.clientHeight === "number" && el.clientHeight < 40) continue;
    if (isLiveScroller(el)) return el;
  }
  // 常规容器已经能滚时，无需遍历整棵消息 DOM 并读取每个节点的布局。
  for (const el of direct?.querySelectorAll?.("*") ?? []) {
    if (seen.has(el) || Number(el.clientHeight) < 40 || Number(el.scrollHeight) <= Number(el.clientHeight)) continue;
    if (!isVisuallyHidden(el, doc) && isLiveScroller(el)) return el;
  }
  return null;
}

/**
 * 唤醒宿主轮次导航（B-76）：导轨只在聊天被指针进入后才挂载，程序化跳转前先派发一次 pointermove。
 * @param {any} scroller @param {any} [doc]
 */
export function wakeTurnRail(scroller, doc = scroller?.ownerDocument) {
  if (!scroller || typeof scroller.dispatchEvent !== "function") return false;
  const view = doc?.defaultView ?? null;
  const Pointer = view?.PointerEvent ?? (typeof PointerEvent === "function" ? PointerEvent : null);
  try {
    const event = Pointer
      ? new Pointer({ type: "pointermove", bubbles: true })
      : new Event("pointermove", { bubbles: true });
    scroller.dispatchEvent(event);
    return true;
  } catch {
    return false;
  }
}

/**
 * 优先用宿主自己的「轮次行」定位（B-78 / v1.51）。
 * 宿主 ChatViewport.scrollToTurn 用的是 `[data-chat-turn]` 行对齐（anchor → align(row, 24)）；
 * `[data-turn-tail]` 只是轮次尾巴（可能被宿主挂在别的容器里、或在视口外），拿它算偏移可能
 * 直接钳到 max 导致「写了 scrollTop 但纹丝不动」。所以先找可见的 `[data-chat-turn="<N>"]`。
 * @param {any} scope @param {number} turn
 * @returns {any|null}
 */
export function findTurnRow(scope, turn) {
  const selector = `[data-chat-turn="${Number(turn)}"]`;
  const rows = Array.from(scope?.querySelectorAll?.(selector) ?? []);
  for (const row of rows) {
    if (isVisuallyHidden(row) || !isRenderable(row)) continue;
    return row;
  }
  return null;
}

/**
 * 行在虚拟滚动内容里的绝对纵坐标（B-79 / v1.52）。
 * 宿主列表是虚拟化的（`directDomUpdatesMode: 'transform'`），行用 `position:absolute` + `transform: translateY`
 * 定位。此时 `getBoundingClientRect()` 与 scrollTop 的坐标空间容易对不上（历史加载/锚定期间尤其明显），
 * 用它算偏移会得到「超出 max」的值而被钳死。直接沿祖先累加 translateY 更可靠。
 * @param {any} row @param {any} scroller
 * @param {number} extra 额外偏移（如 24px 顶部留白）
 * @returns {number|null} 绝对 Y（相对滚动内容顶部）；拿不到返回 null
 */
export function rowAbsoluteTop(row, scroller, extra = 0) {
  if (!row || !scroller) return null;
  let y = 0;
  let node = row;
  while (node && node !== scroller) {
    const transform = String(node.style?.transform ?? "");
    const match = /translate(?:3d)?\(\s*([^)]+)\)/.exec(transform);
    if (match) {
      const parts = match[1].split(",").map((part) => Number.parseFloat(part));
      const offset = parts.length >= 3 ? parts[1] : parts[0];
      if (Number.isFinite(offset)) y += offset;
    }
    node = node.parentElement ?? null;
  }
  if (node === scroller) return Math.max(0, y - extra);
  // 没有 transform 链：退回 rect 相对位置
  const rect = row.getBoundingClientRect?.();
  const base = scroller.getBoundingClientRect?.();
  if (!rect || !base) return null;
  return Math.max(0, Number(scroller.scrollTop ?? 0) + Number(rect.top) - Number(base.top) - extra);
}

/**
 * 强制宿主动一下布局，触发它的 ResizeObserver 重新 measure（B-80 / v1.52）。
 * 社区同类问题（TanStack Virtual #1330 / #1267、DSH Discussion #6213、dsh-lan-guard）的共同结论：
 * 虚拟列表在「内容尺寸还没 commit 到 sizer」时，浏览器会把 scrollTop 写入钳到**旧的 max**，
 * 于是目标轮次永远到不了。宿主用 ResizeObserver 观察 scroller/column，所以这里给滚动体
 * 加 1px padding 再还原，逼它重新量一次（幂等、可回退、不动宿主逻辑）。
 * @param {any} scroller @param {any} [doc]
 * @returns {boolean} 是否成功触发
 */
export function forceRemeasure(scroller, doc = scroller?.ownerDocument) {
  if (!scroller?.style) return false;
  try {
    const prev = scroller.style.paddingBottom;
    scroller.style.paddingBottom = prev === "1px" ? "2px" : "1px";
    const view = doc?.defaultView ?? null;
    const raf = view?.requestAnimationFrame ?? (typeof requestAnimationFrame === "function" ? requestAnimationFrame : null);
    const restore = () => {
      try {
        scroller.style.paddingBottom = prev;
      } catch {
        // 忽略：还原失败不影响下一次跳转
      }
    };
    if (raf) raf(() => raf(restore));
    else setTimeout(restore, 32);
    return true;
  } catch {
    return false;
  }
}

/**
 * 读宿主的「加载状态」（B-85 / v1.57）。全是只读 DOM 信号，不需要宿主 API：
 * - `[data-conversation-content]` 的 `data-content-phase`：hero / settling / active（settling 表示内容还在落位）；
 * - 「加载更早」按钮文案：加载更早（可加载）/ 正在加载 / 正在处理（加载中）/ 重新加载（失败）/ 已到会话开头（到顶）；
 * - 轮次导航里的 mark：`跳转到第 N 轮` 表示宿主已知该轮（`turnOutline` 已到达），`加载并跳转到第 N 轮` 表示还没加载。
 * @param {any} doc @param {any} root @param {number} turn
 */
export function readHostLoading(doc, root = null, turn = null) {
  const scope = root ?? doc;
  const content = scope?.querySelector?.("[data-conversation-content]") ?? doc?.querySelector?.("[data-conversation-content]") ?? null;
  const phase = root?.getAttribute?.("data-content-phase") ?? content?.getAttribute?.("data-content-phase") ?? "unknown";
  let older = "none";
  const buttons = Array.from(scope?.querySelectorAll?.("button") ?? doc?.querySelectorAll?.("button") ?? []);
  for (const button of buttons) {
    const text = String(button.textContent ?? "").trim();
    if (!text) continue;
    if (text === "正在加载" || text.startsWith("正在加载") || text === "正在处理" || text.startsWith("正在处理")) older = "loading";
    else if (text === "加载更早" || text.startsWith("加载更早")) older = older === "loading" ? older : "ready";
    else if (text === "重新加载") older = "error";
    else if (text === "已到会话开头" || text.startsWith("已到会话开头")) older = older === "loading" ? older : "at-start";
  }
  let rail = "absent";
  if (turn !== null) {
    for (const button of buttons) {
      const label = button.getAttribute?.("aria-label") ?? "";
      if (label === `跳转到第 ${turn} 轮` || label === `Jump to turn ${turn}`) {
        rail = "has-turn";
        break;
      }
      if (label === `加载并跳转到第 ${turn} 轮` || label === `Load and jump to turn ${turn}`) {
        rail = rail === "has-turn" ? rail : "needs-load";
      }
    }
  }
  const loading = phase !== "active" && phase !== "unknown" ? true : older === "loading" || rail === "needs-load";
  return { phase, older, rail, loading };
}

/** 诊断用的容器名（class 第一段 / tagName），失败文案里带上给真机定位。 */
function scrollerName(el) {
  if (!el) return "无";
  const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/)[0] : "";
  return cls || el.tagName || el.id || "未知";
}


/** 聊天是否处于宿主「跟随底部」状态（宿主在根节点打 data-chat-following-tail）。 */
export function isFollowingTail(doc) {
  return Boolean(doc?.querySelector?.("[data-chat-following-tail]"));
}

/**
 * 轮询确认目标是否进入视口（不滚动）。宿主轮次导航落位后用它验收，避免我们再把位置滚走。
 * @param {any} target @param {any} scroller @param {(ms:number)=>Promise<void>} sleep @param {number} [tries]
 */
export async function verifyVisible(target, scroller, sleep, tries = 3) {
  for (let i = 0; i < tries; i += 1) {
    if (!scroller || isVisibleInScroller(target, scroller)) return true;
    await sleep(200);
  }
  return false;
}

/** 已渲染轮次走宿主导轨时，落位稳定后即可结束等待。 */
async function waitForRailLanding(target, getScroller, stillActive, sleep, waitMs) {
  let previousTop = null;
  let stableMs = 0;
  const pollMs = 100;
  for (let remaining = waitMs; remaining >= pollMs; remaining -= pollMs) {
    await sleep(pollMs);
    if (!stillActive()) return false;
    const scroller = getScroller();
    const top = isRenderable(target) && isVisibleInScroller(target, scroller) ? Number(scroller.scrollTop ?? 0) : null;
    stableMs = top !== null && previousTop !== null && Math.abs(top - previousTop) <= ANCHOR_TOLERANCE_PX
      ? stableMs + pollMs
      : 0;
    if (stableMs >= ANCHOR_STABLE_MS) return true;
    previousTop = top;
  }
  return false;
}

/** 目标是否真的被渲染出来（延迟渲染/历史加载中会有 rect 但尺寸为 0，或藏在 hidden/aria-hidden 容器里）。 */
export function isRenderable(el) {
  if (!el) return false;
  const rect = el.getBoundingClientRect?.();
  if (!rect || (Number(rect.width) === 0 && Number(rect.height) === 0)) return false;
  const rects = el.getClientRects?.();
  if (rects && rects.length === 0) return false;
  const view = el.ownerDocument?.defaultView ?? null;
  let node = el;
  while (node && node !== el.ownerDocument?.documentElement) {
    if (node.hasAttribute?.("hidden") === true) return false;
    if (node.getAttribute?.("aria-hidden") === "true") return false;
    const style = typeof view?.getComputedStyle === "function" ? view.getComputedStyle(node) : null;
    if (style && (style.visibility === "hidden" || style.display === "none")) return false;
    node = node.parentElement ?? null;
  }
  return true;
}

function isLiveScroller(el) {
  const top = Number(el?.scrollTop ?? 0);
  try {
    // 双向探测（B-75）：停在底部时 scrollTop+1 会被钳回原值（=max），单向探测会把「正在底部的好容器」判成不可滚
    el.scrollTop = top + 1;
    if (Number(el.scrollTop) !== top) {
      el.scrollTop = top;
      return true;
    }
    el.scrollTop = Math.max(0, top - 1);
    const moved = Number(el.scrollTop) !== top;
    el.scrollTop = top;
    return moved;
  } catch {
    return false;
  }
}

/**
 * 定位并高亮轮次；返回真实结果（滚动失败不谎报成功）。
 * @param {number} turn
 * @param {{document?: any, sleep?: (ms:number)=>Promise<void>, now?: ()=>number, timeoutMs?: number,
 *   pageWaitMs?: number, highlightMs?: number}} [options]
 */
export async function locateTurn(turn, options = {}) {
  const doc = options.document ?? (typeof document === "undefined" ? null : document);
  if (!doc) return { ok: false, reason: "no-document", pages: 0 };
  // 多会话面板同时挂载时，只在「当前会话」的会话根里找目标与滚动体（B-77）
  let root = conversationScope(doc, options.conversationSessionId);
  const requireSessionScope = options.requireSessionScope === true;
  const sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const now = options.now ?? (() => Date.now());
  const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : 20000;
  const pageWaitMs = Number.isFinite(options.pageWaitMs) ? options.pageWaitMs : 700;
  const deadline = now() + timeoutMs;
  let pages = 0;
  let sawUnrendered = false;
  let attempts = 0;
  let sessionWaits = 0;
  let waitingForSession = false;
  // 诊断（B-73）：失败时把「跟随状态 / 选中的容器 / 导轨有无 / 目标尺寸 / scrollTop 前后」带进文案，
  // 让真机一次失败就能定位到阶段，而不是靠猜时序。
  const diag = {
    following: isFollowingTail(doc),
    scroller: null,
    rail: null,
    rect: null,
    before: null,
    after: null,
    max: null,
    absY: null,
    over: null,
    root: root ? "有" : "无",
    nodes: null
  };
  while (now() <= deadline) {
    if (requireSessionScope) {
      root = conversationScope(doc, options.conversationSessionId);
      waitingForSession = !root || !isRenderable(root);
      if (waitingForSession) {
        const remaining = deadline - now();
        if (remaining <= 0 || sessionWaits >= Math.ceil(timeoutMs / SESSION_READY_POLL_MS)) break;
        sessionWaits += 1;
        await sleep(Math.min(SESSION_READY_POLL_MS, remaining));
        continue;
      }
    }
    const controls = requireSessionScope ? root : doc;
    const liveScroller = (target) => findLiveChatScroller(doc, target, root, requireSessionScope);
    attempts += 1;
    if (attempts > MAX_LOCATE_ATTEMPTS) break;
    // 同一个 turn 可能命中多个节点（真机里有一个 sr-only 的隐形镜像），只认「可见且已渲染」的那个（B-74）
    const scope = root ?? doc;
    let nodes = Array.from(scope.querySelectorAll?.(turnSelector(turn)) ?? []);
    if (nodes.length === 0) {
      const only = scope.querySelector?.(turnSelector(turn)) ?? null;
      if (only) nodes = [only];
    }
    // B-83：会话作用域可能定位错（例如宿主没在根上打 data-conversation-session，或当前会话根是另一个面板）——
    // 作用域内找不到时退回全文档找，挑「可见且所属滚动体也可见」的那个，并把根状态写进诊断。
    if (nodes.length === 0 && root && !requireSessionScope) {
      const wide = Array.from(doc.querySelectorAll?.(turnSelector(turn)) ?? []);
      const viable = wide.filter((node) => !isVisuallyHidden(node, doc) && isRenderable(node));
      if (viable.length > 0) {
        nodes = viable;
        diag.root = "错";
      }
    }
    diag.nodes = String(nodes.length);
    let target = null;
    for (const node of nodes) {
      if (!isVisuallyHidden(node, doc) && isRenderable(node)) {
        target = node;
        break;
      }
    }
    // 宿主自己的定位基准是 `[data-chat-turn]` 行（见 ChatViewport.scrollToTurn）；优先用它，
    // 避免尾巴节点在视口外/特殊容器里导致偏移被钳到 max（B-78）
    const row = findTurnRow(scope, turn);
    if (row) target = row;
    const anyTurn = nodes[0] ?? null;
    // 目标在 DOM 里但还没真正渲染（宿主延迟渲染：历史加载中/折叠时 rect 为 0 或藏在 hidden 容器里）。
    // 这时「滚到它」必然失败；正确做法是像「未渲染」一样去触发宿主加载，而不是报锚定拦截。
    if (!target && anyTurn) {
      sawUnrendered = true;
      const rail = findTurnRailButton(controls, turn);
      if (rail) {
        rail.click();
        pages += 1;
        await sleep(Math.max(pageWaitMs, 900));
        continue;
      }
      const button = findLoadEarlier(controls);
      if (button) {
        button.click();
        pages += 1;
        await sleep(pageWaitMs);
        continue;
      }
      // 没有加载控件：轻推一下滚动，触发宿主懒渲染（等价于用户手动上滚几下）
      const scroller = liveScroller(anyTurn) ?? findChatScroller(controls);
      const before = Number(scroller?.scrollTop ?? 0);
      if (scroller && !isVisuallyHidden(scroller, doc)) {
        try {
          scroller.scrollTop = Math.max(0, before - 300);
        } catch {
          // 忽略：下面统一等待并重试
        }
      }
      pages += 1;
      await sleep(pageWaitMs);
      continue;
    }
    if (target) {
      const live = liveScroller(target);
      const viewport = requireSessionScope ? root.querySelector?.(CHAT_SCROLL_SELECTOR) : null;
      const scrollerNow = live ?? findChatScroller(controls) ?? (isRenderable(viewport) ? viewport : null);
      if (requireSessionScope && !scrollerNow) {
        await sleep(SESSION_READY_POLL_MS);
        continue;
      }
      let rail = findTurnRailButton(controls, turn);
      if (!rail && wakeTurnRail(scrollerNow, doc)) {
        await sleep(120);
        rail = findTurnRailButton(controls, turn);
      }
      const box = target.getBoundingClientRect?.();
      diag.scroller = scrollerName(scrollerNow);
      diag.rail = rail ? "有" : "无";
      diag.rect = box ? `${Math.round(Number(box.width ?? 0))}x${Math.round(Number(box.height ?? 0))}` : "无";
      diag.candidates = `${nodes.length}/${nodes.filter((node) => !isVisuallyHidden(node, doc) && isRenderable(node)).length}`;
      diag.following = isFollowingTail(controls);
      diag.before = Number(scrollerNow?.scrollTop ?? 0);
      // B-81：把「目标在内容里的绝对位置」与「可滚上限 max」一起记下来——
      // 若 absY > max，说明目标超出当前可滚范围（宿主还没把它纳入列表/测量），这跟社区那些
      // 「sizer 没 commit / 移动端裁剪」并不是同一类问题，需要先让宿主加载更多历史。
      const maxScroll = Math.max(0, Number(scrollerNow?.scrollHeight ?? 0) - Number(scrollerNow?.clientHeight ?? 0));
      const absY = rowAbsoluteTop(target, scrollerNow);
      diag.max = Math.round(maxScroll);
      diag.absY = absY === null ? null : Math.round(absY);
      diag.over = absY === null ? null : Math.round(absY - maxScroll);
      // 宿主导航优先（B-85）：目标当前不可见、且宿主已经知道这一轮（rail 有 mark）时，
      // 让宿主自己跳——它负责 pauseFollowing / 加载 / 落位，比我们在外面滚可靠。
      const hostState = readHostLoading(controls, root, turn);
      diag.host = `${hostState.phase}/${hostState.older}/${hostState.rail}`;
      const visibleNow = isVisibleInScroller(target, scrollerNow);
      const targetStillActive = () => !requireSessionScope || (
        target.isConnected !== false && conversationScope(doc, options.conversationSessionId) === root && isRenderable(root)
      );
      if (!targetStillActive()) continue;
      const followRail = async (button) => {
        button.click();
        pages += 1;
        let viewport = scrollerNow;
        const landed = await waitForRailLanding(target, () => {
          if (!viewport || viewport.isConnected === false) viewport = liveScroller(target) ?? findChatScroller(controls);
          return viewport;
        }, targetStillActive, sleep, Math.max(pageWaitMs, 900) + 2400);
        diag.after = Number(viewport?.scrollTop ?? 0);
        if (!landed) return null;
        highlight(target, doc, options.highlightMs ?? 3000);
        return { ok: true, reason: "located", pages, turn: Number(turn), via: "rail", moved: true };
      };
      if (rail && (!visibleNow || diag.following)) {
        const result = await followRail(rail);
        if (result) return result;
        if (!targetStillActive()) continue;
        if (diag.following && visibleNow) return { ok: false, reason: "turn-blocked", pages, turn: Number(turn), diag };
      }
      if (!targetStillActive()) continue;
      const first = await scrollAndCheck(doc, target, scrollerNow, sleep);
      if (!targetStillActive()) continue;
      highlight(target, doc, options.highlightMs ?? 3000);
      diag.after = Number((liveScroller(target) ?? scrollerNow)?.scrollTop ?? 0);
      if (first.ok) {
        return { ok: true, reason: "located", pages, turn: Number(turn), via: "scroll", moved: first.moved };
      }
      // 容器「活着但滚不动」（真机：scrollTop 写了不生效、前后一模一样）⇒ 说明滚动被宿主列表接管，
      // 别再来回硬滚；改用宿主的轮次导航 / 历史加载（B-76）
      const stuck = diag.before === diag.after;
      let railNow = rail ?? findTurnRailButton(controls, turn);
      for (let attempt = 0; attempt < (stuck ? 6 : 1) && !railNow; attempt += 1) {
        const more = findLoadEarlier(controls);
        if (!more) break;
        more.click();
        pages += 1;
        await sleep(Math.max(pageWaitMs, 900));
        railNow = findTurnRailButton(controls, turn);
      }
      if (!targetStillActive()) continue;
      if (railNow) {
        const result = await followRail(railNow);
        if (result) return result;
        if (!targetStillActive()) continue;
      }
      if (!stuck) {
        // 容器能滚但目标仍进不去：允许最后补一次滚动（非「滚不动」情形）
        const second = await scrollAndCheck(doc, target, liveScroller(target) ?? scrollerNow, sleep);
        if (!targetStillActive()) continue;
        highlight(target, doc, options.highlightMs ?? 3000);
        diag.after = Number((liveScroller(target) ?? scrollerNow)?.scrollTop ?? 0);
        if (second.ok) {
          return { ok: true, reason: "located", pages, turn: Number(turn), via: "scroll", moved: second.moved || first.moved };
        }
      } else {
        // 滚不动且导航也没有：像用户那样「先往上滚一屏」——这会触发宿主的历史加载，
        // 目标行的 rect 也才有意义；下一轮再按行对齐（B-79）
        const nudges = Number(diag.nudges ?? 0) + 1;
        diag.nudges = nudges;
        if (nudges <= 8) {
          // 目标绝对位置超出可滚上限（absY > max）⇒ 宿主还没把它纳入可滚范围，
          // 唯一出路是让宿主加载更多历史：先点「加载更早」，没有按钮再退回「往上滚一屏」触发自动加载（B-81）
          const moreBtn = findLoadEarlier(controls);
          if (diag.over !== null && diag.over > 0 && moreBtn) {
            moreBtn.click();
            pages += 1;
            await sleep(Math.max(pageWaitMs, 900));
            continue;
          }
          // 注意：不再用「改 padding 触发 ResizeObserver」那种 re-measure——真机反馈
          // 每次点完右侧面板会抖一下（宿主按 1px 变化重排了分栏）。这里只做真实上滚触发宿主自身加载。
          const height = Number(scrollerNow?.clientHeight ?? 600) || 600;
          const up = Math.max(200, height * 0.8);
          const before = Number(scrollerNow?.scrollTop ?? 0);
          try {
            scrollerNow.scrollTop = Math.max(0, before - up);
          } catch {
            // 忽略：下一轮继续判定
          }
          const more = findLoadEarlier(controls);
          if (more) {
            more.click();
            pages += 1;
          }
          await sleep(400);
          continue;
        }
      }
      return {
        ok: false,
        // 容器滚不动（stuck）且导航不可用 ⇒ 明说「宿主的轮次导航没出现」，不要归因成锚定
        reason: stuck ? (railNow ? "turn-blocked" : "turn-nav-missing") : live === null ? "no-scroller" : "scroll-failed",
        pages,
        turn: Number(turn),
        moved: first.moved,
        diag
      };
    }
    // 目标未渲染：优先点宿主轮次导轨（它会自动加载历史），再退化到「加载更早」
    const rail = findTurnRailButton(controls, turn);
    if (rail) {
      rail.click();
      pages += 1;
      await sleep(Math.max(pageWaitMs, 900));
      continue;
    }
    const button = findLoadEarlier(controls);
    if (button) {
      button.click();
      pages += 1;
      await sleep(pageWaitMs);
      continue;
    }
    await sleep(300);
  }
  if (waitingForSession) return { ok: false, reason: "session-not-ready", pages, turn: Number(turn) };
  const hostState = readHostLoading(doc, root, turn);
  diag.host = `${hostState.phase}/${hostState.older}/${hostState.rail}`;
  return {
    ok: false,
    reason: hostState.loading
      ? "host-loading"
      : sawUnrendered
        ? "turn-hidden"
        : pages > 0
          ? "timeout-after-pages"
          : "turn-not-rendered",
    pages,
    diag
  };
}

export async function jumpToTurn(target = {}, options = {}) {
  const turn = Number(target.turn);
  if (!Number.isInteger(turn) || turn < 1) return { ok: false, reason: "no-turn", pages: 0 };
  const pointerSessionId = typeof target.sessionId === "string" ? target.sessionId : "";
  const currentSessionId = typeof target.currentSessionId === "string" ? target.currentSessionId : null;
  const switchingSession = Boolean(pointerSessionId && pointerSessionId !== currentSessionId);
  if (switchingSession) {
    if (typeof target.openSession !== "function") return { ok: false, reason: "unsupported", pages: 0 };
    let opened = true;
    try {
      opened = target.openSession(pointerSessionId);
    } catch {
      opened = false;
    }
    if (opened === false) return { ok: false, reason: "open-failed", pages: 0 };
  }
  return locateTurn(turn, {
    ...options,
    conversationSessionId: pointerSessionId || currentSessionId,
    requireSessionScope: switchingSession
  });
}

/**
 * 跳转前的轮次核验（v1.30 / B-61）：把宿主按会话日志还原的真实轮次作为目标。
 * 旧版插件写过错误 turn 的历史指针，用 `at`（权威时间）还原后仍能跳对；
 * 日志缺失 / 轮次不存在必须如实说明（不猜测、不静默）。
 *
 * @param {{sessionId: string, turn: number|null, at: string|null,
 *   request?: ((params: {session: string, turn: number|null, at: string|null}) => Promise<any>)|null}} input
 * @returns {Promise<{targetTurn: number|null, meta: any|null, reason: string|null, error?: string}>}
 *   reason: null（可跳）/ log-unavailable / turn-missing / no-turn / lookup-failed
 */
export async function resolveJumpTarget(input) {
  const requestedTurn = Number.isInteger(input?.turn) && input.turn >= 1 ? input.turn : null;
  const at = typeof input?.at === "string" && input.at.trim() ? input.at.trim() : null;
  if (typeof input?.request !== "function") {
    return { targetTurn: requestedTurn, meta: null, reason: requestedTurn === null ? "no-turn" : null };
  }
  let meta;
  try {
    meta = await input.request({
      session: typeof input?.sessionId === "string" ? input.sessionId : "",
      turn: requestedTurn,
      at
    });
  } catch (err) {
    // 旧宿主缺接口 / 网络失败：退回按原 turn 尝试跳转（保持旧行为），并把原因带出去
    return {
      targetTurn: requestedTurn,
      meta: null,
      reason: "lookup-failed",
      error: err instanceof Error ? err.message : String(err)
    };
  }
  if (!meta || typeof meta !== "object") {
    return { targetTurn: requestedTurn, meta: null, reason: "lookup-failed", error: "宿主返回为空" };
  }
  if (meta.log_available !== true) {
    return { targetTurn: null, meta, reason: requestedTurn === null ? "no-turn" : "log-unavailable" };
  }
  const resolved = Number.isInteger(meta.turn) && meta.turn >= 1 ? meta.turn : null;
  if (resolved === null) {
    return { targetTurn: null, meta, reason: requestedTurn === null ? "no-turn" : "turn-missing" };
  }
  return { targetTurn: resolved, meta, reason: null };
}

/**
 * 跳转结果文案（B-61）：区分「按时间还原」「日志缺失」「轮次不存在」「未渲染」「滚动失败」，
 * 失败不静默、不说谎（不把没滚动到说成已定位）。
 * @param {{ok?: boolean, reason?: string, turn?: number, via?: string}|null} result
 * @param {{targetTurn?: number|null, meta?: any|null, reason?: string|null}|null} plan
 */
export function describeJumpStatus(result, plan) {
  const meta = plan?.meta ?? null;
  const target = Number.isInteger(plan?.targetTurn) ? plan.targetTurn : null;
  const requested = Number.isInteger(meta?.requested_turn) ? meta.requested_turn : null;
  if (result?.reason === "session-not-ready") return "目标会话尚未显示，请等会话打开后再试";
  if (plan?.reason === "lookup-failed") {
    if (result?.ok) return `已定位第 ${target ?? result?.turn ?? "?"} 轮（宿主未提供轮次核验，高亮约 3 秒）`;
    return `已打开会话，但未能定位第 ${target ?? requested ?? "?"} 轮`;
  }
  if (plan?.reason === "log-unavailable") return "该会话没有可读的日志，已打开会话（无法核验轮次）";
  if (plan?.reason === "turn-missing") {
    return `该会话日志只有 ${meta?.turn_count ?? 0} 轮，戳记第 ${requested ?? "?"} 轮不存在；已打开会话`;
  }
  if (plan?.reason === "no-turn") return "该记录无轮次信息，仅打开会话";
  if (result?.reason === "open-failed") return "打开会话失败：宿主未提供会话跳转";
  const inParent = meta?.origin === "subagent" && typeof meta?.target_session === "string" && meta.target_session;
  if (result?.ok) {
    const corrected = meta?.source === "by-at" && requested !== null && requested !== target;
    // B-68：目标本来就在视野内时不会产生位移，明说一句，避免「点了没动？」的误解
    const inView = result?.moved === false ? "；该轮已在视野内" : "";
    if (inParent) {
      return corrected
        ? `子代理会话不可直接打开；已按时间在父会话定位第 ${target} 轮（戳记第 ${requested} 轮，高亮约 3 秒${inView}）`
        : `子代理会话不可直接打开；已在父会话定位第 ${target ?? "?"} 轮（高亮约 3 秒${inView}）`;
    }
    return corrected
      ? `戳记第 ${requested} 轮与日志不符，已按时间还原为第 ${target} 轮（高亮约 3 秒${inView}）`
      : `已定位第 ${target ?? result?.turn ?? "?"} 轮（高亮约 3 秒${inView}）`;
  }
  if (result?.reason === "host-loading") {
    return `会话还在加载，加载完再点一次（第 ${target ?? requested ?? "?"} 轮）`;
  }
  if (result?.reason === "turn-nav-missing") {
    return `第 ${target ?? requested ?? "?"} 轮还在加载（轮次导航未就绪），稍后再点一次`;
  }
  if (result?.reason === "turn-blocked") {
    return `第 ${target ?? requested ?? "?"} 轮还没进视口，稍后再点一次`;
  }
  if (result?.reason === "no-scroller") {
    return `没能滚动到第 ${target ?? requested ?? "?"} 轮，请手动滚动后重试`;
  }
  if (result?.reason === "scroll-failed") {
    const where = inParent ? "父会话" : "会话";
    return `已高亮第 ${target ?? requested ?? "?"} 轮，但没能滚动过去；再点一次或手动滚动`;
  }
  if (result?.reason === "turn-hidden") {
    return `第 ${target ?? requested ?? "?"} 轮还在渲染，稍后再点一次`;
  }
  if (result?.reason === "turn-not-rendered" || result?.reason === "timeout-after-pages") {
    const total = Number.isInteger(meta?.turn_count) ? `（会话日志共 ${meta.turn_count} 轮）` : "";
    const where = inParent ? "父会话" : "会话";
    return `会话历史还没加载完，稍后再点一次（第 ${target ?? requested ?? "?"} 轮）${total}`;
  }
  if (result?.reason === "unsupported") return "宿主不支持会话跳转";
  return `已打开会话，但未能定位第 ${target ?? requested ?? "?"} 轮`;
}
