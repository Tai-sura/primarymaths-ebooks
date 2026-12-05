import { mountGraphic } from "../book.js";
import { getLastPane, promoteDrawerToFullpage, makeFullpageIconButton } from "./widget-fullpage.js";

/**
 * The shared graphic drawer, opened from anywhere that can name a widgets.js
 * graphic: a question's own chart button (app.js) or a printed panel's media
 * entry (`book.json` media `"widget"`, media.js).
 */
let drawerReady = false;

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
    promoteDrawerToFullpage(getLastPane());
  });
  const close = document.getElementById("graphic-close");
  if (close) head.insertBefore(btn, close);
  else head.append(btn);
  drawerReady = true;
}

export function openGraphicPanel(id, title) {
  ensureDrawerChrome();
  const drawer = document.getElementById("graphic");
  document.getElementById("graphic-title").textContent = title;
  mountGraphic(id, document.getElementById("graphic-body"));
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("drawer-open");
}
