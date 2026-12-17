import assert from "node:assert/strict";
import test from "node:test";

import {
  FLASH_ATTR,
  describeJumpStatus,
  findChatScroller,
  findLiveChatScroller,
  findLoadEarlier,
  findTurnRailButton,
  highlight,
  breakFollowMode,
  isFollowingTail,
  verifyVisible,
  isLoadEarlierLabel,
  isRenderable,
  conversationScope,
  findTurnRow,
  forceRemeasure,
  isVisuallyHidden,
  isTurnRailLabel,  isVisibleInScroller,
  jumpToTurn,
  locateTurn,
  resolveJumpTarget,
  scrollIntoScroller,
  turnSelector
} from "../src/client/turn-jump.js";

const ROW_HEIGHT = 500;
const TURN_HEIGHT = 100;
const TURN_PITCH = 400;

/** 带真实几何/滚动模型的假聊天容器：轮次尾巴 getBoundingClientRect 随 scrollTop 变化。 */
function makeScroller({ turns = [], rails = [], pages = [], ignoreScroll = false, labels = ["加载更早"] } = {}) {
  const scroller = {
    _top: 0,
    scrollHeight: Math.max(ROW_HEIGHT, ...turns.map((turn) => Number(turn) * TURN_PITCH + TURN_HEIGHT)),
    clientHeight: ROW_HEIGHT,
    scrollTo(options) {
      this.scrollTop = Number(options?.top ?? this.scrollTop);
    },
    getBoundingClientRect() {
      return { top: 0, bottom: ROW_HEIGHT, height: ROW_HEIGHT, left: 0, right: 800 };
    },
    ownerDocument: null
  };

  Object.defineProperty(scroller, "scrollTop", {
    get() { return this._top; },
    set(value) { if (!ignoreScroll) this._top = Number(value); },
    enumerable: true,
    configurable: true
  });

  const elements = new Map();
  const elementFor = (turn) => {
    if (elements.has(turn)) return elements.get(turn);
    const element = {
      turn,
      ownerDocument: null,
      attrs: {},
      getBoundingClientRect() {
        const offset = turn * TURN_PITCH;
        const top = offset - scroller.scrollTop;
        return { top, bottom: top + TURN_HEIGHT, height: TURN_HEIGHT, left: 0, right: 400 };
      },
      setAttribute(name, value) { this.attrs[name] = value; },
      removeAttribute(name) { delete this.attrs[name]; },
      getAttribute(name) { return this.attrs[name] ?? null; }
    };
    elements.set(turn, element);
    return element;
  };

  const loaded = new Set(turns);
  const buttons = [];
  for (const label of labels) {
    buttons.push({
      textContent: label,
      isPage: true,
      click() {
        const next = pages.shift();
        if (next) for (const turn of next) loaded.add(turn);
        this.clicked = (this.clicked ?? 0) + 1;
      }
    });
  }
  for (const turn of rails) {
    buttons.push({
      textContent: "",
      aria: `加载并跳转到第 ${turn} 轮`,
      getAttribute(name) { return name === "aria-label" ? this.aria : null; },
      click() {
        this.clicked = (this.clicked ?? 0) + 1;
        // 宿主原生跳转：把对应轮次拉到可视区（模拟 ChatNavigation 落位）
        if (!ignoreScroll) scroller.scrollTop = turn * TURN_PITCH - 200;
      }
    });
  }

  const doc = {
    head: { appendChild() {} },
    getElementById() { return null; },
    createElement() { return { id: "", textContent: "", setAttribute() {} }; },
    querySelectorAll(selector) {
      if (selector === "button") return buttons;
      if (selector === "[data-conversation-scroll]") return [scroller];
      if (selector.startsWith("[data-turn-tail")) {
        const turn = Number(/="(\d+)"/.exec(selector)?.[1]);
        return loaded.has(turn) ? [elementFor(turn)] : [];
      }
      return [];
    },
    querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  };
  scroller.ownerDocument = doc;
  return { doc, scroller, buttons, loaded };
}

function mountSession(doc, id, pane, visible = () => true) {
  const query = doc.querySelector.bind(doc);
  const root = {
    querySelector: pane.querySelector.bind(pane),
    querySelectorAll: pane.querySelectorAll.bind(pane),
    getBoundingClientRect: () => ({ width: 800, height: 500 })
  };
  doc.querySelector = (selector) => selector === `[data-conversation-session="${id}"]`
    ? (visible() ? root : null)
    : query(selector);
}

test("turnSelector / isLoadEarlierLabel / isTurnRailLabel：中英文文案", () => {
  assert.equal(turnSelector(7), '[data-turn-tail="7"]');
  assert.equal(isLoadEarlierLabel("加载更早"), true);
  assert.equal(isLoadEarlierLabel("Load earlier"), true);
  assert.equal(isLoadEarlierLabel(" 加载更早的消息 "), true);
  assert.equal(isLoadEarlierLabel("发送"), false);
  assert.equal(isTurnRailLabel("跳转到第 3 轮", 3), true);
  assert.equal(isTurnRailLabel("加载并跳转到第 3 轮", 3), true);
  assert.equal(isTurnRailLabel("Jump to turn 3", 3), true);
  assert.equal(isTurnRailLabel("Load and jump to turn 3", 3), true);
  assert.equal(isTurnRailLabel("跳转到第 4 轮", 3), false);
});

