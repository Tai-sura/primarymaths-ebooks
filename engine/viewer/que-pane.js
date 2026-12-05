/* Left study pane: QUE bitmaps + media/widgets only — never answer overlays. */
import { pageImage } from "../book.js";
import { addMedia } from "./media.js";
import { addInfographics } from "../infographic/infographic.js";
import { addEmbeds } from "./embed.js";
import { END_PAGES, mountEndPage } from "./endpages.js";
import { buildQueTools } from "./answers.js";

const PAGE_W = 595.32;
const PAGE_H = 841.92;
const GAP = 22;

function makeCanvases() {
  const hl = document.createElement("canvas");
  hl.dataset.layer = "hl";
  hl.className = "hl";
  const pen = document.createElement("canvas");
  pen.dataset.layer = "ink";
  pen.className = "ink";
  return [hl, pen];
}

function makeSheet(key, n, thumb, height = PAGE_H) {
  const sheet = document.createElement("article");
  sheet.className = "sheet";
  sheet.dataset.key = key;
  sheet.dataset.page = String(n);
  if (thumb) sheet.dataset.thumb = thumb;
  sheet.style.width = `${PAGE_W}px`;
  sheet.style.height = `${height}px`;
  return sheet;
}

function pageBackground(src) {
  const img = document.createElement("img");
  img.className = "bg";
  img.alt = "";
  img.draggable = false;
  img.src = src;
  return img;
}

/**
 * @param {{ viewport: HTMLElement, world: HTMLElement, ink: ReturnType<import("../ink/ink.js").createInk>, onActivate?: () => void }} opts
 */
