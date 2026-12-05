/**
 * Pane-scoped 「全頁顯示」 for interactive widgets (graphics, guides, embeds).
 * Left (QUE) and right (ANS) layers are independent; neither covers the top bar
 * or the other pane.
 */
import { mountGraphic, hasGraphic, hasGuide, GUIDE_BY_ID, BOOK_DIR } from "../book.js";

const layers = { que: null, ans: null };
let lastPane = "ans";
let lastOpened = null;
let afterMount = null;

/** Hook for the reader to attach widget ink after each pane-fullpage mount. */
export function setPaneFullpageAfterMount(fn) {
  afterMount = fn;
}

/** Maximize / full-pane icon (corners expand). Same glyph in every widget header. */
export const FULLPAGE_ICON = `<svg class="widget-fp-icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 3l4.5 4.5M17 3l-4.5 4.5M3 17l4.5-4.5M17 17l-4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;

/**
 * Build the in-widget 「全頁顯示」 icon button (no visible Chinese on the face).
 * Tooltip + aria-label stay 「全頁顯示」.
 */
export function makeFullpageIconButton({ className = "widget-fp-btn", dataset = {}, title = "全頁顯示" } = {}) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = className;
  btn.title = title;
  btn.setAttribute("aria-label", "全頁顯示");
  btn.innerHTML = FULLPAGE_ICON;
  for (const [k, v] of Object.entries(dataset)) btn.dataset[k] = v;
  return btn;
}

/** @deprecated page chips removed — kept only if a caller still builds HTML strings for headers */
export function fullpageButton(id) {
  return `<button type="button" class="widget-fp-btn" data-act="fullpage" data-q="${id}" title="全頁顯示" aria-label="全頁顯示">${FULLPAGE_ICON}</button>`;
}

export function rememberPaneFromEvent(event) {
  const pane = paneOf(event?.target);
  if (pane) lastPane = pane;
  return lastPane;
}

export function paneOf(node) {
  if (!node || !node.closest) return null;
  if (node.closest("#viewport-que, .pane-que")) return "que";
  if (node.closest("#viewport, .pane-ans")) return "ans";
  return null;
}

function ensureLayer(pane) {
  if (layers[pane]) return layers[pane];
  const host = document.getElementById(pane === "que" ? "viewport-que" : "viewport");
  if (!host) return null;
  const el = document.createElement("div");
  el.className = "pane-fp";
  el.id = `pane-fp-${pane}`;
  el.hidden = true;
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `
    <header class="pane-fp-head">
      <strong class="pane-fp-title"></strong>
      <button type="button" class="pane-fp-exit" title="退出全頁 (Esc)">退出全頁</button>
    </header>
    <div class="pane-fp-body"></div>`;
  el.querySelector(".pane-fp-exit").addEventListener("click", (event) => {
    event.stopPropagation();
    closePaneFullpage(pane);
  });
  for (const type of ["pointerdown", "pointermove", "wheel", "touchstart", "touchmove"]) {
    el.addEventListener(type, (event) => event.stopPropagation(), { passive: false });
  }
  host.append(el);
  layers[pane] = el;
  return el;
}

export function isPaneFullpageOpen(pane = null) {
  if (pane) return Boolean(layers[pane] && !layers[pane].hidden);
  return ["que", "ans"].some((p) => isPaneFullpageOpen(p));
}

export function closePaneFullpage(pane) {
  const el = layers[pane];
  if (!el || el.hidden) return;
  el.hidden = true;
  el.setAttribute("aria-hidden", "true");
  el.classList.remove("open");
  const body = el.querySelector(".pane-fp-body");
  body.querySelectorAll("video, audio").forEach((m) => {
    try {
      m.pause();
      m.removeAttribute("src");
      m.load?.();
    } catch {
      /* ignore */
    }
  });
  body.replaceChildren();
  el.querySelector(".pane-fp-title").textContent = "";
  if (lastOpened === pane) lastOpened = null;
  syncBodyClass();
}

export function closeAllPaneFullpage() {
  closePaneFullpage("que");
  closePaneFullpage("ans");
}

function syncBodyClass() {
  document.body.classList.toggle("pane-fp-open", isPaneFullpageOpen());
}

/**
 * Open a widget filling one study pane.
 * @param {"que"|"ans"} pane
 * @param {{ title: string, mount: (body: HTMLElement) => void }} opts
 */
export function openPaneFullpage(pane, { title, mount }) {
  const side = pane === "que" || pane === "ans" ? pane : lastPane;
  const el = ensureLayer(side);
  if (!el) return;
  closePaneFullpage(side);
  el.querySelector(".pane-fp-title").textContent = title || "全頁顯示";
  const body = el.querySelector(".pane-fp-body");
  body.replaceChildren();
  mount(body);
  const wid = body.dataset.widgetId || body.querySelector(":scope > .sheet-widget")?.dataset.key?.slice(2);
  if (wid) afterMount?.(body, wid, "pane");
  el.hidden = false;
  el.setAttribute("aria-hidden", "false");
  el.classList.add("open");
  lastOpened = side;
  lastPane = side;
  syncBodyClass();
  el.querySelector(".pane-fp-exit")?.focus({ preventScroll: true });
}

export function openGuideInPane(id, label, pane) {
  const guide = GUIDE_BY_ID[id];
  if (!guide) return false;
  openPaneFullpage(pane || lastPane, {
    title: `${label}: 解題指引（全頁）`,
    mount: (body) => {
      const video = document.createElement("video");
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.controls = true;
      video.preload = "auto";
      video.poster = BOOK_DIR + guide.poster;
      video.src = BOOK_DIR + guide.src;
      video.className = "pane-fp-video";
      body.append(video);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        video.play().catch(() => {});
      }
    },
  });
  return true;
}

export function openGraphicInPane(id, label, pane) {
  if (!hasGraphic(id)) return false;
  openPaneFullpage(pane || lastPane, {
    title: `${label}: 互動圖（全頁）`,
    mount: (body) => {
      mountGraphic(id, body);
      body.dataset.widgetId = id;
    },
  });
  return true;
}

export function openMediaWidgetFullpage(widgetId, title, pane) {
  openPaneFullpage(pane || lastPane, {
    title: `${title || "互動圖"}（全頁）`,
    mount: (body) => {
      mountGraphic(widgetId, body);
      body.dataset.widgetId = widgetId;
    },
  });
}

export function openEmbedInPane(src, title, sub, pane) {
  openPaneFullpage(pane || lastPane, {
    title: `${title || "互動示範"}（全頁）`,
    mount: (body) => {
      if (sub) {
        const s = document.createElement("div");
        s.className = "pane-fp-sub";
        s.textContent = sub;
        body.append(s);
      }
      const iframe = document.createElement("iframe");
      iframe.title = title || "Interactive explainer";
      iframe.setAttribute("allow", "fullscreen");
      iframe.src = new URL(src, document.baseURI).href;
      iframe.className = "pane-fp-frame";
      const loading = document.createElement("div");
      loading.className = "embed-loading";
      loading.textContent = "載入互動示範…";
      iframe.addEventListener("load", () => loading.remove());
      body.append(iframe, loading);
    },
  });
}

/** Move an already-open graphic drawer into pane fullpage. */
export function promoteDrawerToFullpage(pane) {
  const drawer = document.getElementById("graphic");
  const title = document.getElementById("graphic-title")?.textContent || "互動圖";
  const srcBody = document.getElementById("graphic-body");
  if (!drawer?.classList.contains("open") || !srcBody) return;
  const wid = srcBody.dataset.widgetId
    || srcBody.querySelector(":scope > .sheet-widget")?.dataset.key?.slice(2)
    || "";
  const kids = [...srcBody.childNodes];
  const side = pane === "que" || pane === "ans"
    ? pane
    : (drawer.dataset.pane === "que" || drawer.dataset.pane === "ans" ? drawer.dataset.pane : lastPane);
  openPaneFullpage(side, {
    title: `${title}（全頁）`,
    mount: (body) => {
      for (const n of kids) body.append(n);
      if (wid) body.dataset.widgetId = wid;
    },
  });
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("drawer-open");
  srcBody.replaceChildren();
  delete srcBody.dataset.widgetId;
}

export function getLastPane() {
  return lastPane;
}

export function setLastPane(pane) {
  if (pane === "que" || pane === "ans") lastPane = pane;
}

export { hasGraphic, hasGuide };

document.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Escape") return;
    if (!isPaneFullpageOpen()) return;
    event.preventDefault();
    event.stopPropagation();
    if (lastOpened && isPaneFullpageOpen(lastOpened)) closePaneFullpage(lastOpened);
    else if (isPaneFullpageOpen("ans")) closePaneFullpage("ans");
    else closePaneFullpage("que");
  },
  true
);