test("findChatScroller：优先宿主 [data-conversation-scroll]", () => {
  const { doc, scroller } = makeScroller({ turns: [1, 2] });
  assert.equal(findChatScroller(doc), scroller);
});

test("isVisibleInScroller：按 rect 与容差判断", () => {
  const { doc } = makeScroller({ turns: [3] });
  const el = doc.querySelector(turnSelector(3));
  const scroller = doc.querySelector("[data-conversation-scroll]");
  assert.equal(isVisibleInScroller(el, scroller), false);
  scroller.scrollTop = TURN_PITCH * 3 - 200;
  assert.equal(isVisibleInScroller(el, scroller), true);
});

test("scrollIntoScroller：算偏移设 scrollTop 并真的把目标滚进视口（不依赖 scrollIntoView）", () => {
  const { doc, scroller } = makeScroller({ turns: [3] });
  const el = doc.querySelector(turnSelector(3));
  const result = scrollIntoScroller(doc, el);
  assert.equal(result.ok, true);
  assert.equal(result.scroller, scroller);
  assert.ok(scroller.scrollTop > 0, "scrollTop 被设置");
  assert.equal(isVisibleInScroller(el, scroller), true, "目标进入视口");
});

test("locateTurn：目标已渲染 ⇒ 立刻滚到 + 高亮（不再只调 scrollIntoView）", async () => {
  const { doc, scroller } = makeScroller({ turns: [3, 4] });
  const result = await locateTurn(4, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, true);
  assert.equal(result.via, "scroll");
  assert.equal(result.pages, 0);
  const target = doc.querySelector(turnSelector(4));
  assert.equal(target.getAttribute(FLASH_ATTR), "1");
  assert.equal(isVisibleInScroller(target, scroller), true);
});

test("locateTurn：目标较旧 ⇒ 逐页加载直到命中，仍要真滚到目标", async () => {
  const { doc, scroller, buttons } = makeScroller({ turns: [5], pages: [[4], [3]], rails: [] });
  const result = await locateTurn(3, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, true);
  assert.equal(result.pages, 2);
  assert.equal(buttons.filter((b) => b.isPage)[0].clicked, 2);
  const target = doc.querySelector(turnSelector(3));
  assert.equal(target.getAttribute(FLASH_ATTR), "1");
  assert.equal(isVisibleInScroller(target, scroller), true);
});

test("locateTurn：容器滚不动（scrollTop 前后一样）⇒ 改走宿主导航；导航也不落地则 turn-blocked", async () => {
  const { doc, scroller } = makeScroller({ turns: [3], rails: [3], ignoreScroll: true });
  const result = await locateTurn(3, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, false);
  assert.equal(result.reason, "turn-blocked");
  assert.equal(doc.querySelector(turnSelector(3)).getAttribute(FLASH_ATTR), "1", "即使没滚到也保留高亮");
  assert.equal(scroller.scrollTop, 0);
});

test("locateTurn：容器滚不动且没有轮次导航 ⇒ turn-nav-missing（提示先上滚）", async () => {
  const { doc } = makeScroller({ turns: [3], rails: [], labels: [], ignoreScroll: true });
  const result = await locateTurn(3, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, false);
  assert.equal(result.reason, "turn-nav-missing");
  const text = describeJumpStatus(result, { targetTurn: 3, reason: null, meta: null });
  assert.match(text, /还在加载/);
});

test("findLiveChatScroller：跳过不响应 scrollTop 的容器，挑真的能滚的那个（B-69）", () => {
  const dead = { scrollHeight: 3000, clientHeight: 500 };
  Object.defineProperty(dead, "scrollTop", { get: () => 0, set: () => {}, configurable: true });
  const live = { scrollHeight: 3000, clientHeight: 500, scrollTop: 120 };
  const target = { parentElement: dead };
  const doc = {
    querySelector(selector) { return selector === "[data-conversation-scroll]" ? dead : null; },
    querySelectorAll() { return []; },
    scrollingElement: null,
    documentElement: null
  };
  // dead 不可滚；live 挂成 dead 的子元素（真实宿主：外层标记 + 内层滚动层）
  dead.querySelectorAll = (sel) => (sel === "*" ? [live] : []);
  assert.equal(findLiveChatScroller(doc, target), live);
});

test("describeJumpStatus：no-scroller 用简短人话，不再出现「锚定拦截」", () => {
  const text = describeJumpStatus({ ok: false, reason: "no-scroller" }, { targetTurn: 1, reason: null, meta: null });
  assert.match(text, /没能滚动到/);
  assert.doesNotMatch(text, /锚定拦截/);
});

