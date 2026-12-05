/**
 * A straight edge for the maths reader's ink layer (v1).
 *
 * It is deliberately NOT a measuring instrument: the bar carries tick marks but no
 * numbers, because the page's scale changes with the device and a printed length would
 * be a lie. What it does is make a straight line easy: while it is visible, a pen or
 * highlighter point within SNAP_PX of one of its two long edges is projected onto that
 * edge, so a shaky stroke comes out straight.
 *
 * Interaction follows OneNote rather than a two-finger gesture (a two-finger rotate
 * fights the reader's own pinch-zoom): drag the grip to move it, drag the knob at the
 * right end to turn it, and the angle snaps to 15 deg steps near a multiple.
 */
export const RULER_LEN = 420;      // page units (the page is 595.32 pt wide)
export const RULER_H = 34;
export const SNAP_PX = 18;         // perpendicular distance that snaps, page units
export const ANGLE_STEP = 15;      // degrees
export const ANGLE_SNAP = 4;       // within this many degrees of a step, snap to it
export const INK_OFFSET = 2;       // page units: the snapped line sits just outside the edge

const STEP = (ANGLE_STEP * Math.PI) / 180;
const SNAP = (ANGLE_SNAP * Math.PI) / 180;

/** Round an angle (radians) to the nearest ANGLE_STEP when it is close enough. */
export function snapAngle(angle) {
  const step = Math.round(angle / STEP) * STEP;
  return Math.abs(angle - step) <= SNAP ? step : angle;
}

/** Local page coordinates of a point relative to the ruler's centre, +x along the bar. */
export function toLocal(point, ruler) {
  const dx = point.x - ruler.cx;
  const dy = point.y - ruler.cy;
  const c = Math.cos(ruler.angle);
  const s = Math.sin(ruler.angle);
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}

/** Back to page coordinates. */
export function toPage(local, ruler) {
  const c = Math.cos(ruler.angle);
  const s = Math.sin(ruler.angle);
  return { x: ruler.cx + local.x * c - local.y * s, y: ruler.cy + local.x * s + local.y * c };
}

/**
 * Project a page point onto the nearer long edge, or return null when it is too far
 * away or beyond the ends of the bar.
 */
export function snapToEdge(point, ruler) {
  const local = toLocal(point, ruler);
  if (Math.abs(local.x) > RULER_LEN / 2 + 4) return null;
  const half = RULER_H / 2;
  const side = local.y >= 0 ? 1 : -1;
  if (Math.abs(local.y - side * half) > SNAP_PX) return null;
  /* The ink lands just outside the edge, as it does with a real ruler: on the edge
     itself the line hides under the translucent bar. */
  return toPage({ x: local.x, y: side * (half + INK_OFFSET) }, ruler);
}

function el(tag, cls) {
  const node = document.createElement(tag);
  node.className = cls;
  return node;
}

/**
 * Build the ruler inside one sheet. `onChange` is called after every move/rotate so the
 * caller can redraw if it needs to (the ink layer does not).
 */
export function createRuler(sheet, onChange = () => {}) {
  const box = el("div", "ink-ruler");
  box.hidden = true;
  const body = el("div", "ink-ruler-body");
  const grip = el("i", "ink-ruler-grip");
  const knob = el("i", "ink-ruler-knob");
  const label = el("i", "ink-ruler-label");
  body.append(grip, knob, label);
  box.append(body);
  sheet.append(box);

  const state = {
    cx: sheet.offsetWidth / 2,
    cy: sheet.offsetHeight * 0.45,
    angle: 0,
    on: false,
  };

  const scaleOf = () => {
    const rect = sheet.getBoundingClientRect();
    return rect.width / sheet.offsetWidth || 1;
  };
  const pagePoint = (event) => {
    const rect = sheet.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * sheet.offsetWidth,
      y: ((event.clientY - rect.top) / rect.height) * sheet.offsetHeight,
    };
  };
  const paint = () => {
    box.hidden = !state.on;
    box.style.width = `${RULER_LEN}px`;
    box.style.height = `${RULER_H}px`;
    box.style.transform = `translate(${state.cx - RULER_LEN / 2}px, ${state.cy - RULER_H / 2}px) rotate(${state.angle}rad)`;
    const deg = Math.round((state.angle * 180) / Math.PI) % 360;
    label.textContent = `${deg < 0 ? deg + 360 : deg}\u00B0`;
    onChange(state);
  };

  let drag = null;
  const down = (mode) => (event) => {
    event.preventDefault();
    event.stopPropagation();
    drag = { mode, start: pagePoint(event), cx: state.cx, cy: state.cy };
    if (mode === "turn") {
      const p = pagePoint(event);
      drag.centre = { x: state.cx, y: state.cy };
      drag.offset = Math.atan2(p.y - state.cy, p.x - state.cx) - state.angle;
    }
    const target = event.currentTarget;
    target.setPointerCapture?.(event.pointerId);
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up, { once: true });
    target.addEventListener("pointercancel", up, { once: true });
    box.classList.add("busy");
  };
  const move = (event) => {
    if (!drag) return;
    event.preventDefault();
    const p = pagePoint(event);
    if (drag.mode === "move") {
      state.cx = drag.cx + (p.x - drag.start.x);
      state.cy = drag.cy + (p.y - drag.start.y);
      const padX = 28;
      const half = RULER_LEN / 2;
      const minX = half;
      const maxX = Math.max(minX, sheet.offsetWidth - half - padX);
      const minY = RULER_H / 2;
      const maxY = Math.max(minY, sheet.offsetHeight - RULER_H / 2);
      state.cx = Math.min(maxX, Math.max(minX, state.cx));
      state.cy = Math.min(maxY, Math.max(minY, state.cy));
    } else {
      const raw = Math.atan2(p.y - drag.centre.y, p.x - drag.centre.x) - drag.offset;
      state.angle = snapAngle(raw);
    }
    paint();
  };
  const up = () => {
    drag = null;
    box.classList.remove("busy");
  };

  grip.addEventListener("pointerdown", down("move"));
  knob.addEventListener("pointerdown", down("turn"));

  paint();
  box.hidden = true;

  return {
    show(on = true) {
      state.on = on;
      paint();
      return state.on;
    },
    toggle() {
      return this.show(!state.on);
    },
    on: () => state.on,
    state,
    snap: (point) => (state.on ? snapToEdge(point, state) : null),
    /** Keep bar + end knob inside the sheet (drawer-body overflow:auto clips otherwise). */
    clamp() {
      const padX = 28; // .ink-ruler-knob hangs ~27px past the bar end
      const half = RULER_LEN / 2;
      const minX = half;
      const maxX = Math.max(minX, sheet.offsetWidth - half - padX);
      const minY = RULER_H / 2;
      const maxY = Math.max(minY, sheet.offsetHeight - RULER_H / 2);
      state.cx = Math.min(maxX, Math.max(minX, state.cx));
      state.cy = Math.min(maxY, Math.max(minY, state.cy));
      paint();
    },
    destroy() {
      box.remove();
    },
  };
}