export function createQuePane({ viewport, world, ink, onActivate }) {
  const view = { scale: 1, tx: 12, ty: 12, worldH: PAGE_H, currentKey: "p1" };
  let layoutData = null;
  let transformTimer = 0;

  function sheets() {
    return [...world.querySelectorAll(".sheet")];
  }

  function layoutWorld() {
    let y = 0;
    for (const sheet of sheets()) {
      sheet.style.top = `${y}px`;
      y += sheet.offsetHeight + GAP;
    }
    view.worldH = Math.max(PAGE_H, y - GAP);
    world.style.width = `${PAGE_W}px`;
    world.style.height = `${view.worldH}px`;
  }

  function clampView() {
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const ww = PAGE_W * view.scale;
    const wh = view.worldH * view.scale;
    const mx = 40;
    const loX = Math.min(mx, vw - ww - mx);
    const hiX = Math.max(mx, vw - ww - mx);
    view.tx = Math.min(hiX, Math.max(loX, view.tx));
    const loY = Math.min(16, vh - wh - 60);
    view.ty = Math.min(16 + vh * 0.25, Math.max(loY, view.ty));
  }

  function applyTransform() {
    clampView();
    world.style.transform = `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`;
    if (ink.selectionCount()) ink.syncSelection();
    if (transformTimer) return;
    transformTimer = setTimeout(() => {
      transformTimer = 0;
      ink.refresh();
    }, 80);
  }

  function fitWidth() {
    if (viewport.clientWidth < 8) return;
    const keyTop = sheets().find((s) => s.dataset.key === view.currentKey) || sheets()[0];
    const avail = Math.max(40, viewport.clientWidth - 32);
    const before = keyTop ? (parseFloat(keyTop.style.top) || 0) : 0;
    const offset = keyTop ? (-view.ty / view.scale) - before : 0;
    view.scale = Math.min(1.8, Math.max(0.3, avail / PAGE_W));
    view.tx = 16 + (avail - PAGE_W * view.scale) / 2;
    view.ty = 16 - (before + Math.max(0, offset)) * view.scale;
    applyTransform();
  }

  /** Re-fit to the new pane width without jumping page: keep the world point under the viewport centre. */
  function refitPreserveView() {
    if (viewport.clientWidth < 8) return;
    const cx = viewport.clientWidth / 2;
    const cy = viewport.clientHeight / 2;
    const worldX = (cx - view.tx) / view.scale;
    const worldY = (cy - view.ty) / view.scale;
    const avail = Math.max(40, viewport.clientWidth - 32);
    view.scale = Math.min(1.8, Math.max(0.3, avail / PAGE_W));
    view.tx = cx - worldX * view.scale;
    view.ty = cy - worldY * view.scale;
    applyTransform();
    updateCurrentKey();
  }

  function zoomAt(cx, cy, factor) {
    const next = Math.min(4, Math.max(0.3, view.scale * factor));
    const k = next / view.scale;
    view.tx = cx - (cx - view.tx) * k;
    view.ty = cy - (cy - view.ty) * k;
    view.scale = next;
    applyTransform();
  }

  function build(layout) {
    layoutData = layout;
    world.replaceChildren();
    for (const page of layout.pages) {
      const sheet = makeSheet(`p${page.page}`, page.page, pageImage(page.page), page.height || PAGE_H);
      const overlay = document.createElement("div");
      overlay.className = "overlay";
      // No answer overlays: keep widgets / graphic / guide only.
      buildQueTools(page, overlay);
      addMedia(page.page, overlay);
      addInfographics(page, overlay);
      addEmbeds(page, overlay);
      ink.setText(sheet.dataset.key, page.text);
      sheet.append(pageBackground(pageImage(page.page)), overlay, ...makeCanvases());
      world.append(sheet);
    }
    END_PAGES.forEach((item, i) => {
      const sheet = makeSheet(item.sheetKey, layout.pages.length + i + 1, item.src, item.height);
      sheet.dataset.label = item.label || item.key;
      const overlay = document.createElement("div");
      overlay.className = "overlay";
      if (item.deck) {
        sheet.classList.add("deck");
        sheet.dataset.noInk = "";
      }
      mountEndPage(item, overlay);
      ink.setText(sheet.dataset.key, []);
      sheet.append(...(item.src ? [pageBackground(item.src)] : []), overlay, ...makeCanvases());
      world.append(sheet);
    });
    layoutWorld();
    applyTransform();
    ink.redrawAll();
  }

  function syncToKey(key) {
    const sheet = world.querySelector(`.sheet[data-key="${key}"]`);
    if (!sheet) return;
    view.currentKey = key;
    view.ty = 16 - (parseFloat(sheet.style.top) || 0) * view.scale;
    applyTransform();
  }

  function updateCurrentKey() {
    const mid = (viewport.clientHeight / 2 - view.ty) / view.scale;
    let best = null;
    let bestDist = Infinity;
    for (const sheet of sheets()) {
      const top = parseFloat(sheet.style.top) || 0;
      const dist = Math.abs(top + sheet.offsetHeight / 2 - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = sheet;
      }
    }
    if (best) view.currentKey = best.dataset.key;
    return view.currentKey;
  }

  function bindGestures() {
    let drag = null;
    let pinch = null;
    const touches = new Map();

    const activate = () => { onActivate?.(); };

    viewport.addEventListener("pointerdown", (event) => {
      activate();
      if (event.target.closest("button, input, a, select, textarea, label, .toolbar, .topbar, .thumb, .media-play, .media-widget")) return;
      if (event.pointerType === "touch") {
        touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (touches.size === 1) {
          drag = { id: event.pointerId, x: event.clientX, y: event.clientY, tx: view.tx, ty: view.ty, moved: false };
        }
        if (touches.size === 2) {
          const [a, b] = [...touches.values()];
          pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          drag = null;
        }
        return;
      }
      // Read mode pans; drawing tools leave pan to ink.
      if (ink.getTool().type === "read" || event.button === 1) {
        if (event.button === 1) event.preventDefault();
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, tx: view.tx, ty: view.ty, moved: false };
        document.body.classList.add("dragging");
      }
    });

    window.addEventListener("pointermove", (event) => {
      if (touches.has(event.pointerId)) touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch && touches.size >= 2) {
        const [a, b] = [...touches.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        view.tx += mx - pinch.x;
        view.ty += my - pinch.y;
        const rect = viewport.getBoundingClientRect();
        zoomAt(mx - rect.left, my - rect.top, dist / pinch.dist);
        pinch = { dist, x: mx, y: my };
        return;
      }
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 6) drag.moved = true;
      if (!drag.moved) return;
      view.tx = drag.tx + dx;
      view.ty = drag.ty + dy;
      applyTransform();
    });

    const end = (event) => {
      touches.delete(event.pointerId);
      if (touches.size < 2) pinch = null;
      if (!drag || drag.id !== event.pointerId) return;
      document.body.classList.remove("dragging");
      drag = null;
      updateCurrentKey();
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);

    viewport.addEventListener("wheel", (event) => {
      activate();
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        const rect = viewport.getBoundingClientRect();
        zoomAt(event.clientX - rect.left, event.clientY - rect.top, Math.exp(-event.deltaY * 0.004));
        return;
      }
      const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? viewport.clientHeight : 1;
      const dx = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      const dy = event.shiftKey && !event.deltaX ? 0 : event.deltaY;
      view.tx -= dx * unit;
      view.ty -= dy * unit;
      applyTransform();
      updateCurrentKey();
    }, { passive: false });

    // Media / widget clicks: handled once by app.js bindQueTools → toggleMedia.
    // Do not dual-bind on worldQue — a second toggle play→pause cancelled left media.
  }

  return {
    build,
    layoutWorld,
    fitWidth,
    refitPreserveView,
    applyTransform,
    syncToKey,
    updateCurrentKey,
    bindGestures,
    view,
    sheets,
    zoomAt,
    get currentKey() { return view.currentKey; },
  };
}