test("isRenderable：零尺寸 / 藏在 hidden 容器里的节点算未渲染（B-69）", () => {  assert.equal(isRenderable({ getBoundingClientRect: () => ({ width: 0, height: 0 }) }), false);
  assert.equal(isRenderable(null), false);
  const hiddenParent = { hasAttribute: (name) => name === "hidden" };
  const child = {
    getBoundingClientRect: () => ({ width: 100, height: 20 }),
    parentElement: hiddenParent
  };
  assert.equal(isRenderable(child), false, "祖先 hidden ⇒ 未渲染");
  const shown = { getBoundingClientRect: () => ({ width: 100, height: 20 }), parentElement: null };
  assert.equal(isRenderable(shown), true);
});

test("locateTurn：目标在 DOM 但还没渲染 ⇒ 先触发加载/轻推滚动，渲染后成功定位（B-69）", async () => {
  const scroller = {
    scrollHeight: 5000,
    clientHeight: 500,
    scrollTop: 0,
    getBoundingClientRect: () => ({ top: 0, bottom: 500, height: 500, left: 0, right: 800 })
  };
  let rendered = false;
  const target = {
    getBoundingClientRect: () => (rendered
      ? { top: 1200 - scroller.scrollTop, bottom: 1300 - scroller.scrollTop, height: 100, width: 300 }
      : { top: 0, bottom: 0, height: 0, width: 0 }),
    getClientRects: () => (rendered ? [{}] : []),
    setAttribute() {},
    removeAttribute() {}
  };
  const loadBtn = {
    textContent: "加载更早",
    click() {
      rendered = true;
    }
  };
  const doc = {
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: () => ({ id: "", textContent: "", setAttribute() {} }),
    querySelector(selector) {
      if (selector === "[data-conversation-scroll]") return scroller;
      if (selector.startsWith("[data-turn-tail")) return target;
      return null;
    },
    querySelectorAll(selector) {
      if (selector === "button") return [loadBtn];
      if (selector === "*") return [];
      return [];
    }
  };
  scroller.ownerDocument = doc;
  const result = await locateTurn(13, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, true);
  assert.ok(result.pages >= 1, "至少触发了一次加载");
  assert.equal(scroller.scrollTop > 0, true);
});

test("locateTurn：目标始终未渲染 ⇒ 如实报 turn-hidden，不谎报已定位（B-69）", async () => {
  const scroller = {
    scrollHeight: 5000,
    clientHeight: 500,
    scrollTop: 0,
    getBoundingClientRect: () => ({ top: 0, bottom: 500, height: 500, left: 0, right: 800 })
  };
  const target = {
    getBoundingClientRect: () => ({ top: 0, bottom: 0, height: 0, width: 0 }),
    getClientRects: () => [],
    setAttribute() {},
    removeAttribute() {}
  };
  const doc = {
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: () => ({ id: "", textContent: "", setAttribute() {} }),
    querySelector(selector) {
      if (selector === "[data-conversation-scroll]") return scroller;
      if (selector.startsWith("[data-turn-tail")) return target;
      return null;
    },
    querySelectorAll: () => []
  };
  scroller.ownerDocument = doc;
  const result = await locateTurn(13, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, false);
  assert.equal(result.reason, "turn-hidden");
  const text = describeJumpStatus(result, { targetTurn: 13, reason: null, meta: null });
  assert.match(text, /还在渲染/);
});

test("locateTurn：没有现成锚点、没有导轨、没有「加载更早」⇒ 超时返回原因", async () => {
  const { doc } = makeScroller({ turns: [9], labels: [] });
  let tick = 0;
  const result = await locateTurn(2, { document: doc, sleep: async () => {}, now: () => (tick += 1), timeoutMs: 5 });
  assert.equal(result.ok, false);
  assert.equal(result.reason, "turn-not-rendered");
  assert.equal(result.pages, 0);
});

test("jumpToTurn：跨会话先 openSession 再定位；同会话不重复打开；无 turn / 打开失败", async () => {
  const { doc } = makeScroller({ turns: [6] });
  const { doc: destination } = makeScroller({ turns: [6] });
  mountSession(doc, "session-other", destination);
  const opened = [];
  const ok = await jumpToTurn(
    { sessionId: "session-other", turn: 6, currentSessionId: "session-now", openSession: (id) => (opened.push(id), true) },
    { document: doc, sleep: async () => {}, now: () => 0 }
  );
  assert.equal(ok.ok, true);
  assert.deepEqual(opened, ["session-other"]);
  const same = await jumpToTurn(
    { sessionId: "session-now", turn: 6, currentSessionId: "session-now", openSession: (id) => (opened.push(id), true) },
    { document: doc, sleep: async () => {}, now: () => 0 }
  );
  assert.equal(same.ok, true);
  assert.deepEqual(opened, ["session-other"]);
  assert.equal((await jumpToTurn({ sessionId: "session-now", turn: null }, { document: doc })).reason, "no-turn");
  const failed = await jumpToTurn(
    { sessionId: "session-other", turn: 6, currentSessionId: "session-now", openSession: () => false },
    { document: doc }
  );
  assert.equal(failed.reason, "open-failed");
});

