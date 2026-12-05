import { mountGraphic } from "../book.js";
import { getLastPane, promoteDrawerToFullpage, makeFullpageIconButton, setLastPane } from "./widget-fullpage.js";

/**
 * The shared graphic drawer, opened from anywhere that can name a widgets.js
 * graphic: a question's own chart button (app.js) or a printed panel's media
 * entry (`book.json` media `"widget"`, media.js).
 *
 * Default (non-fullpage) open is pane-scoped: the drawer is reparented into the
 * originating study pane (`#viewport-que` / `#viewport`) so its box stays inside
 * that page's rectangle (EBO-8). 「全頁顯示」 still promotes to pane fullpage.
 */
let drawerReady = false;
let afterMount = null;

/** Hook for the reader to attach widget ink (`w:<id>`) after each mount. */
export function setGraphicAfterMount(fn) {
  afterMount = fn;
}

function ensureDrawerChrome() {
  if (drawerReady) return;
  const head = document.querySelector("#graphic > header");
  if (!head) {
    drawerReady = true;
    return;
  }
  if (head.querySelector("[data-act='fullpage-drawer']")) {
    drawerReady = true;
    return;
  }
  // Unified position: top-right of widget chrome, immediately before Close.
  const btn = makeFullpageIconButton({
    className: "widget-fp-btn widget-fp-btn--inwidget",
    dataset: { act: "fullpage-drawer" },
    title: "全頁顯示",
  });
  btn.addEventListener("click", (event) => {
    event.stopPropagation();
    const drawer = document.getElementById("graphic");
    const pane = drawer?.dataset.pane || getLastPane();
    promoteDrawerToFullpage(pane);
  });
  const close = document.getElementById("graphic-close");
  if (close) head.insertBefore(btn, close);
  else head.append(btn);
  drawerReady = true;
}

/**
 * Resolve which study pane should host the drawer. Prefer an explicit pane, then
 * lastPane, then whichever pane is currently visible.
 * @param {"que"|"ans"|null|undefined} pane
 * @returns {{ side: "que"|"ans", host: HTMLElement|null }}
 */
function resolvePaneHost(pane) {
  let side = pane === "que" || pane === "ans" ? pane : getLastPane();
  if (side !== "que" && side !== "ans") side = "ans";
  const pick = (s) => document.getElementById(s === "que" ? "viewport-que" : "viewport");
  let host = pick(side);
  if (host) {
    try {
      if (getComputedStyle(host).display !== "none") return { side, host };
    } catch {
      return { side, host };
    }
  }
  for (const s of ["ans", "que"]) {
    const h = pick(s);
    if (!h) continue;
    try {
      if (getComputedStyle(h).display === "none") continue;
    } catch {
      /* keep */
    }
    return { side: s, host: h };
  }
  return { side, host: host || pick("ans") };
}

/**
 * Reparent #graphic into the originating pane and mark it pane-scoped.
 * Absolute positioning (see styles) keeps the open box inside that pane.
 */
export function placeDrawerInPane(pane) {
  const drawer = document.getElementById("graphic");
  if (!drawer) return null;
  const { side, host } = resolvePaneHost(pane);
  if (!host) return null;
  drawer.dataset.pane = side;
  drawer.classList.add("drawer-in-pane");
  drawer.classList.toggle("drawer-in-que", side === "que");
  drawer.classList.toggle("drawer-in-ans", side === "ans");
  if (drawer.parentElement !== host) host.appendChild(drawer);
  setLastPane(side);
  return side;
}

/**
 * @param {string} id widgets.js graphic id
 * @param {string} title header label
 * @param {"que"|"ans"|null|undefined} pane originating study pane
 */
export function openGraphicPanel(id, title, pane) {
  ensureDrawerChrome();
  const side = placeDrawerInPane(pane);
  const drawer = document.getElementById("graphic");
  const body = document.getElementById("graphic-body");
  document.getElementById("graphic-title").textContent = title;
  mountGraphic(id, body);
  afterMount?.(body, id, "drawer");
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  if (side) drawer.dataset.pane = side;
  document.body.classList.add("drawer-open");
}