test("jumpToTurn：跨会话按实际就绪时间定位，忽略来源会话的同号轮次与导轨", async () => {
  for (const readyAt of [0, 1800]) {
    const source = makeScroller({ turns: [6], rails: [6] });
    const destination = makeScroller({ turns: [6], rails: [6] });
    let clock = 0;
    let firstDestinationClick = null;
    const rail = destination.buttons.find((button) => button.aria);
    const click = rail.click.bind(rail);
    rail.click = () => {
      firstDestinationClick ??= clock;
      click();
    };
    mountSession(source.doc, "destination", destination.doc, () => clock >= readyAt);
    const result = await jumpToTurn({
      sessionId: "destination", currentSessionId: "source", turn: 6, openSession: () => true
    }, {
      document: source.doc, now: () => clock, sleep: async (ms) => { clock += ms; }
    });
    assert.equal(result.ok, true);
    assert.equal(firstDestinationClick, readyAt);
    assert.equal(clock - readyAt, 300, "已落位的轮次只需通过稳定性复检");
    assert.equal(source.buttons.find((button) => button.aria).clicked, undefined);
    assert.equal(source.scroller.scrollTop, 0);
    assert.equal(source.doc.querySelector(turnSelector(6)).getAttribute(FLASH_ATTR), null);
    assert.equal(destination.doc.querySelector(turnSelector(6)).getAttribute(FLASH_ATTR), "1");
  }
});

test("jumpToTurn：目标会话一直未挂载时有界等待，且不在来源会话落位", async () => {
  const { doc, buttons, scroller } = makeScroller({ turns: [6], rails: [6] });
  let clock = 0;
  const result = await jumpToTurn({
    sessionId: "missing", currentSessionId: "source", turn: 6, openSession: () => true
  }, {
    document: doc, now: () => clock, sleep: async (ms) => { clock += ms; }, timeoutMs: 450
  });
  assert.equal(clock, 450);
  assert.equal(result.reason, "session-not-ready");
  assert.equal(buttons.find((button) => button.aria).clicked, undefined);
  assert.equal(scroller.scrollTop, 0);
});

test("highlight / findTurnRailButton / findLoadEarlier：基础行为", () => {
  const el = {
    attrs: {},
    setAttribute(name, value) { this.attrs[name] = value; },
    removeAttribute(name) { delete this.attrs[name]; },
    getAttribute(name) { return this.attrs[name] ?? null; }
  };
  assert.equal(highlight(el, null, 1), true);
  assert.equal(el.getAttribute(FLASH_ATTR), "1");
  assert.equal(highlight(el, null, 1), true);

  const { doc } = makeScroller({ turns: [1], rails: [3], labels: [] });
  assert.equal(findLoadEarlier(doc), null);
  assert.equal(findTurnRailButton(doc, 3).getAttribute("aria-label"), "加载并跳转到第 3 轮");
  assert.equal(findTurnRailButton(doc, 2), null);
});

// ---------------------------------------------------------------- B-61：跳转前轮次核验

test("resolveJumpTarget：无核验器时按原 turn；宿主还原/缺失/日志不可读各自返回原因", async () => {
  const noRequest = await resolveJumpTarget({ sessionId: "session-a", turn: 7, at: null });
  assert.deepEqual(noRequest, { targetTurn: 7, meta: null, reason: null });

  const exact = await resolveJumpTarget({
    sessionId: "session-a",
    turn: 7,
    at: "2026-11-11T12:00:00.000Z",
    request: async () => ({ exists: true, log_available: true, turn_count: 9, turn: 7, source: "exact", requested_turn: 7 })
  });
  assert.equal(exact.targetTurn, 7);
  assert.equal(exact.reason, null);

  const corrected = await resolveJumpTarget({
    sessionId: "session-a",
    turn: 38,
    at: "2026-11-11T09:21:49.131Z",
    request: async () => ({ exists: true, log_available: true, turn_count: 10, turn: 3, source: "by-at", requested_turn: 38 })
  });
  assert.equal(corrected.targetTurn, 3, "旧版写错的 turn 按 at 还原");
  assert.equal(corrected.meta.source, "by-at");

  const missing = await resolveJumpTarget({
    sessionId: "session-a",
    turn: 38,
    at: null,
    request: async () => ({ exists: true, log_available: true, turn_count: 10, turn: null, source: null, requested_turn: 38 })
  });
  assert.equal(missing.targetTurn, null);
  assert.equal(missing.reason, "turn-missing");

  const noLog = await resolveJumpTarget({
    sessionId: "session-a",
    turn: 3,
    at: null,
    request: async () => ({ exists: false, log_available: false, turn_count: null, turn: null, source: null })
  });
  assert.equal(noLog.targetTurn, null);
  assert.equal(noLog.reason, "log-unavailable");

  const failed = await resolveJumpTarget({
    sessionId: "session-a",
    turn: 3,
    at: null,
    request: async () => {
      throw new Error("E_HOST_OUTDATED");
    }
  });
  assert.equal(failed.targetTurn, 3, "宿主核验失败时退回旧行为（按原 turn 尝试）");
  assert.equal(failed.reason, "lookup-failed");
  assert.match(failed.error, /E_HOST_OUTDATED/);
});

test("describeJumpStatus：成功/按时间还原/日志缺失/轮次不存在/未渲染/滚动失败都有人话（不静默）", () => {
  const corrected = describeJumpStatus(
    { ok: true, turn: 3 },
    { targetTurn: 3, reason: null, meta: { source: "by-at", requested_turn: 38, turn_count: 10 } }
  );
  assert.match(corrected, /戳记第 38 轮/);
  assert.match(corrected, /还原为第 3 轮/);

  assert.match(
    describeJumpStatus({ ok: true }, { targetTurn: 3, reason: null, meta: { source: "exact", requested_turn: 3 } }),
    /已定位第 3 轮/
  );
  assert.match(
    describeJumpStatus({ ok: false, reason: "log-unavailable" }, { targetTurn: null, reason: "log-unavailable", meta: { log_available: false } }),
    /没有可读的日志/
  );
  assert.match(
    describeJumpStatus(
      { ok: false, reason: "turn-missing" },
      { targetTurn: null, reason: "turn-missing", meta: { requested_turn: 38, turn_count: 10 } }
    ),
    /只有 10 轮.*第 38 轮不存在/
  );
  assert.match(describeJumpStatus({ ok: false, reason: "no-turn" }, { targetTurn: null, reason: "no-turn", meta: {} }), /无轮次信息/);
  assert.match(
    describeJumpStatus(
      { ok: false, reason: "turn-not-rendered", pages: 3 },
      { targetTurn: 3, reason: null, meta: { turn_count: 10 } }
    ),
    /会话历史还没加载完，稍后再点一次（第 3 轮）/
  );
  assert.match(
    describeJumpStatus({ ok: false, reason: "scroll-failed" }, { targetTurn: 3, reason: null, meta: {} }),
    /已高亮第 3 轮，但没能滚动过去/
  );
  assert.match(describeJumpStatus({ ok: false, reason: "open-failed" }, { targetTurn: 3, reason: null, meta: {} }), /打开会话失败/);
});

test("describeJumpStatus：子代理会话跳父会话要说明（不说成在原会话定位）", () => {
  const text = describeJumpStatus(
    { ok: true, turn: 4 },
    { targetTurn: 4, reason: null, meta: { origin: "subagent", target_session: "session-parent", turn_count: 10, source: "parent-at" } }
  );
  assert.match(text, /子代理会话/);
  assert.match(text, /父会话定位第 4 轮/);
  const failed = describeJumpStatus(
    { ok: false, reason: "turn-not-rendered" },
    { targetTurn: 4, reason: null, meta: { origin: "subagent", target_session: "session-parent", turn_count: 10 } }
  );
  assert.match(failed, /会话历史还没加载完/);
});

test("locateTurn：宿主在滚动后把位置顶回去（锚定/分页重排）⇒ 重滚一次后成功（B-68）", async () => {
  const { doc, scroller } = makeScroller({ turns: [6] });
  const target = doc.querySelector(turnSelector(6));
  let stolen = false;
  // 第一次 settle 期间模拟宿主锚定：把 scrollTop 顶回 0（真实场景里表现为「点了没动」）
  const sleep = async () => {
    if (!stolen) {
      stolen = true;
      scroller.scrollTop = 0;
    }
  };
  const result = await locateTurn(6, { document: doc, sleep, now: () => 0 });
  assert.equal(result.ok, true);
  assert.equal(result.reason, "located");
  assert.equal(result.moved, true, "发生过真实位移");
  assert.equal(isVisibleInScroller(target, scroller), true, "被顶回去后重滚，最终仍在视口内");
});

test("locateTurn：目标本来就在视野内 ⇒ ok 且 moved=false（UI 会明说「该轮已在视野内」）", async () => {
  const { doc, scroller } = makeScroller({ turns: [2] });
  scroller.scrollTop = 0;
  const target = doc.querySelector(turnSelector(2));
  const result = await locateTurn(2, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, true);
  assert.equal(result.moved, true, "第一次仍会把它滚到居中（有位移）");
  // 再点一次：已在视野内且居中 ⇒ 不再产生位移
  const again = await locateTurn(2, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(again.ok, true);
  assert.equal(again.moved, false);
  assert.equal(isVisibleInScroller(target, scroller), true);
});

test("jumpToTurn：同会话指针不再调用 openSession（跨会话才打开会话，B-68）", async () => {
  const { doc } = makeScroller({ turns: [1] });
  const { doc: destination } = makeScroller({ turns: [1] });
  mountSession(doc, "session-other", destination);
  let opened = 0;
  const sameSession = await jumpToTurn(
    { sessionId: "session-same", currentSessionId: "session-same", turn: 1, openSession: () => { opened += 1; return true; } },
    { document: doc, sleep: async () => {}, now: () => 0 }
  );
  assert.equal(sameSession.ok, true);
  assert.equal(opened, 0, "同会话不打开会话");
  const crossSession = await jumpToTurn(
    { sessionId: "session-other", currentSessionId: "session-same", turn: 1, openSession: () => { opened += 1; return true; } },
    { document: doc, sleep: async () => {}, now: () => 0 }
  );
  assert.equal(crossSession.ok, true);
  assert.equal(opened, 1, "跨会话才打开会话");
});

test("describeJumpStatus：moved=false 时明说「该轮已在视野内」（B-68）", () => {
  const text = describeJumpStatus({ ok: true, turn: 12, moved: false }, { targetTurn: 12, reason: null, meta: null });
  assert.match(text, /已定位第 12 轮/);
  assert.match(text, /该轮已在视野内/);
  const moved = describeJumpStatus({ ok: true, turn: 12, moved: true }, { targetTurn: 12, reason: null, meta: null });
  assert.doesNotMatch(moved, /该轮已在视野内/);
});

test("breakFollowMode：向滚动容器派发一次 wheel 意图事件（B-71）", () => {
  const seen = [];
  const scroller = { dispatchEvent: (event) => { seen.push(event); return true; } };
  assert.equal(breakFollowMode(scroller), true);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].type, "wheel");
  assert.equal(breakFollowMode(null), false);
});

test("locateTurn：滚动前先打断 follow-tail（宿主在自动跟随时会把 scrollTop 拉回去，B-71）", async () => {
  const { doc, scroller } = makeScroller({ turns: [3] });
  const events = [];
  scroller.dispatchEvent = (event) => {
    events.push(event.type);
    return true;
  };
  const result = await locateTurn(3, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, true);
  assert.ok(events.includes("wheel"), "滚动前派发过 wheel 意图");
});

test("isFollowingTail：按宿主 data-chat-following-tail 判定（B-72）", () => {
  assert.equal(isFollowingTail({ querySelector: (s) => (s === "[data-chat-following-tail]" ? {} : null) }), true);
  assert.equal(isFollowingTail({ querySelector: () => null }), false);
  assert.equal(isFollowingTail(null), false);
});

test("isVisuallyHidden：隐形镜像（sr-only / 1x1）不算可见节点（B-74）", () => {
  const hidden = { className: "BpRApG_visuallyHidden", getBoundingClientRect: () => ({ width: 1, height: 1 }) };
  const tiny = { getBoundingClientRect: () => ({ width: 1, height: 1 }) };
  const normal = { getBoundingClientRect: () => ({ width: 354, height: 32 }) };
  assert.equal(isVisuallyHidden(hidden), true);
  assert.equal(isVisuallyHidden(tiny), true);
  assert.equal(isVisuallyHidden(normal), false);
  assert.equal(isVisuallyHidden(null), true);
});

test("findLiveChatScroller：跳过 sr-only 隐形镜像，选真正的聊天容器（B-74）", () => {
  const hidden = { className: "BpRApG_visuallyHidden", scrollHeight: 9000, clientHeight: 600, scrollTop: 0 };
  const real = { scrollHeight: 9000, clientHeight: 600, scrollTop: 100 };
  const target = { parentElement: real };
  const doc = {
    querySelector(selector) {
      return selector === "[data-conversation-scroll]" ? hidden : null;
    },
    querySelectorAll() {
      return [];
    },
    scrollingElement: null,
    documentElement: null
  };
  assert.equal(findLiveChatScroller(doc, target), real);
});

test("conversationScope：按会话 id 定位会话根（多面板时唯一正确对象，B-77）", () => {
  const root = { id: "rootB" };
  const doc = {
    querySelector(selector) {
      return selector === '[data-conversation-session="s2"]' ? root : null;
    }
  };
  assert.equal(conversationScope(doc, "s2"), root);
  assert.equal(conversationScope(doc, ""), null);
  assert.equal(conversationScope(null, "s2"), null);
});

test("locateTurn：多个会话面板同时挂载 ⇒ 只用当前会话的滚动体与目标（B-77）", async () => {
  const paneA = {
    scrollHeight: 9000,
    clientHeight: 0,
    scrollTop: 9000,
    getBoundingClientRect: () => ({ top: 0, bottom: 0, height: 0, left: 0, right: 800 })
  };
  const paneB = {
    scrollHeight: 9000,
    clientHeight: 600,
    scrollTop: 5000,
    getBoundingClientRect: () => ({ top: 0, bottom: 600, height: 600, left: 0, right: 800 })
  };
  const targetA = {
    getBoundingClientRect: () => ({ top: 0, bottom: 32, height: 32, width: 354 }),
    getClientRects: () => [{}],
    setAttribute() {},
    removeAttribute() {},
    getAttribute: () => null
  };
  const targetB = {
    getBoundingClientRect: () => ({ top: 1500 - paneB.scrollTop, bottom: 1532 - paneB.scrollTop, height: 32, width: 354 }),
    getClientRects: () => [{}],
    setAttribute() {},
    removeAttribute() {},
    getAttribute: () => null
  };
  const rootB = {
    querySelector(selector) {
      if (selector === "[data-conversation-scroll]") return paneB;
      return null;
    },
    querySelectorAll(selector) {
      if (selector.startsWith("[data-turn-tail")) return [targetB];
      return [];
    }
  };
  const doc = {
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: () => ({ id: "", textContent: "", setAttribute() {} }),
    querySelector(selector) {
      if (selector === '[data-conversation-session="s2"]') return rootB;
      if (selector === "[data-conversation-scroll]") return paneA;
      return null;
    },
    querySelectorAll(selector) {
      if (selector.startsWith("[data-turn-tail")) return [targetA];
      return [];
    }
  };
  paneB.ownerDocument = doc;
  const result = await locateTurn(13, {
    document: doc,
    conversationSessionId: "s2",
    sleep: async () => {},
    now: () => 0
  });
  assert.equal(result.ok, true);
  assert.ok(paneB.scrollTop < 5000, "滚的是当前会话的滚动体");
  assert.equal(paneA.scrollTop, 9000, "其它会话面板未被滚动");
});

test("locateTurn：优先用 data-chat-turn 行定位（尾巴节点在视口外也不影响，B-78）", async () => {
  const scroller = {
    scrollHeight: 9600,
    clientHeight: 600,
    scrollTop: 9000,
    getBoundingClientRect: () => ({ top: 0, bottom: 600, height: 600, left: 0, right: 800 })
  };
  // 尾巴节点被挂在视口下方（直接算会钳到 max ⇒ 不动）；行在视口上方（应被对齐）
  const tail = {
    getBoundingClientRect: () => ({ top: 900, bottom: 932, height: 32, width: 354 }),
    getClientRects: () => [{}],
    setAttribute() {},
    removeAttribute() {},
    getAttribute: () => null
  };
  const row = {
    getBoundingClientRect: () => ({ top: 2000 - scroller.scrollTop, bottom: 2200 - scroller.scrollTop, height: 200, width: 700 }),
    getClientRects: () => [{}],
    setAttribute() {},
    removeAttribute() {},
    getAttribute: () => null
  };
  const doc = {
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: () => ({ id: "", textContent: "", setAttribute() {} }),
    querySelector(selector) {
      if (selector === "[data-conversation-scroll]") return scroller;
      if (selector.startsWith("[data-turn-tail")) return tail;
      if (selector.startsWith("[data-chat-turn")) return row;
      return null;
    },
    querySelectorAll(selector) {
      if (selector.startsWith("[data-turn-tail")) return [tail];
      if (selector.startsWith("[data-chat-turn")) return [row];
      return [];
    }
  };
  scroller.ownerDocument = doc;
  const result = await locateTurn(13, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, true);
  assert.ok(scroller.scrollTop < 9000, "按行对齐后向上滚动了");
});

test("findLiveChatScroller：停在底部（scrollTop=max）的容器仍算活容器（B-75）", () => {
  const bottom = { scrollHeight: 9600, clientHeight: 600, scrollTop: 9000 };
  const doc = {
    querySelector(selector) {
      return selector === "[data-conversation-scroll]" ? bottom : null;
    },
    querySelectorAll() {
      return [];
    },
    scrollingElement: null,
    documentElement: null
  };
  assert.equal(findLiveChatScroller(doc, null), bottom);
});

test("locateTurn：从底部跳旧轮次 ⇒ 能向上滚到目标（B-75）", async () => {
  const scroller = {
    scrollHeight: 9600,
    clientHeight: 600,
    scrollTop: 9000,
    getBoundingClientRect: () => ({ top: 0, bottom: 600, height: 600, left: 0, right: 800 })
  };
  const target = {
    getBoundingClientRect: () => ({ top: 2000 - scroller.scrollTop, bottom: 2032 - scroller.scrollTop, height: 32, width: 354 }),
    getClientRects: () => [{}],
    attrs: {},
    getAttribute(name) {
      return this.attrs[name] ?? null;
    },
    setAttribute(name, value) {
      this.attrs[name] = value;
    },
    removeAttribute(name) {
      delete this.attrs[name];
    }
  };
  const doc = {
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: () => ({ id: "", textContent: "", setAttribute() {} }),
    querySelector(selector) {
      if (selector === "[data-conversation-scroll]") return scroller;
      if (selector.startsWith("[data-turn-tail")) return target;
      return null;
    },
    querySelectorAll(selector) {
      if (selector.startsWith("[data-turn-tail")) return [target];
      return [];
    }
  };
  scroller.ownerDocument = doc;
  const result = await locateTurn(13, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, true);
  assert.ok(scroller.scrollTop < 9000, "从底部向上滚动了");
  assert.equal(isVisibleInScroller(target, scroller), true);
});

test("locateTurn：同一轮命中隐形镜像与真实节点 ⇒ 滚真实节点（B-74）", async () => {
  const scroller = {
    scrollHeight: 9000,
    clientHeight: 600,
    scrollTop: 0,
    getBoundingClientRect: () => ({ top: 0, bottom: 600, height: 600, left: 0, right: 800 })
  };
  const mirror = {
    className: "BpRApG_visuallyHidden",
    getBoundingClientRect: () => ({ top: 0, bottom: 0, height: 0, width: 354 }),
    getClientRects: () => [],
    setAttribute() {},
    removeAttribute() {}
  };
  const real = {
    className: "",
    attrs: {},
    getBoundingClientRect: () => ({ top: 2000 - scroller.scrollTop, bottom: 2032 - scroller.scrollTop, height: 32, width: 354 }),
    getClientRects: () => [{}],
    getAttribute(name) {
      return this.attrs[name] ?? null;
    },
    setAttribute(name, value) {
      this.attrs[name] = value;
    },
    removeAttribute(name) {
      delete this.attrs[name];
    }
  };
  const doc = {
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: () => ({ id: "", textContent: "", setAttribute() {} }),
    querySelector(selector) {
      if (selector === "[data-conversation-scroll]") return scroller;
      if (selector.startsWith("[data-turn-tail")) return mirror;
      return null;
    },
    querySelectorAll(selector) {
      if (selector.startsWith("[data-turn-tail")) return [mirror, real];
      return [];
    }
  };
  scroller.ownerDocument = doc;
  const result = await locateTurn(13, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, true);
  assert.equal(result.via, "scroll");
  assert.equal(real.getAttribute?.("data-dsh-compass-flash"), "1");
  assert.ok(scroller.scrollTop > 0, "滚的是真实节点（按它的位置算）");
});

test("locateTurn：跟随时点完导航仍不可见 ⇒ turn-blocked 并带诊断（B-73）", async () => {
  const scroller = {
    scrollHeight: 5000,
    clientHeight: 500,
    scrollTop: 0,
    getBoundingClientRect: () => ({ top: 0, bottom: 500, height: 500, left: 0, right: 800 })
  };
  const target = {
    getBoundingClientRect: () => ({ top: 5400 - scroller.scrollTop, bottom: 5500 - scroller.scrollTop, height: 100, width: 300 }),
    getClientRects: () => [{}],
    setAttribute() {},
    removeAttribute() {}
  };
  const rail = {
    getAttribute: (name) => (name === "aria-label" ? "跳转到第 1 轮" : null),
    textContent: "",
    click() {}
  };
  const doc = {
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: () => ({ id: "", textContent: "", setAttribute() {} }),
    querySelector(selector) {
      if (selector === "[data-conversation-scroll]") return scroller;
      if (selector === "[data-chat-following-tail]") return {};
      if (selector.startsWith("[data-turn-tail")) return target;
      return null;
    },
    querySelectorAll(selector) {
      if (selector === "button") return [rail];
      return [];
    }
  };
  scroller.ownerDocument = doc;
  const result = await locateTurn(1, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, false);
  assert.ok(["turn-blocked", "scroll-failed", "turn-nav-missing"].includes(result.reason), `unexpected reason: ${result.reason}`);
  assert.equal(result.diag.rail, "有");
  assert.ok(result.diag.host, "内部保留宿主加载状态");
  const text = describeJumpStatus(result, { targetTurn: 1, reason: null, meta: null });
  assert.doesNotMatch(text, /诊断：/, "UI 文案不再带诊断串（B-84）");
});

test("locateTurn：跟随底部时优先走宿主轮次导航并验收，不再自己滚（B-72）", async () => {
  const scroller = {
    scrollHeight: 5000,
    clientHeight: 500,
    scrollTop: 0,
    getBoundingClientRect: () => ({ top: 0, bottom: 500, height: 500, left: 0, right: 800 })
  };
  const target = {
    getBoundingClientRect: () => ({ top: 400 - scroller.scrollTop, bottom: 500 - scroller.scrollTop, height: 100, width: 300 }),
    getClientRects: () => [{}],
    setAttribute() {},
    removeAttribute() {}
  };
  let railClicks = 0;
  const rail = {
    getAttribute: (name) => (name === "aria-label" ? "跳转到第 1 轮" : null),
    textContent: "",
    click() {
      railClicks += 1;
      scroller.scrollTop = 50; // 宿主落位：目标进入视口（顶部对齐附近）
    }
  };
  const doc = {
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: () => ({ id: "", textContent: "", setAttribute() {} }),
    querySelector(selector) {
      if (selector === "[data-conversation-scroll]") return scroller;
      if (selector === "[data-chat-following-tail]") return {};
      if (selector.startsWith("[data-turn-tail")) return target;
      return null;
    },
    querySelectorAll(selector) {
      if (selector === "button") return [rail];
      return [];
    }
  };
  scroller.ownerDocument = doc;
  const result = await locateTurn(1, { document: doc, sleep: async () => {}, now: () => 0 });
  assert.equal(result.ok, true);
  assert.equal(result.via, "rail");
  assert.equal(railClicks, 1);
  assert.equal(scroller.scrollTop, 50, "没有再自己滚（否则会被拉回或滚过目标）");
});

test("forceRemeasure：临时改 1px padding 再还原（B-80）", () => {
  const scroller = { style: { paddingBottom: "" } };
  const doc = { defaultView: { requestAnimationFrame: (fn) => { fn(); return 1; } } };
  assert.equal(forceRemeasure(scroller, doc), true);
  assert.equal(scroller.style.paddingBottom, "", "rAF 同步执行时立刻还原");
  assert.equal(forceRemeasure({}, doc), false, "没有 style 时降级返回 false");
});





