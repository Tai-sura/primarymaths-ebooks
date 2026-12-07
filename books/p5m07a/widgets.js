/**
 * Interactive graphics for P5 Maths 07 Circles (A), opened from a question's
 * graphic button. House rules: docs/03-authoring-style.md §5.
 *
 * Six pictures, each attached to the questions that ask the same thing:
 *   circleParts      q1  q2          Center / Circumference / Radius / Diameter,
 *                                    named the way the concept page names them
 *   radiusDiameter   q10 q13         d = 2r, r = d ÷ 2
 *   orQrIdentify     q11             name OR / QR, then OR = QR ÷ 2 (print p03 lock)
 *   sixCircles       q18–q23         the printed six-circle figure (A–F) redrawn to
 *                                    scale; one circle is coloured and dashed per question
 *   lineOrDiameter   (concept demo)  a line through the center is a diameter;
 *                                    any other line across the circle is just a line segment
 *   beAcTrueFalse    q12             stepped ✓/✗; geometry locked to print p04
 *   ayNotDiameter    q34             print p06 v248: CB depth 0.50R (B=30°); Y on chord
 *   circlesInRow     q36 hw12        n equal circles in a row (q36 overlap: AB = 5r)
 *   overlapCircles   q40             two circles through each other's centers: PQ = 3r
 *   q24RectStack     q24             rect + large right + two small stacked left (p05)
 *   q35TwinRect      q35             two equal circles in a rectangle (p06)
 *   q38FgNotRadius   q38             G centre; F on EB ⇒ FG not a radius (p07)
 *   q43ThreeTangent  q43             three equal tangent circles; △ABC peri → diameter
 *   q44BCXY          q44             large/small circles; BCXY rectangle (p08)
 *   q45NestedHalve   q45             nested A⊃B⊃C left-aligned; diameter halves (p09)
 *
 * Every straight line across a circle is a line segment here; only the one through the center
 * is a diameter. (The course does not use the older word for the others.)
 *
 * The printed page is never touched: the engine only draws a small graphic
 * button beside a question whose id is registered here.
 */

import { C, S, T, H, fmt, marker, scene, clear, slider, readout, question, buttonRow } from "../../engine/widgets/kit.js";

const CM_R = 5;          // the radius our pictures show, in centimetres
const DEG = Math.PI / 180;

/** A circle with O at (cx, cy) and the given radius in scene units. */
function circle(svg, cx, cy, R, tint = C.blueSoft) {
  S("circle", { cx, cy, r: R, fill: tint, stroke: C.ink, "stroke-width": 2 }, svg);
}

function dot(svg, x, y, color = C.ink) {
  S("circle", { cx: x, cy: y, r: 4, fill: color, stroke: "#fff", "stroke-width": 1.5 }, svg);
}

/** A label on the picture: 15 px, bold, in the colour of the part it names. */
function lab(svg, x, y, text, color = C.ink) {
  T(svg, x, y, text, { class: "g-lab", "font-size": 15, "font-weight": 700, fill: color });
}

function seg(svg, x1, y1, x2, y2, color, { dash = "", width = 2.5, arrow = false } = {}) {
  S("line", {
    x1, y1, x2, y2,
    stroke: color,
    "stroke-width": width,
    "stroke-dasharray": dash,
    "marker-end": arrow ? `url(#arr${color === C.green ? "Green" : color === C.red ? "Red" : color === C.amber ? "Amber" : "Ink"}-${svg.dataset.uid})` : "",
  }, svg);
}

/** 逐步揭示：上一步／下一步／播放，加「第 n / N 步」。每格畫什麼由 widget 自己決定。 */
function stepBar(max, onChange) {
  let step = 0, timer = 0;
  const label = H("span", { style: "align-self:center;color:#8a8f98;font-size:13px" });
  const prev = H("button", { type: "button", onclick: () => go(step - 1) }, ["\u25C0 \u4E0A\u4E00\u6B65"]);
  const next = H("button", { type: "button", onclick: () => go(step + 1) }, ["\u4E0B\u4E00\u6B65 \u25B6"]);
  const play = H("button", { type: "button", onclick: () => {
    if (step >= max) step = -1;
    const tick = () => {
      if (step >= max) { timer = 0; return; }
      step += 1;
      paint();
      onChange(step);
      timer = setTimeout(tick, 1500);
    };
    tick();
  } }, ["\u25B6 \u64AD\u653E"]);
  const el = H("div", { class: "g-btns" }, [prev, next, play, label]);
  const stop = () => { if (timer) { clearTimeout(timer); timer = 0; } };
  const paint = () => {
    label.textContent = `\u7B2C ${step + 1} / ${max + 1} \u6B65`;
    prev.disabled = step === 0;
    next.disabled = step === max;
    play.disabled = step === max;
  };
  const go = (s) => { stop(); step = Math.max(0, Math.min(max, s)); paint(); onChange(step); };
  paint();
  return { el, get: () => step, go };
}

/** q1, q2: the four parts of a circle, named the way the concept page names them. */
function circleParts(root, card) {
  root.append(question(card));
  const svg = scene(560, 340);
  root.append(svg);

  const cx = 280, cy = 178, R = 118;
  const again = () => {
    clear(svg);
    circle(svg, cx, cy, R);

    // the circumference: a bold arc along the rim, so the name has something to point at
    const a0 = 196 * DEG, a1 = 232 * DEG;
    S("path", {
      d: `M ${cx + R * Math.cos(a0)} ${cy + R * Math.sin(a0)} A ${R} ${R} 0 0 1 ${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)}`,
      fill: "none", stroke: C.amber, "stroke-width": 5, "stroke-linecap": "round",
    }, svg);

    const a = angle.get() * DEG;
    const ux = Math.cos(a), uy = Math.sin(a);
    const x2 = cx + R * ux, y2 = cy + R * uy;        // where the radius meets the rim
    const x1 = cx - R * ux, y1 = cy - R * uy;        // the diameter's far end
    seg(svg, x1, y1, x2, y2, C.green, { dash: "7 5", width: 2.5 });
    seg(svg, cx, cy, x2, y2, C.blue, { width: 3, arrow: true });
    dot(svg, cx, cy);
    dot(svg, x2, y2, C.blue);
    dot(svg, x1, y1, C.green);

    /* Radius and diameter are collinear, so the only direction clear of both is the normal to
     * that line. The length labels ride that normal, the center's name rides the opposite side,
     * and each grows away from the line (anchor by the normal's x), which keeps every label off
     * the drawn lines and off the other labels for all 360 degrees. */
    let nx = -uy, ny = ux;
    if (ny > 0) { nx = -nx; ny = -ny; }
    const size = { class: "g-lab", "font-size": 14, "font-weight": 700 };
    const anchorFor = (v) => (v > 0.2 ? "start" : v < -0.2 ? "end" : "middle");
    T(svg, cx + ux * R * 0.5 + nx * 22, cy + uy * R * 0.5 + ny * 22 + 5, "半徑 Radius",
      { ...size, fill: C.blue, "text-anchor": anchorFor(nx) });
    T(svg, cx - ux * R * 0.5 + nx * 22, cy - uy * R * 0.5 + ny * 22 + 5, "直徑 Diameter",
      { ...size, fill: C.green, "text-anchor": anchorFor(nx) });
    T(svg, cx - nx * 26, cy - ny * 26 + 5, "圓心 Center",
      { ...size, fill: C.ink, "text-anchor": anchorFor(-nx) });

    // the circumference's name sits above the arc, clear of the rim (the arc is always up-left)
    T(svg, 200, 48, "圓周 Circumference",
      { ...size, fill: C.amber, "text-anchor": "middle" });

    out.set(
      `r = ${CM_R}\\text{ cm},\\quad d = 2r = ${2 * CM_R}\\text{ cm}`,
      true,
      `所有半徑都一樣長（r = ${CM_R} cm）；直徑穿過圓心，是圓內最長的直線（${2 * CM_R} cm）。圓周就是圍住整個圓的那條曲線。`,
      { yes: "d = 2r" },
    );
  };

  const angle = slider({ label: "半徑的方向", min: 0, max: 360, step: 5, value: 60, fmt: (v) => `${v}°` });
  angle.on(again);
  const out = readout();
  root.append(angle.el, out.el);
  again();
}

/** q10, q13: one radius, both lengths (q11 has its own stepped figure). */
function radiusDiameter(root, card, start = 9) {
  root.append(question(card));
  const svg = scene(560, 300);
  root.append(svg);
  const cx = 280, cy = 150;

  const again = () => {
    const r = rSlider.get();
    // A floor on the drawn radius: at r = 1 the old 24 px circle was smaller than its own labels.
    const R = 44 + r * 7;
    clear(svg);
    circle(svg, cx, cy, R, C.blueSoft);
    seg(svg, cx - R, cy, cx + R, cy, C.green, { dash: "7 5" });
    seg(svg, cx, cy, cx + R, cy, C.blue, { width: 3, arrow: true });
    dot(svg, cx, cy);
    dot(svg, cx + R, cy, C.blue);
    dot(svg, cx - R, cy, C.green);
    // "d" names the far half of the green line, "r" the blue half, both inside the circle
    T(svg, cx - 6, cy + 26, "O", { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.ink });
    T(svg, cx + R / 2, cy - 14, "r",
      { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.blue, "text-anchor": "middle" });
    T(svg, cx - R * 0.55, cy - 14, "d",
      { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.green, "text-anchor": "middle" });
    out.set(
      `d = 2 \\times ${r}\\text{ cm} = ${2 * r}\\text{ cm}`,
      true,
      `半徑是圓心到圓周（${r} cm）；直徑由兩條半徑接成，所以一定是半徑的 2 倍。`,
      { yes: "d = 2r" },
    );
  };

  const rSlider = slider({ label: "半徑 r（cm）", min: 1, max: 12, step: 0.5, value: start });
  rSlider.on(again);
  const out = readout();
  const quick = buttonRow([
    ["r = 4.5", () => { rSlider.set(4.5); again(); }],
    ["r = 6", () => { rSlider.set(6); again(); }],
    ["r = 9", () => { rSlider.set(9); again(); }],
    ["r = 12", () => { rSlider.set(12); again(); }],
  ]);
  root.append(rSlider.el, quick, out.el);
  again();
}

/** Concept demo: only a line through the center is a diameter; any other is just a line segment. (q12/q34 use dedicated stepped widgets.) */
function lineOrDiameter(root, card) {
  root.append(question(card));
  const svg = scene(560, 320);
  root.append(svg);
  const cx = 280, cy = 160, R = 120;

  const again = () => {
    const d = offSlider.get();               // distance from the center, cm
    const y = cy - (d / CM_R) * R;
    const half = Math.sqrt(Math.max(0, CM_R * CM_R - d * d));
    clear(svg);
    circle(svg, cx, cy, R, C.blueSoft);
    const through = d < 0.01;
    const hw = R * Math.sqrt(Math.max(0, 1 - (d / CM_R) ** 2));
    seg(svg, cx - hw, y, cx + hw, y, through ? C.green : C.amber, { width: 3 });
    dot(svg, cx, cy);
    T(svg, cx - 16, cy - 8, "O", { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.ink });
    // The label is a callout at the right end of the line, just outside the rim: the line always
    // ends on the rim, so this stays outside the circle at every distance and never crosses the
    // dotted distance line (whose reading sits on its other side).
    if (through) {
      T(svg, cx + R + 12, cy + 5, "直徑",
        { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.green });
    } else {
      T(svg, cx + hw + 12, y + 5, "線段 line segment",
        { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.amber });
    }
    if (!through) {
      seg(svg, cx, cy, cx, y, C.grey, { dash: "3 3", width: 1.5 });
      T(svg, cx - 8, (cy + y) / 2 - 1, `${d} cm`,
        { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.grey, "text-anchor": "end" });
    }
    if (through) {
      out.set(`\\text{直徑} = 2r = ${2 * CM_R}\\text{ cm}`, true,
        "線經過圓心，所以是直徑；所有直徑都一樣長，是圓內最長的直線。", { yes: "直徑" });
    } else {
      out.set(`\\text{線段} = 2\\sqrt{r^2 - d^2} = ${(2 * half).toFixed(1)}\\text{ cm}`, null,
        `這條線離開圓心 ${d} cm，不經過圓心，所以只是一條線段（line segment）；離圓心越遠越短，最長的是直徑 ${2 * CM_R} cm。`,
        { yes: "線段" });
    }
  };

  const offSlider = slider({ label: "線與圓心的距離（cm）", min: 0, max: 4.5, step: 0.5, value: 2 });
  offSlider.on(again);
  const out = readout();
  const quick = buttonRow([
    ["經過圓心（直徑）", () => { offSlider.set(0); again(); }],
    ["距離 2 cm", () => { offSlider.set(2); again(); }],
    ["距離 4.5 cm", () => { offSlider.set(4.5); again(); }],
  ]);
  root.append(offSlider.el, quick, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * The questions that ask "how far is it across several circles".
 * q36: four equal circles, each one through the next circle's center, so
 * the center-to-center distance is r and AB (leftmost point to rightmost
 * point) spans 3r + d = 5r.
 * hw12: five circles just touching, so the center distance is d and AB
 * (first center to last center) spans (n − 1) diameters.               *
 * ------------------------------------------------------------------ */
function circlesInRow(root, card, { count = 4, start = 24, overlap = false } = {}) {
  root.append(question(card));
  const svg = scene(560, 260);
  root.append(svg);
  const y = 130;

  const again = () => {
    const r = rSlider.get();
    // The row grows with r (55 % of the width at r = 2, the full width at r = 40),
    // so pulling the slider changes the picture, not just the reading.
    const k = 0.55 + (0.45 * (r - MIN_R)) / (MAX_R - MIN_R);
    const R = ((500 / (2 * count)) * k);
    const gap = overlap ? R : 2 * R;
    const width = (count - 1) * gap + 2 * R;
    clear(svg);
    const x0 = 280 - width / 2;
    // Circles first, then every dash and center dot on top of them: with gap = R the next
    // circle's fill covers the whole dash and half of the previous center dot.
    for (let i = 0; i < count; i++) {
      const cx = x0 + R + i * gap;
      S("circle", { cx, cy: y, r: R, fill: C.blueSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    }
    for (let i = 0; i < count; i++) {
      const cx = x0 + R + i * gap;
      if (i < count - 1) {
        seg(svg, cx, y, cx + gap, y, C.green, { dash: "6 4", width: 2 });
      }
      dot(svg, cx, y);
    }
    const xa = overlap ? x0 : x0 + R;
    const xb = overlap ? x0 + width : x0 + R + (count - 1) * gap;
    /* q36 print lock: AB through centres; each circle through next centre ⇒ gap = R;
     * AB (left rim → right rim) = 5R. Teaching steps reveal the count. */
    const st = overlap && bar ? bar.get() : 0;
    if (overlap && st >= 1) {
      for (let i = 0; i < count; i++) {
        const cx = x0 + R + i * gap;
        lab(svg, cx - 4, y - 14, ["C", "D", "E", "F"][i] || "", C.ink);
      }
      seg(svg, xa + gap, y + 22, xa + 2 * gap, y + 22, C.green, { width: 3 });
      for (const x of [xa + gap, xa + 2 * gap]) seg(svg, x, y + 17, x, y + 27, C.green, { width: 2 });
      T(svg, xa + 1.5 * gap, y + 40, `= r = ${r} cm`, { class: "g-lab", "font-size": 13, "font-weight": 700, fill: C.green,
        "text-anchor": "middle", stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
    }
    if (overlap && st >= 2) {
      const cols = [C.red, C.pink, C.green, C.blue, C.amber];
      const names = ["A", "C", "D", "E", "F", "B"];
      for (let i = 0; i <= count; i++) {
        const a = xa + i * gap, b = xa + (i + 1) * gap;
        seg(svg, a, y, b, y, cols[i % cols.length], { width: 5 });
      }
      for (let i = 0; i <= count + 1; i++) {
        const xt = xa + i * gap;
        T(svg, xt, y - 12, names[i] || "", { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.ink,
          "text-anchor": "middle", stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
      }
      seg(svg, xa, y + 26, xa + gap, y + 26, C.ink, { width: 1.6 });
      for (const x of [xa, xa + gap]) seg(svg, x, y + 21, x, y + 31, C.ink, { width: 1.6 });
      T(svg, xa - 10, y + 30, `${r} cm`, { class: "g-lab", "font-size": 14, "font-weight": 700, fill: C.ink,
        "text-anchor": "end", stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
      lab(svg, x0 + R + 2 * gap, y - R - 12, `d = ${2 * r} cm`, C.ink);
    }
    seg(svg, xa, y + R + 26, xb, y + R + 26, C.ink, { width: 2 });
    for (const x of [xa, xb]) seg(svg, x, y + R + 21, x, y + R + 31, C.ink, { width: 2 });
    T(svg, (xa + xb) / 2 - 22, y + R + 20, "AB", { class: "g-lab", "font-size": 16, "font-weight": 700, fill: C.ink });
    lab(svg, x0 + R + 6, y - R - 10, overlap ? `r = ${r} cm` : `2r = ${2 * r} cm`, C.green);
    if (!overlap) {
      out.set(
        `\\text{AB} = ${count - 1} \\times ${2 * r} = ${(count - 1) * 2 * r}\\text{ cm}`,
        true,
        `${count} 個圓排成一行，圓心同圓心之間有 ${count - 1} 個直徑；每個直徑 ${2 * r} cm。`,
        { yes: "AB" },
      );
    } else if (st === 0) {
      out.set(`d = ${2 * r}\\text{ cm},\\quad r = ${r}\\text{ cm}`, true,
        `${count} 個相同的圓排成一行，AB 穿過所有圓心。圖中每個圓都經過下一個圓的圓心。`, { yes: "認圖" });
    } else if (st === 1) {
      out.set(`\\text{相鄰圓心距} = r = ${r}\\text{ cm}`, true,
        `每個圓經過下一個圓的圓心，所以相鄰圓心相距一個半徑 ${r} cm（不是一個直徑）。`, { yes: "間距 = r" });
    } else if (st === 2) {
      out.set(`\\text{AB} = ${count - 1}r + d = ${(count - 1) * r} + ${2 * r} = ${(count + 1) * r}\\text{ cm}`, true,
        `AB 由最左點到最右點 = ${count - 1} 段圓心距 + 1 個直徑 = ${count - 1}r + d。`, { yes: "AB 分段" });
    } else {
      out.set(`\\text{AB} = ${r} \\times ${count + 1} = ${(count + 1) * r}\\text{ cm}`, true,
        `也可以看成 ${count + 1} 段相等的半徑：${r} × ${count + 1} = ${(count + 1) * r} cm。`, { yes: "AB" });
    }
  };

  const MIN_R = 2, MAX_R = 40;
  const rSlider = slider({ label: "半徑 r（cm）", min: MIN_R, max: MAX_R, step: 1, value: start });
  rSlider.on(again);
  const bar = overlap ? stepBar(3, () => again()) : null;
  const out = readout();
  root.append(...(bar ? [bar.el] : []), rSlider.el, out.el);
  again();
}

/* q40: two circles, each through the other's center. */
function overlapCircles(root, card) {
  root.append(question(card));
  const svg = scene(560, 340);
  root.append(svg);
  const cy = 130;

  const again = () => {
    const r = rSlider.get();
    const R = r * 6;
    const ax = 280 - R / 2, bx = 280 + R / 2;
    const h = (R * Math.sqrt(3)) / 2;
    const top = { x: 280, y: cy - h };
    const bot = { x: 280, y: cy + h };
    clear(svg);
    // The fills go down first: the rhombus ATBR must be drawn on top of them,
    // otherwise the two circles paint over its edges.
    circle(svg, ax, cy, R, C.blueSoft);
    circle(svg, bx, cy, R, C.amberSoft);
    for (const [x1, y1, x2, y2] of [[ax, cy, top.x, top.y], [top.x, top.y, bx, cy], [bx, cy, bot.x, bot.y], [bot.x, bot.y, ax, cy]]) {
      seg(svg, x1, y1, x2, y2, C.amber, { width: 2.5 });
    }
    // AB is one radius: A and B are each R from the other's center
    seg(svg, ax, cy, bx, cy, C.green, { width: 3, arrow: true });
    dot(svg, ax, cy); dot(svg, bx, cy);
    lab(svg, ax - 20, cy - 8, "A");
    lab(svg, bx + 8, cy - 8, "B");
    lab(svg, 280 - 5, top.y - 12, "T");
    lab(svg, 280 - 5, bot.y + 20, "R");
    lab(svg, 280 - 9, cy - 10, "r", C.green);
    // PQ runs from the left rim of one circle to the right rim of the other
    const px = ax - R, qx = bx + R, dimY = cy + R + 30;
    seg(svg, px, dimY, qx, dimY, C.ink, { width: 2 });
    for (const x of [px, qx]) seg(svg, x, dimY - 5, x, dimY + 5, C.ink, { width: 2 });
    lab(svg, px + 8, dimY - 9, "PQ", C.ink);
    out.set(
      `\\text{PQ} = 3r = ${3 * r}\\text{ cm},\\quad \\text{perimeter} = 4r = ${4 * r}\\text{ cm}`,
      true,
      `兩個圓互相穿過對方的圓心，AB = r，所以 PQ = r + r + r = 3r；ATBR 四邊都是 r。`,
      { yes: "PQ = 3r" },
    );
  };

  const rSlider = slider({ label: "半徑 r（cm）", min: 8, max: 20, step: 1, value: 16 });
  rSlider.on(again);
  const out = readout();
  root.append(rSlider.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * q18–q23: the printed six-circle figure, redrawn exactly.            *
 * ------------------------------------------------------------------ */

// Geometry measured on books/p5m07a/pages/p04.jpg (3 px per pt): every rim sampled at
// 0.25° and fitted through the ink center (max deviation 1.05 px), badges and elbow
// leaders measured the same way. The print is drawn to scale at 14.223 pt/cm —
// A 3, B 2, C 5, D 1.5, E 3, F 6 cm — and B is concentric with C (centers 0.12 pt apart).
const SIX = [
  { id: "A", r: 42.69, at: [194.39, 553.38], badge: [205.05, 496.08], lead: [[195.0, 497.5], [185.0, 497.5], [185.0, 508.5]], colour: C.blue },
  { id: "B", r: 28.44, at: [127.61, 576.83], badge: [96.50, 537.31], lead: [[106.3, 537.7], [124.5, 537.7], [124.5, 549.7]], colour: C.green },
  { id: "C", r: 71.07, at: [127.60, 576.71], badge: [59.85, 506.19], lead: [[70.7, 506.4], [88.0, 506.4], [88.0, 515.3]], colour: C.amber },
  { id: "D", r: 21.37, at: [221.33, 655.84], badge: [227.09, 611.55], lead: [[217.7, 611.7], [209.5, 611.7], [209.5, 637.7]], colour: C.red },
  { id: "E", r: 42.66, at: [210.33, 674.14], badge: [236.82, 735.38], lead: [[233.0, 735.5], [197.7, 735.5], [197.7, 716.7]], colour: C.pink },
  { id: "F", r: 85.30, at: [186.52, 638.48], badge: [76.65, 659.19], lead: [[86.0, 659.9], [104.0, 659.9]], colour: C.ink },
];
// page points -> scene px
const SIX_MAP = { x: 40, y: 485, s: 1.8 };
const sx = (x) => (x - SIX_MAP.x) * SIX_MAP.s;
const sy = (y) => (y - SIX_MAP.y) * SIX_MAP.s;

// The three lengths the page itself prints: A's radius, B's radius, D's diameter.
const SIX_GIVEN = [
  { from: [195.00, 510.33], to: [195.00, 557.67], text: "3 cm" },
  { from: [98.67, 576.80], to: [130.67, 576.80], text: "2 cm" },
  { from: [200.00, 656.00], to: [242.67, 656.00], text: "3 cm" },
];
// The book's answers, in centimetres.
const SIX_CM = { A: 3, B: 2, C: 5, D: 1.5, E: 3, F: 6 };
// The printed letter badge: 19.9 pt across on the page, at the scene scale.
const BADGE_R = 9.93 * SIX_MAP.s;

// The two dashed lengths sit at one angle each: the diameter at theta, the radius 146 deg
// further round, so they can never lie on top of one another.
const THETA_R = 146;

// Every circle leans its own way by default, so the six pictures do not all start alike.
// The slider opens on the question's own circle's value; picking another circle brings that
// circle's lean with it (the last circle clicked wins), and a circle nobody has clicked keeps
// its own entry here for the moment it is first picked. Q21 shows D's radius alone, so it
// opens on D's 72 and the radius lands at 72 + 146 = 218 deg.
const SIX_ANGLE = { A: 32, B: 252, C: 252, D: 72, E: 190, F: 288 };

// A dashed length whose two ends both land on ink. The segment's own length is made an odd
// number of half dash-periods and the period is stretched to match, so both ends stop in the
// middle of a dash instead of in a gap: with a fixed "13 7" F's 307 px diameter ended about
// 7 px short of its circle.
//
// The half-period count must be ODD-halves, i.e. L/period = k + 0.5. Rounding L/20 straight
// to a half (round(L/20*2)/2) lands on a whole number for B/C/F's diameters and A/E/F's
// radii, and a whole number puts the line's end exactly where a gap begins — the end then
// stops 0.35c (4-7 px) short, the very fault this fixes. So round to the nearest k, then add
// the half. The period moves by up to ~10% on the smallest circles (D's 77 px diameter: 22.0
// against 20), which is the least any end-on-ink pattern can do at that length.
function dashFor(len, on, off) {
  const target = on + off;
  const halfPeriods = Math.max(0.5, Math.round(len / target - 0.5) + 0.5);
  const k = len / halfPeriods / target;
  return `${(on * k).toFixed(2)} ${(off * k).toFixed(2)}`;
}

/**
 * q18–q23: one figure, six circles. A–F are toggles, and one button at the end of the row
 * selects all six or clears them, its label following the state. A single 0–360° slider turns the two dashed lengths on every picked circle: the diameter at
 * theta and the radius at theta + 146°, so the two never sit on top of each other. It opens on
 * SIX_ANGLE for the question's own circle, and each newly picked circle brings its own lean
 * with it (the last one clicked wins) — see SIX_ANGLE above.
 *
 * Drawing order is the reader's rule, topmost last: the printed rims, the picked circles'
 * wash and colour ring, the two dashed lengths, the printed arrows with their haloed readings,
 * the badges with their leaders, and the center marks. So a dashed line may pass under a
 * printed arrow or its "3 cm" but never over it, and every printed length stays whole at any
 * angle. Each dashed length ends on ink at both ends: its dash period is solved from its own
 * length (dashFor), so the last dash meets the rim instead of stopping in a gap.
 * `only` narrows the question's own circle to the one length it asks for (Q21 shows D's
 * radius alone, leaving the printed 3 cm diameter arrow clear); any other picked circle shows
 * both lengths.
 */
function sixCircles(root, card, start = "A", only = "both") {
  root.append(question(card));
  const svg = scene(480, 470);
  // The drawer is one screen high and the panel also carries a slider, the key row and the A–F
  // row, so the figure's box follows the window height and keeps its own 480:500 aspect: the
  // drawing is scaled, never re-measured. The floor keeps the 13 px readings legible; below it
  // the panel scrolls rather than shrinking the figure to unreadable.
  svg.style.height = "clamp(300px, calc(100vh - 470px), 560px)";
  svg.style.width = "auto";
  const keyRow = H("div", {
    style: "display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:8px;font-size:14px;font-weight:700;max-height:58px;overflow-y:auto",
  });
  const out = readout();
  const picked = new Set([start]);
  let theta = SIX_ANGLE[start];

  // One slider for every picked circle: the diameter sits at theta, the radius 146 deg on.
  const thetaSlider = slider({
    label: "角度",
    min: 0,
    max: 360,
    step: 1,
    value: theta,
    fmt: (v) => `${v}°`,
    play: false,
  });
  thetaSlider.on((v) => {
    theta = v;
    again();
  });
  root.append(svg, thetaSlider.el, keyRow, out.el);

  // A dash swatch for the legend: the two dashed lengths are named here and not on the
  // figure, because the six circles overlap and a label inside a 1.5 cm circle lands on
  // its neighbours.
  const key = (colour, dash, text) => {
    const row = H("span", { style: `display:inline-flex;align-items:center;gap:8px;color:${colour}` });
    const box = S("svg", { width: 54, height: 12, viewBox: "0 0 54 12" }, row);
    S("line", { x1: 2, y1: 6, x2: 52, y2: 6, stroke: colour, "stroke-width": 2.6, "stroke-dasharray": dash }, box);
    row.append(document.createTextNode(text));
    return row;
  };

  // A printed arrow: two heads, plus its reading, with a white halo so it stays
  // readable where it crosses a rim.
  const printed = ({ from, to, text }) => {
    const a = [sx(from[0]), sy(from[1])], b = [sx(to[0]), sy(to[1])];
    S("line", {
      x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: C.line, "stroke-width": 1.3,
      "marker-start": marker(svg, "arr"), "marker-end": marker(svg, "arr"),
    }, svg);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const vertical = Math.abs(a[0] - b[0]) < 0.5;
    T(svg, vertical ? mx + 9 : mx, vertical ? my + 5 : my - 9, text, {
      "font-size": 13, "font-weight": 700, fill: C.line,
      "text-anchor": vertical ? "start" : "middle",
      stroke: "#fff", "stroke-width": 3.5, "stroke-linejoin": "round", "paint-order": "stroke",
    });
  };

  // The badge's leader, exactly as the page draws it: the measured points, in order.
  const lead = (it) => {
    const pts = it.lead.map(([x, y]) => [sx(x), sy(y)]);
    for (let i = 1; i < pts.length; i += 1) {
      seg(svg, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], C.line, { width: 1.4 });
    }
  };

  // The question's own circle keeps its narrowing; any other picked circle shows both lengths.
  const modeOf = (id) => (id === start ? only : "both");

  // A–F are toggles; 全選 picks all six, 清除 empties the set. Picking a circle also moves the
  // slider to that circle's own opening angle (SIX_ANGLE), so the last circle clicked wins;
  // un-picking leaves the angle alone.
  const btns = new Map();
  const btnRow = H("div", { class: "g-btns" });
  for (const it of SIX) {
    const b = H("button", {
      type: "button",
      onclick: () => {
        if (picked.has(it.id)) picked.delete(it.id);
        else {
          picked.add(it.id);
          thetaSlider.set(SIX_ANGLE[it.id]);
          return;
        }
        again();
      },
    }, [it.id]);
    btns.set(it.id, b);
    btnRow.append(b);
  }
  // One button closes the row: 全選 while some circle is still out, 清除 once all six are in.
  const allBtn = H("button", {
    type: "button",
    onclick: () => {
      if (picked.size === SIX.length) picked.clear();
      else for (const it of SIX) picked.add(it.id);
      again();
    },
  }, ["全選"]);
  btnRow.append(allBtn);

  function again() {
    clear(svg);
    const ids = SIX.filter((it) => picked.has(it.id)).map((it) => it.id);
    const n = ids.length;

    // 1. the picked circles' wash, lowest of all, so it can tint nothing
    for (const it of SIX) {
      if (!picked.has(it.id)) continue;
      if (n > 2) continue;                       // three or more washes would stack into a blot
      const c = [sx(it.at[0]), sy(it.at[1])];
      S("circle", {
        cx: c[0], cy: c[1], r: it.r * SIX_MAP.s, fill: it.colour,
        "fill-opacity": 0.05, stroke: "none",
      }, svg);
    }
    // 3. the two dashed lengths: above the wash so they read, below every printed mark
    for (const it of SIX) {
      if (!picked.has(it.id)) continue;
      const c = [sx(it.at[0]), sy(it.at[1])];
      const R = it.r * SIX_MAP.s;
      const mode = modeOf(it.id);
      if (mode !== "r") {
        const a = theta * DEG;
        seg(svg, c[0] - R * Math.cos(a), c[1] - R * Math.sin(a),
          c[0] + R * Math.cos(a), c[1] + R * Math.sin(a), it.colour,
          { dash: dashFor(2 * R, 13, 7), width: 2.6 });
      }
      if (mode !== "d") {
        const a = (theta + THETA_R) * DEG;
        seg(svg, c[0], c[1], c[0] + R * Math.cos(a), c[1] + R * Math.sin(a), it.colour,
          { dash: dashFor(R, 6, 5), width: 2.4 });
      }
    }
    // 2b. the printed rims, ABOVE the dashes: a dash crossing another circle's rim must not
    //     repaint that rim. With the rims underneath, q18 lost 114 printed-ink pixels to it.
    for (const it of SIX) {
      const c = [sx(it.at[0]), sy(it.at[1])];
      S("circle", {
        cx: c[0], cy: c[1], r: it.r * SIX_MAP.s,
        fill: "none", stroke: C.line, "stroke-width": 1.2,
      }, svg);
    }
    // 3b. the colour ring of each picked circle, over the dashes, so no rim is painted over
    for (const it of SIX) {
      if (!picked.has(it.id)) continue;
      const c = [sx(it.at[0]), sy(it.at[1])];
      S("circle", {
        cx: c[0], cy: c[1], r: it.r * SIX_MAP.s, fill: "none",
        stroke: it.colour, "stroke-width": 2.2,
      }, svg);
    }
    // 4. the printed arrows and their readings, above the dashes so they always read whole
    SIX_GIVEN.forEach(printed);
    // 5. badges and their leaders, on top of every rim
    for (const it of SIX) {
      const b = [sx(it.badge[0]), sy(it.badge[1])];
      const on = picked.has(it.id);
      lead(it);
      S("circle", {
        cx: b[0], cy: b[1], r: BADGE_R, fill: on ? it.colour : "#fff",
        stroke: on ? it.colour : C.line, "stroke-width": 1.6,
      }, svg);
      T(svg, b[0], b[1] + 6, it.id, {
        "font-size": 16, "font-weight": 700, "text-anchor": "middle",
        fill: on ? "#fff" : C.line,
      });
    }
    // 6. the center marks last, so no arrow and no highlight hides one
    for (const it of SIX) {
      const c = [sx(it.at[0]), sy(it.at[1])];
      S("circle", {
        cx: c[0], cy: c[1], r: picked.has(it.id) ? 6 : 5,
        fill: it.colour, stroke: "#fff", "stroke-width": 1.6,
      }, svg);
    }
    // 7. the toggle row's state: picked = the circle's colour and white letter
    for (const it of SIX) {
      const b = btns.get(it.id);
      const on = picked.has(it.id);
      b.style.background = on ? it.colour : "#fff";
      b.style.borderColor = on ? it.colour : C.line;
      b.style.color = on ? "#fff" : C.line;
      b.style.fontWeight = "700";
    }
    allBtn.textContent = picked.size === SIX.length ? "清除" : "全選";
    // 8. legend and reading, all of it outside the figure
    const keys = [key(C.line, "6 5", "短虛線＝半徑 r"), key(C.line, "13 7", "長虛線＝直徑 d")];
    for (const id of ids) {
      const it = SIX.find((x) => x.id === id);
      const cm = SIX_CM[id];
      keys.push(H("span", {
        style: `display:inline-block;padding:2px 10px;border-radius:999px;border:1px solid ${it.colour};color:${it.colour}`,
      }, [`${id}：r ${fmt(cm)} cm、d ${fmt(2 * cm)} cm`]));
    }
    keyRow.replaceChildren(...keys);
    if (n === 0) {
      out.set("\\phantom{x}", null, "未選圓形 — 點下面的字母選擇。");
    } else if (n === 1) {
      const it = SIX.find((x) => x.id === ids[0]);
      const cm = SIX_CM[it.id];
      const mode = modeOf(it.id);
      out.set(
        mode === "r"
          ? `d = ${fmt(2 * cm)}\\text{ cm},\\quad r = d \\div 2 = ${fmt(cm)}\\text{ cm}`
          : `r = ${fmt(cm)}\\text{ cm},\\quad d = 2r = ${fmt(2 * cm)}\\text{ cm}`,
        true,
        `圓 ${it.id}：半徑 ${fmt(cm)} cm，直徑 ${fmt(2 * cm)} cm。拖「角度」轉動兩條虛線；字母可同時選幾個圓，選得少會加一層淡色。`,
        { yes: mode === "r" ? "r = d ÷ 2" : "d = 2r" },
      );
    } else {
      out.set("d = 2r", true, `已選 ${n} 個圓。轉動直徑，長度不變：d 永遠 = 2r。`, { yes: "d = 2r" });
    }
  }

  root.append(btnRow);
  again();
}


/* ------------------------------------------------------------------ *
 * q11: print figure on p03 — O center; OP, OR, OQ drawn; QR through O.
 * Steps follow solutions.js: (a) OR = radius, (b) QR = diameters,
 * (c) QR = 18 cm → OR = 9 cm. Do not teach "given r = 9 find d" here.
 * ------------------------------------------------------------------ */
function orQrIdentify(root) {
  root.append(question(
    "根據圖，O 是圓心。(a) OR 是圓的什麼？(b) QR 是圓的什麼？"
    + "(c) 若 QR = 18 cm，OR 是多少 cm？",
  ));
  const svg = scene(560, 320);
  const out = readout();
  const bar = stepBar(3, () => again());
  const cx = 280, cy = 168, R = 118;
  // Print p03: P at top (−90°); Q ~1 o'clock (−60°); R = Q+π so QR through O.
  // (Was Q=−35°; print ∠POQ ≈ 30°, so Q = −60°.)
  const A_P = -90 * DEG;
  const A_Q = -60 * DEG;
  const A_R = A_Q + Math.PI;

  function pt(a) {
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  }

  function again() {
    const step = bar.get();
    clear(svg);
    circle(svg, cx, cy, R);
    const P = pt(A_P), Q = pt(A_Q), Rr = pt(A_R);

    // Base figure: always show O and the three radii spokes lightly; highlight by step.
    seg(svg, cx, cy, P[0], P[1], C.grey, { width: 1.6 });
    if (step >= 1) {
      seg(svg, cx, cy, Rr[0], Rr[1], C.blue, { width: 3.5 });
    } else {
      seg(svg, cx, cy, Rr[0], Rr[1], C.grey, { width: 1.6 });
    }
    if (step >= 2) {
      seg(svg, Q[0], Q[1], Rr[0], Rr[1], C.green, { dash: "7 5", width: 3 });
      seg(svg, cx, cy, Q[0], Q[1], C.green, { width: 2.2 });
    } else {
      seg(svg, cx, cy, Q[0], Q[1], C.grey, { width: 1.6 });
    }

    dot(svg, cx, cy);
    lab(svg, cx + 10, cy - 10, "O");
    lab(svg, P[0] + 8, P[1] - 8, "P");
    lab(svg, Q[0] + 8, Q[1] - 6, "Q");
    lab(svg, Rr[0] - 18, Rr[1] + 18, "R");

    if (step >= 1) {
      lab(svg, (cx + Rr[0]) / 2 - 18, (cy + Rr[1]) / 2 + 16, "OR", C.blue);
    }
    if (step >= 2) {
      lab(svg, (Q[0] + Rr[0]) / 2 + 14, (Q[1] + Rr[1]) / 2 - 8, "QR", C.green);
    }
    if (step >= 3) {
      T(svg, 40, 300, "QR = 18 cm（直徑）→ OR = 18 ÷ 2 = 9 cm（半徑）", {
        class: "g-lab", "font-size": 14, "font-weight": 700, fill: C.ink,
        stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round",
      });
    }

    if (step === 0) {
      out.set("\\text{(a) OR}\\quad\\text{(b) QR}\\quad\\text{(c) OR = ?}", true,
        "先看圖：O 是圓心。下一步標出 OR。", { yes: "認線" });
    } else if (step === 1) {
      out.set("\\text{(a) OR} = \\text{radius}", true,
        "OR 由圓心 O 畫到圓周上的 R，所以 OR 是半徑（radius）。", { yes: "radius" });
    } else if (step === 2) {
      out.set("\\text{(b) QR} = \\text{diameters}", true,
        "QR 兩端在圓周上，並穿過圓心 O，所以 QR 是直徑。答案簿用複數 diameters（所有直徑一樣長）。", { yes: "diameters" });
    } else {
      out.set("\\text{QR} = 18\\text{ cm},\\quad \\text{OR} = 18 \\div 2 = 9\\text{ cm}", true,
        "QR 是直徑 18 cm；OR 是半徑，等於直徑的一半：18 ÷ 2 = 9 cm。", { yes: "9 cm" });
    }
  }

  root.append(svg, bar.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * q12: print figure on p04 — O center, OA = 8 cm. Stepped ✓/✗ for
 * (a) BE diameter, (b) AC = 16 cm, (c) AD longer than AC, (d) OC = 2×BE.
 * Card must NOT say "AD passes through the center" (ANS: AD does not).
 * ------------------------------------------------------------------ */
function beAcTrueFalse(root) {
  root.append(question(
    "圖中 O 是圓心，OA = 8 cm。判斷下列句子：對的打 ✓，錯的打 ✗。",
  ));
  const svg = scene(560, 340);
  const out = readout();
  const bar = stepBar(4, () => again());
  const cx = 300, cy = 170, R = 120;
  // Print p04 (measured on crop, O-dot locked, R≈191 px / 63.7 pt):
  // A ≈ −128° (11 o'clock), C = A+π ≈ 52° (4–5 o'clock, AC diameter);
  // E = 180° (left), B = 0° (right, unlabeled on print; BE diameter);
  // D ≈ 120° (bottom; chord AD left of O, perp≈0.5R). Was A=−90/C=90 — wrong vs print.
  const A_A = -128 * DEG;
  const A_E = 180 * DEG;
  const A_B = 0 * DEG;
  const A_C_diam = A_A + Math.PI; // 52°
  const A_D = 120 * DEG;

  function pt(a) {
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  }

  function again() {
    const step = bar.get();
    clear(svg);
    circle(svg, cx, cy, R);
    const A = pt(A_A), E = pt(A_E), B = pt(A_B), Cpt = pt(A_C_diam), D = pt(A_D);

    // Always draw faint skeleton
    const faint = (x1, y1, x2, y2) => seg(svg, x1, y1, x2, y2, C.grey, { width: 1.4 });
    faint(cx, cy, A[0], A[1]);
    faint(cx, cy, Cpt[0], Cpt[1]);
    faint(E[0], E[1], B[0], B[1]);
    faint(A[0], A[1], D[0], D[1]);

    const hi = (x1, y1, x2, y2, col) => seg(svg, x1, y1, x2, y2, col, { width: 3.5 });

    if (step >= 1) hi(E[0], E[1], B[0], B[1], C.green);           // BE
    if (step >= 2) hi(A[0], A[1], Cpt[0], Cpt[1], C.blue);         // AC diameter
    if (step >= 2) hi(cx, cy, A[0], A[1], C.blue);
    if (step >= 3) hi(A[0], A[1], D[0], D[1], C.amber);            // AD not through O
    if (step >= 4) {
      hi(cx, cy, Cpt[0], Cpt[1], C.pink);                          // OC radius
      hi(E[0], E[1], B[0], B[1], C.green);
    }

    dot(svg, cx, cy);
    lab(svg, cx + 10, cy + 18, "O");
    lab(svg, A[0] + 6, A[1] - 10, "A");
    lab(svg, E[0] - 18, E[1] + 6, "E");
    lab(svg, B[0] + 8, B[1] + 6, "B");
    lab(svg, Cpt[0] + 8, Cpt[1] + 18, "C");
    lab(svg, D[0] - 8, D[1] + 20, "D");

    if (step >= 1) lab(svg, (E[0] + B[0]) / 2, cy - 14, "BE", C.green);
    if (step >= 2) {
      lab(svg, (A[0] + Cpt[0]) / 2 + 16, (A[1] + Cpt[1]) / 2, "AC", C.blue);
      // OA = 8 cm sits beside radius OA (print places it on OA)
      T(svg, (cx + A[0]) / 2 + 18, (cy + A[1]) / 2 - 10, "OA = 8 cm", {
        class: "g-lab", "font-size": 13, "font-weight": 700, fill: C.blue,
        stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round",
      });
    }
    if (step >= 3) lab(svg, (A[0] + D[0]) / 2 - 16, (A[1] + D[1]) / 2 + 8, "AD", C.amber);
    if (step >= 4) lab(svg, (cx + Cpt[0]) / 2 + 12, (cy + Cpt[1]) / 2 + 4, "OC", C.pink);

    if (step === 0) {
      out.set("\\text{(a)--(d) 對／錯}", true,
        "O 是圓心，OA = 8 cm。下一步看 (a) BE。", { yes: "開始" });
    } else if (step === 1) {
      out.set("\\text{(a) BE is the diameter.}\\quad\\checkmark", true,
        "BE 穿過圓心 O，兩端在圓周上，所以 BE 是直徑。✓", { yes: "✓" });
    } else if (step === 2) {
      out.set("\\text{(b) AC} = 8 \\times 2 = 16\\text{ cm}\\quad\\checkmark", true,
        "OA 是半徑 8 cm，AC 穿過圓心所以是直徑：AC = 8 × 2 = 16 cm。✓", { yes: "✓" });
    } else if (step === 3) {
      out.set("\\text{(c) AD is longer than AC.}\\quad\\times", true,
        "AD 不穿過圓心 O，所以比直徑 AC 短，不是「比 AC 長」。✗", { yes: "✗" });
    } else {
      out.set("\\text{(d) OC is double BE.}\\quad\\times", true,
        "OC 是半徑 8 cm，BE 是直徑 16 cm；OC 不是 BE 的兩倍。✗", { yes: "✗" });
    }
  }

  root.append(svg, bar.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * q34: print figure on p06 — X center; A at top; B/C on a horizontal
 * chord below X; Y = AY∩BC (on the chord, NOT on the far rim).
 * AX, CX radii ⇒ X is center; BX also radius; △ACX isosceles.
 * AY goes A→X→Y but stops at Y on BC, so AY is not a diameter → B.
 * Teacher note: solutions.js says "AY does not pass through X"; the
 * print has A–X–Y collinear. Geometry locks to print; ANS untouched.
 * ------------------------------------------------------------------ */
function ayNotDiameter(root) {
  root.append(question(
    "圖中 AX、CX 是半徑。哪一項不正確？"
    + " A. X 是圓心  B. AY 是直徑  C. △ACX 是等腰三角形  D. BX 是半徑",
  ));
  const svg = scene(560, 360);
  const out = readout();
  const bar = stepBar(3, () => again());
  const cx = 280, cy = 160, R = 125;
  // Print p06 remeasured 2026-12-06 (v248): page_fig circle cx≈189.3 cy≈189.0 R≈148.7 (rms≈0.7).
  // Sole long continuous horizontal ink (chord CB) at y=264–265 → depth≈0.504R, B≈30.3°.
  // Y letter sits BELOW the chord (~0.55–0.65R). Prior locks were wrong direction:
  //   v245 B≈55.5°/0.82R too deep; v246 11.11°/0.193R and v247 6.2°/0.108R too shallow
  //   (near-diameter). Tai red-pen CB is mid lower half — lock depth = 0.50R, B = 30°.
  // Y = AY ∩ CB; Y label on/just below chord; X right of centre above chord.
  // Draw CB after radii so C–Y–B reads as a flat chord; △CXB clearly open.
  const A_A = -90 * DEG;
  const B_DEG = 30.0;
  const A_B = B_DEG * DEG;
  const A_C = (180 - B_DEG) * DEG;
  const Y_DEPTH = Math.sin(A_B); // = 0.50R by construction

  function pt(a) {
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  }

  function again() {
    const step = bar.get();
    clear(svg);
    circle(svg, cx, cy, R);
    const A = pt(A_A), Cpt = pt(A_C), B = pt(A_B);
    const X = [cx, cy];
    const Y = [cx, cy + R * Y_DEPTH]; // AY ∩ CB by construction

    // Skeleton: AC always (print has AC)
    seg(svg, A[0], A[1], Cpt[0], Cpt[1], C.grey, { width: 1.5 });

    // Radii AX / CX / BX — keep modest width so they do not bury the flat chord
    {
      const col = step >= 1 ? C.blue : C.grey;
      const w = step >= 1 ? 2.4 : 1.6;
      seg(svg, X[0], X[1], A[0], A[1], col, { width: w });
      seg(svg, X[0], X[1], Cpt[0], Cpt[1], col, { width: w });
    }
    if (step >= 1) {
      seg(svg, X[0], X[1], B[0], B[1], C.green, { width: 2.2 });
    }

    // Chord CB drawn AFTER radii so C–Y–B reads as a flat straight chord (print base)
    {
      const col = step >= 2 ? C.amber : C.ink;
      const w = step >= 2 ? 3.0 : 2.4;
      seg(svg, Cpt[0], Cpt[1], B[0], B[1], col, { width: w });
    }

    if (step >= 2) {
      // AY through X to Y on chord BC (not to the far rim)
      seg(svg, A[0], A[1], Y[0], Y[1], C.amber, { width: 3.0 });
      // dashed hint: continue past Y to the far rim so reader sees AY ≠ diameter
      const far = pt(A_A + Math.PI); // bottom of circle, opposite A
      seg(svg, Y[0], Y[1], far[0], far[1], C.red, { dash: "5 4", width: 1.8 });
      lab(svg, far[0] + 8, far[1] + 4, "未到圓周", C.red);
      // re-stroke CB on top of AY so the flat chord still wins visually
      seg(svg, Cpt[0], Cpt[1], B[0], B[1], C.amber, { width: 3.0 });
    }

    // Points: X centre; Y always visible on the chord
    dot(svg, X[0], X[1], step >= 1 ? C.blue : C.ink);
    dot(svg, Y[0], Y[1], step >= 2 ? C.amber : C.ink);
    // X label: right of centre, above the chord (print)
    lab(svg, X[0] + 12, X[1] - 8, "X", step >= 1 ? C.blue : C.ink);
    lab(svg, A[0] - 4, A[1] - 12, "A");
    lab(svg, Cpt[0] - 18, Cpt[1] + 4, "C");
    lab(svg, B[0] + 8, B[1] + 4, "B");
    // Y label: on / just below the chord, centred under Y — NOT in the XY gap
    T(svg, Y[0], Y[1] + 16, "Y", {
      class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.ink, "text-anchor": "middle",
    });

    if (step >= 1) {
      lab(svg, (X[0] + A[0]) / 2 - 14, (X[1] + A[1]) / 2 - 8, "AX", C.blue);
      lab(svg, (X[0] + Cpt[0]) / 2 - 16, (X[1] + Cpt[1]) / 2 + 4, "CX", C.blue);
      lab(svg, (X[0] + B[0]) / 2 + 8, (X[1] + B[1]) / 2 + 4, "BX", C.green);
    }
    if (step >= 2) {
      lab(svg, (A[0] + Y[0]) / 2 - 18, (A[1] + Y[1]) / 2, "AY", C.amber);
      T(svg, (Cpt[0] + B[0]) / 2, Y[1] + 32, "BC", {
        class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.amber, "text-anchor": "middle",
      });
    }

    if (step === 0) {
      out.set("\\text{AX、CX 是半徑}", true,
        "下一步：由等長半徑推出 X 的身份。", { yes: "AX, CX" });
    } else if (step === 1) {
      out.set("\\text{X is the center; BX is also a radius.}", true,
        "AX、CX 都是半徑，所以 X 是圓心；BX 同樣由圓心到圓周，也是半徑。（A、C、D 都對）", { yes: "X = 圓心" });
    } else if (step === 2) {
      out.set("\\text{Y is on chord BC, not the far rim.}\\Rightarrow\\text{AY is not a diameter.}", true,
        "AY 雖經 X，但 Y 在弦 BC 上、未到對面圓周，所以 AY 不是直徑。說「AY 是直徑」不正確。", { yes: "不是直徑" });
    } else {
      out.set("\\text{not correct} = \\text{B}", true,
        "不正確的是 B（AY is the diameter）。A、C、D 都正確。", { yes: "B" });
    }
  }

  root.append(svg, bar.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * What each question opens. One picture, several questions: the card
 * asks that question, the picture is the same idea.                  *
 * ------------------------------------------------------------------ */

/* q25: one large circle of radius OQ = 9 cm; the diameter PR carries three equal small circles,
 * so PR is three small diameters (and the middle small circle sits on O).
 *
 * Measured on pages/p05.jpg at 3 px per pt: the diameter runs from P (upper left) through O to
 * R (lower right), 225 deg on screen; OQ leaves the centre at about 166 deg (left, a little
 * below the level of O); the three small circles tile PR exactly - the outer two touch the big
 * circle at P and at R. That tiling is the whole argument, so the drawing keeps it exact. */
function threeInDiameter(root, card) {
  root.append(question(card));
  const svg = scene(560, 360);
  const out = readout();
  const cx = 292, cy = 180;
  const PX_MAX = 140;                 // px, the largest radius the slider draws (12 cm)

  const A_P = 225 * DEG;              // P: upper left
  const A_Q = 166 * DEG;              // Q: left, a little below O
  const rSlider = slider({ label: "\u5927\u5713\u534A\u5F91 OQ\uFF08cm\uFF09", min: 3, max: 12, step: 1.5, value: 9, play: false });
  const bar = stepBar(5, () => again());

  function again() {
    const rc = rSlider.get();
    const R = (rc / 12) * PX_MAX;
    const rs = R / 3;                 // each small circle's radius
    const step = bar.get();
    clear(svg);

    circle(svg, cx, cy, R);
    const P = [cx + R * Math.cos(A_P), cy + R * Math.sin(A_P)];
    const Rp = [cx - R * Math.cos(A_P), cy - R * Math.sin(A_P)];
    const Q = [cx + R * Math.cos(A_Q), cy + R * Math.sin(A_Q)];

    if (step >= 1) {
      seg(svg, cx, cy, Q[0], Q[1], C.blue, { width: 3 });
      dot(svg, Q[0], Q[1], C.blue);
      lab(svg, (cx + Q[0]) / 2 - 18, (cy + Q[1]) / 2 - 12, "OQ", C.blue);
    }
    if (step >= 2) {
      seg(svg, P[0], P[1], Rp[0], Rp[1], C.green, { dash: "7 5", width: 2.5 });
      lab(svg, cx + R * 0.30, cy - R * 0.32, "PR", C.green);
    }
    if (step >= 3) {
      for (const k of [-2 / 3, 0, 2 / 3]) {
        const ccx = cx + R * k * Math.cos(A_P), ccy = cy + R * k * Math.sin(A_P);
        S("circle", { cx: ccx, cy: ccy, r: rs, fill: "none", stroke: C.amber, "stroke-width": 2.2 }, svg);
      }
    }
    if (step >= 4) {
      /* OP = 3r: the radius is three small radii end to end - P to S, S to T, T to O, where S is
       * the first small circle's centre and T is where circles 1 and 2 meet. Same colour as the
       * answer note, drawn on the radius so a reader sees one line cut into three equal parts. */
      const dx = (cx - P[0]) / R, dy = (cy - P[1]) / R;      // P -> O, unit
      const cut = (k) => [P[0] + dx * R * k, P[1] + dy * R * k];
      const S1 = cut(1 / 3), T1 = cut(2 / 3);
      const nx = -dy, ny = dx;
      for (const [a, b] of [[P, S1], [S1, T1], [T1, [cx, cy]]]) {
        seg(svg, a[0], a[1], b[0], b[1], C.pink, { width: 4 });
      }
      for (const pt of [S1, T1]) {
        seg(svg, pt[0] - nx * 7, pt[1] - ny * 7, pt[0] + nx * 7, pt[1] + ny * 7, C.pink, { width: 2.4 });
      }
      if (R >= 78) {
        for (const k of [1 / 6, 3 / 6, 5 / 6]) {
          const mid = cut(k);
          T(svg, mid[0] + nx * 17, mid[1] + ny * 17 + 5, "r",
            { class: "g-lab", "font-size": 13, "font-weight": 700, fill: C.pink,
              stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
        }
      }
    }

    if (step >= 5) {
      for (const k of [-2 / 3, 0, 2 / 3]) {
        const ccx = cx + R * k * Math.cos(A_P), ccy = cy + R * k * Math.sin(A_P);
        S("circle", { cx: ccx, cy: ccy, r: rs, fill: "none", stroke: C.amber, "stroke-width": 3 }, svg);
      }
      lab(svg, 56, 340, `每個小圓直徑 ${fmt((2 * rc) / 3)} cm，半徑 ${fmt(rc / 3)} cm`, C.amber);
    }

    dot(svg, cx, cy);
    lab(svg, cx + 9, cy - 10, "O");
    lab(svg, P[0] - 20, P[1] - 8, "P");
    lab(svg, Rp[0] + 8, Rp[1] + 22, "R");
    lab(svg, Q[0] - 22, Q[1] + 6, "Q");

    if (step === 0) {
      out.set("\\text{\u6C42\u4E09\u500B\u540C\u6A23\u5927\u5C0F\u7684\u5C0F\u5713\u7684\u534A\u5F91}", true,
        "\u5927\u5713\u7684\u534A\u5F91\u662F OQ\u3002\u4E09\u500B\u5C0F\u5713\u7684\u76F4\u5F91\u6392\u5728\u76F4\u5F91 PR \u4E0A\uFF0C\u525B\u597D\u586B\u6EFF PR", { yes: "OQ" });
    } else if (step === 1) {
      out.set(`\\text{OQ} = ${rc}\\text{ cm}`, true,
        "OQ \u7531\u5713\u5FC3\u5230\u5713\u5468\uFF0C\u5C31\u662F\u5927\u5713\u7684\u534A\u5F91\u3002", { yes: "\u534A\u5F91" });
    } else if (step === 2) {
      out.set(`\\text{PR} = 2 \\times ${rc} = ${2 * rc}\\text{ cm}`, true,
        "\u76F4\u5F91\u7531\u5169\u689D\u534A\u5F91\u63A5\u6210\uFF0C\u6240\u4EE5 PR \u662F OQ \u7684 2 \u500D\u3002", { yes: "PR = 2r" });
    } else if (step === 3) {
      out.set(`3 \\times \\text{\u5C0F\u5713\u76F4\u5F91} = \\text{PR} = ${2 * rc}\\text{ cm}`, true,
        "\u4E09\u500B\u5C0F\u5713\u540C\u6A23\u5927\u5C0F\uFF0C\u76F4\u5F91\u63A5\u9F8D\u6392\u6210 PR\uFF0C\u6240\u4EE5\u6BCF\u500B\u5C0F\u5713\u7684\u76F4\u5F91\u662F PR \u7684\u4E09\u5206\u4E4B\u4E00\u3002", { yes: "3 \u500B" });
    } else if (step === 4) {
      out.set(`\\text{OP} = 3r \\Rightarrow r = ${rc} \\div 3 = ${fmt(rc / 3)}\\text{ cm}`, true,
        "\u628A\u534A\u5F91 OP \u5206\u6210\u4E09\u7B49\u4EFD\uFF1APS\u3001ST\u3001TO \u6BCF\u4E00\u6BB5\u5C31\u662F\u4E00\u500B\u5C0F\u5713\u7684\u534A\u5F91 r\u3002\u6240\u4EE5 r = OP \u00F7 3\u3002", { yes: "OP = 3r" });
    } else {
      const sd = (2 * rc) / 3;
      out.set(`\\text{\u76F4\u5F91} = 2 \\times ${fmt(rc / 3)} = ${fmt(sd)}\\text{ cm},\\qquad 3 \\times ${fmt(sd)} = ${2 * rc} = \\text{PR}\ \\checkmark`, true,
        `\u6BCF\u500B\u5C0F\u5713\u7684\u76F4\u5F91\u662F ${fmt(sd)} cm\uFF0C\u534A\u5F91\u662F ${fmt(sd / 2)} cm\u3002\u62C9\u52D5\u4E0B\u9762\u7684\u6ED1\u687F\uFF0C\u4E09\u500B\u5C0F\u5713\u6703\u8DDF\u5927\u5713\u4E00\u9F4A\u8B8A\u3002`, { yes: "\u7B54\u6848" });
    }
  }

  rSlider.on(again);
  root.append(svg, bar.el, rSlider.el, out.el);
  again();
}

/* q33: B is the centre of the large circle; A and D are the centres of two equal small circles
 * that sit outside it and touch it. Measured on pages/p05.jpg at 3 px per pt: D is up and to the
 * left of B, A up and to the right, both at the same distance, and AC is a straight line from A
 * through B to C on the large rim.
 *
 * The two facts the question gives are the two radii sums: BD = R + r = 24 (the two circles touch,
 * so their centres are one radius sum apart) and AC = AB + BC = (R + r) + R = 39. The slider lets
 * R be dragged; r and AC follow, and AC lands on 39 exactly at R = 15. */
function twoSmallCircles(root, card) {
  root.append(question(card));
  const svg = scene(560, 380);
  const out = readout();
  const bx = 282, by = 238;
  const PX_PER_CM = 6.2;
  const BD = 24;                       // cm, the printed given
  const AC = 39;                       // cm, the printed given

  const rSlider = slider({ label: "\u5927\u5713\u534A\u5F91 R\uFF08cm\uFF09", min: 10, max: 20, step: 1, value: 15, play: false });
  const bar = stepBar(7, () => again());
  const A_D = 225 * DEG;               // D: up and to the left (screen angles: y grows down)
  const A_A = 315 * DEG;               // A: up and to the right

  function again() {
    const R = rSlider.get();           // cm
    const r = BD - R;
    const step = bar.get();
    clear(svg);

    circle(svg, bx, by, R * PX_PER_CM);
    const D = [bx + (R + r) * PX_PER_CM * Math.cos(A_D), by + (R + r) * PX_PER_CM * Math.sin(A_D)];
    const A = [bx + (R + r) * PX_PER_CM * Math.cos(A_A), by + (R + r) * PX_PER_CM * Math.sin(A_A)];
    S("circle", { cx: D[0], cy: D[1], r: r * PX_PER_CM, fill: C.greenSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    S("circle", { cx: A[0], cy: A[1], r: r * PX_PER_CM, fill: C.greenSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    const Cpt = [bx - R * PX_PER_CM * Math.cos(A_A), by - R * PX_PER_CM * Math.sin(A_A)];

    if (step >= 1) {
      seg(svg, bx, by, D[0], D[1], C.green, { width: 3 });
      if (step < 4) T(svg, 251, 197, "BD", { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.green, "text-anchor": "end", stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
    }
    if (step >= 2) {
      seg(svg, A[0], A[1], Cpt[0], Cpt[1], C.red, { width: 3 });
      if (step < 4) T(svg, 313, 197, "AB", { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.red, stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
      if (step < 4) T(svg, 258, 281, "BC", { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.red, stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
    }

    const E = [bx + R * PX_PER_CM * Math.cos(A_A), by + R * PX_PER_CM * Math.sin(A_A)];
    const Fp = [bx + R * PX_PER_CM * Math.cos(A_D), by + R * PX_PER_CM * Math.sin(A_D)];
    if (step >= 4) {
      /* (b) splits the two centre lines where they cross the big rim: AE is a small radius and EC
       * the big diameter; DF is a small radius and BF the big radius - the teacher's slide. */
      const put = (a, b, txt, col, ox, oy, anchor) => T(svg,
        (a[0] + b[0]) / 2 + ox, (a[1] + b[1]) / 2 + oy, txt,
        { class: "g-lab", "font-size": 13, "font-weight": 700, fill: col, "text-anchor": anchor || "middle",
          stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
      seg(svg, A[0], A[1], E[0], E[1], C.amber, { width: 4 });
      seg(svg, E[0], E[1], Cpt[0], Cpt[1], C.blue, { width: 2, dash: "7 5" });
      seg(svg, bx, by, Fp[0], Fp[1], C.blue, { width: 3 });
      seg(svg, Fp[0], Fp[1], D[0], D[1], C.amber, { width: 4 });
      dot(svg, E[0], E[1]);
      dot(svg, Fp[0], Fp[1]);
      lab(svg, E[0] + 12, E[1] - 4, "E");
      lab(svg, Fp[0] - 20, Fp[1] - 6, "F");
      put(D, [bx, by], `${BD} cm`, C.green, 16, -12, "start");
      put([bx, by], Fp, `${R} cm`, C.blue, 16, 6, "start");
      put(D, Fp, `${BD - R} cm`, C.amber, -12, 16, "end");
      put(A, E, `${BD - R} cm`, C.amber, 18, 10, "start");
      put(E, Cpt, `${2 * R} cm`, C.blue, 22, -4, "start");
    }

    dot(svg, bx, by);
    lab(svg, bx + 10, by + 22, "B");
    dot(svg, D[0], D[1]);
    lab(svg, D[0] - 20, D[1] - 8, "D");
    dot(svg, A[0], A[1]);
    lab(svg, A[0] + 8, A[1] - 8, "A");
    dot(svg, Cpt[0], Cpt[1], C.red);
    lab(svg, Cpt[0] - 8, Cpt[1] + 24, "C", C.red);

    if (step === 0) {
      out.set("\\text{\u6C42\u5927\u5713\u7684\u76F4\u5F91\uFF0C\u4EE5\u53CA\u5C0F\u5713\u7684\u534A\u5F91}", true,
        "\u5169\u500B\u5C0F\u5713\u540C\u6A23\u5927\u5C0F\uFF0C\u90FD\u8CBC\u7740\u5927\u5713\u5916\u9762\u3002BD = 24 cm\uFF0CAC = 39 cm\u3002", { yes: "R, r" });
    } else if (step === 1) {
      out.set(`\\text{BD} = R + r = ${BD}\\text{ cm}`, true,
        "\u5169\u500B\u5713\u76F8\u5207\uFF08\u5916\u5207\uFF09\uFF0C\u5713\u5FC3\u8DDD\u96E2\u525B\u597D\u662F\u5169\u500B\u534A\u5F91\u7684\u548C\u3002", { yes: "BD = R + r" });
    } else if (step === 2) {
      out.set(`\\text{AB} = R + r = ${BD},\\quad \\text{BC} = R`, true,
        "A \u5230 B \u7684\u8DDD\u96E2\u540C BD \u4E00\u6A23\uFF08\u540C\u6A23\u662F\u5169\u500B\u534A\u5F91\u7684\u548C\uFF09\uFF1BC \u5728\u5927\u5713\u5468\u4E0A\uFF0C\u6240\u4EE5 BC \u5C31\u662F\u5927\u5713\u7684\u534A\u5F91 R\u3002", { yes: "AB, BC" });
    } else if (step === 3) {
      out.set(`\\text{AC} = ${BD} + R = ${BD + R}\\text{ cm},\\qquad R = ${AC} - ${BD} = ${AC - BD}\\text{ cm}`, true,
        `AC \u7531 AB \u52A0 BC \u63A5\u6210\uFF1A${BD} + R = ${AC}\uFF0C\u6240\u4EE5 R = ${AC - BD} cm\uFF0C\u76F4\u5F91 = ${2 * (AC - BD)} cm\u3002\u73FE\u5728\u6ED1\u687F\u7684 R = ${R} cm\uFF0CAC = ${BD + R} cm\u3002`, { yes: "R = 15" });
    } else if (step === 4) {
      out.set(`\\text{AE} = r,\\quad \\text{EC} = 2R = ${2 * R}\\text{ cm},\\quad \\text{BF} = R = ${R}\\text{ cm},\\quad \\text{DF} = r`, true,
        "\u5716\u4E0A\u7684\u56DB\u6BB5\uFF1AAE \u548C DF \u90FD\u662F\u5C0F\u5713\u534A\u5F91 r\uFF1BEC \u662F\u5927\u5713\u76F4\u5F91 2R\uFF0CBF \u662F\u5927\u5713\u534A\u5F91 R\u3002", { yes: "AE, DF = r" });
    } else if (step === 5) {
      out.set(`\\text{AE} = \\text{AC} - \\text{EC} = ${BD + R} - ${2 * R} = ${BD - R}\\text{ cm}`, true,
        "\u65B9\u6CD5\u4E00\uFF1A\u6574\u689D AC \u6E1B\u53BB\u5927\u5713\u76F4\u5F91 EC\uFF0C\u5C31\u5269\u4E0B\u5C0F\u5713\u7684\u534A\u5F91 AE\u3002", { yes: "\u65B9\u6CD5\u4E00" });
    } else if (step === 6) {
      out.set(`\\text{DF} = \\text{BD} - \\text{BF} = ${BD} - ${R} = ${BD - R}\\text{ cm}`, true,
        "\u65B9\u6CD5\u4E8C\uFF1A\u6574\u689D BD \u6E1B\u53BB\u5927\u5713\u534A\u5F91 BF\uFF0C\u5C31\u5269\u4E0B\u5C0F\u5713\u7684\u534A\u5F91 DF\u3002", { yes: "\u65B9\u6CD5\u4E8C" });
    } else {
      out.set(`r = ${BD} - R = ${BD - R}\\text{ cm},\\qquad r = ${BD} - ${AC - BD} = ${BD - (AC - BD)}\\text{ cm}`, true,
        `\u5C0F\u5713\u534A\u5F91 r = BD - R = ${BD} - ${AC - BD} = ${BD - (AC - BD)} cm\u3002\u73FE\u5728\u6ED1\u687F\u7684 R = ${R} cm\uFF0Cr = ${BD - R} cm\uFF0CAC = ${BD + R} cm\uFF1B\u62C9\u56DE R = 15\uFF0CAC \u5C31\u662F\u984C\u76EE\u7684 39 cm\u3002`, { yes: "\u7B54\u6848" });
    }
  }

  rSlider.on(again);
  root.append(svg, bar.el, rSlider.el, out.el);
  again();
}

/* q37: the circle's centre is O, PQ is a vertical diameter, and TPQR is a rectangle whose left
 * side touches the circle while its right side IS PQ. Measured on pages/p06.jpg at 3 px per pt:
 * the rectangle is one radius wide (from the left tangent across to PQ) and two radii tall, so
 * its perimeter is 2(2r + r) = 6r. The slider drags the perimeter; at 90 cm the radius is 15 cm
 * and the area is 15 x 30 = 450 cm2. */
function rectRoundCircle(root, card) {
  root.append(question(card));
  const svg = scene(560, 380);
  const out = readout();
  const ox = 322, oy = 190;
  const PX_PER_CM = 6.6;

  const pSlider = slider({ label: "\u9577\u65B9\u5F62\u7684\u5468\u754C\uFF08cm\uFF09", min: 60, max: 120, step: 6, value: 90, play: false });
  const bar = stepBar(4, () => again());

  function again() {
    const per = pSlider.get();
    const r = per / 6;                 // cm
    const R = r * PX_PER_CM;
    const step = bar.get();
    clear(svg);

    circle(svg, ox, oy, R);
    const P = [ox, oy - R], Q = [ox, oy + R];
    const Tt = [ox - R, oy - R], Rp = [ox - R, oy + R];

    if (step >= 0) {
      seg(svg, P[0], P[1], Q[0], Q[1], C.green, { width: 2.5 });
    }
    if (step >= 1) {
      for (const [a, b] of [[Tt, P], [P, Q], [Q, Rp], [Rp, Tt]]) {
        S("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: C.blue, "stroke-width": 2.5 }, svg);
      }
    }
    if (step >= 2) {
      seg(svg, Tt[0], Tt[1] - 10, P[0], P[1] - 10, C.amber, { dash: "6 4", width: 2 });
      S("path", { d: `M${Tt[0]},${Tt[1] - 16} L${Tt[0]},${Tt[1] + 6}`, stroke: C.amber, "stroke-width": 1.6 }, svg);
      S("path", { d: `M${P[0]},${P[1] - 16} L${P[0]},${P[1] + 6}`, stroke: C.amber, "stroke-width": 1.6 }, svg);
      T(svg, (Tt[0] + P[0]) / 2, Tt[1] - 22, `TP = ${fmt(r)} cm`,
        { class: "g-lab", "font-size": 13, "font-weight": 700, fill: C.amber, "text-anchor": "middle",
          stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
    }
    if (step >= 3) {
      seg(svg, ox + 12, P[1], ox + 12, Q[1], C.red, { dash: "6 4", width: 2 });
      T(svg, ox + 22, oy + 4, `PQ = 2r = ${fmt(2 * r)} cm`,
        { class: "g-lab", "font-size": 13, "font-weight": 700, fill: C.red,
          stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
    }

    dot(svg, ox, oy);
    lab(svg, ox + 9, oy + 20, "O");
    lab(svg, P[0] + 8, P[1] - 8, "P");
    lab(svg, Q[0] + 8, Q[1] + 22, "Q");
    if (step >= 1) {
      lab(svg, Tt[0] - 10, Tt[1] - 12, "T", C.ink, "end");
      lab(svg, Rp[0] - 8, Rp[1] + 20, "R", C.ink, "end");
    }
    if (step >= 4) {
      T(svg, 60, 350, `\u9762\u7A4D = ${fmt(r)} \u00D7 ${fmt(2 * r)} = ${fmt(2 * r * r)} cm\u00B2`,
        { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.green,
          stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round" });
    }

    if (step === 0) {
      out.set("\\text{\u6C42\u534A\u5F91\uFF0C\u4EE5\u53CA\u9577\u65B9\u5F62\u7684\u9762\u7A4D}", true,
        "PQ \u662F\u76F4\u5F91\u3002\u9577\u65B9\u5F62 TPQR \u7684\u53F3\u908A\u5C31\u662F PQ\uFF0C\u5DE6\u908A\u8CBC\u7740\u5713\u7684\u6700\u5DE6\u9EDE\u3002", { yes: "r, \u9762\u7A4D" });
    } else if (step === 1) {
      out.set("\\text{\u5468\u754C} = 2(\\text{TP} + \\text{PQ}) = 2(\\text{TP} + 2r)", true,
        "\u9577\u65B9\u5F62\u9AD8 = PQ = 2r\uFF0C\u5BEC = TP\u3002\u4E0B\u4E00\u6B65\u770B TP \u70BA\u4F55\u7B49\u65BC r\u3002", { yes: "\u5468\u754C = 6r" });
    } else if (step === 2) {
      out.set(`\\text{TP} = r = ${fmt(r)}\\text{ cm}`, true,
        "TP \u662F\u5207\u9EDE\u5230\u76F4\u5F91 PQ \u7684\u8DDD\u96E2\uFF0C\u7B49\u65BC\u5713\u5FC3\u5230\u5207\u9EDE\u7684\u8DDD\u96E2\uFF0C\u5373\u534A\u5F91 r\u3002", { yes: "TP = r" });
    } else if (step === 3) {
      out.set(`6r = ${per}\\ \\Rightarrow\\ r = ${fmt(r)}\\text{ cm}`, true,
        `\u5468\u754C = 2(r + 2r) = 6r = ${per}\uFF0C\u6240\u4EE5 r = ${fmt(r)} cm\uFF0C\u76F4\u5F91 = ${fmt(2 * r)} cm\u3002`, { yes: "r = 15" });
    } else {
      out.set(`\\text{\u9762\u7A4D} = r \\times 2r = ${fmt(r)} \\times ${fmt(2 * r)} = ${fmt(2 * r * r)}\\text{ cm}^2`, true,
        `\u9577\u65B9\u5F62\u5BEC ${fmt(r)} cm\u3001\u9AD8 ${fmt(2 * r)} cm\uFF0C\u9762\u7A4D = ${fmt(2 * r * r)} cm\u00B2\u3002\u62C9\u52D5\u6ED1\u687F\uFF0C\u5468\u754C\u3001\u534A\u5F91\u540C\u9762\u7A4D\u6703\u4E00\u9F4A\u8B8A\u3002`, { yes: "\u7B54\u6848" });
    }
  }

  pSlider.on(again);
  root.append(svg, bar.el, pSlider.el, out.el);
  again();
}

/* q46: every number in this picture is read from books/p5m07a/specs/fig-q46.json, which
 * maths-lead measured off pages/p09.jpg. Nothing below types a coordinate: the model (the three
 * radii, the two directions, the point on OS) is scaled by one uniform px-per-cm, the letters sit
 * at their measured page-pt centroids, and the stroke widths are the measured pt widths. The
 * page's own right-angle mark is skewed (equal arms 6.2 / 3.5 pt, one 15 deg off OS), so it is
 * redrawn as a true square with the spec's 6 pt arm. */
/* Ink-centroid correction per letter, in scene px, measured on the live render: Times' Q tail
 * drops its ink centroid below the cap centre the baseline was computed from. The other four
 * letters already land within 0.2 pt, so their entries stay at zero. */
const LETTER_NUDGE = {
  P: [0.7, 1.6],
  Q: [0.2, -1.4],
  R: [0.9, 0.2],
};

function q46Figure(root) {
  root.append(question("O 是大圓的圓心。PQ 穿過 O，OS 垂直 PQ，S 在大圓上。"
    + "小圓內切大圓於 S、外切中圓於 R。求 (a) 小圓半徑、(b) PQ 的長度、(c) 三角形 OPS 的面積。"));
  const svg = scene(392, 392);
  const slot = H("div", { class: "g-btns" });
  const note = H("p", { style: "color:#8a8f98;font-size:13px;margin:4px 0" }, ["量度規格載入中…"]);
  const out = readout();
  root.append(svg, slot, note, out.el);

  fetch(new URL("./specs/fig-q46.json", import.meta.url))
    .then((res) => { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
    .then((spec) => {
      note.textContent = "";
      const s = slider({
        label: "大圓半徑 R（cm）", min: 6, max: 12, step: 0.5,
        value: spec.model_cm.large_radius, play: false,
      });
      s.on((v) => draw(spec, v));
      slot.append(s.el);
      draw(spec, spec.model_cm.large_radius);
    })
    .catch((err) => { note.textContent = "量度規格載入失敗：" + err.message; });

  /** Redraws the whole figure at radius R. Every length is a model length times one scale K, so the
   * picture stays exact at any K; K itself is chosen per R (see the fit loop below). */
  function draw(spec, R) {
    const O0 = [196, 196];                          // centre of the 392 x 392 canvas
    const ref = spec.circles.large.c;               // the printed centre O, in page pt
    const m = spec.model_cm;
    const dirP = (m.direction_PQ_deg * Math.PI) / 180;
    /* the spec's draw rule: OS is square to PQ (the page measures 89.89 deg; the widget uses 90) */
    const dirS = dirP - Math.PI / 2;
    const rMid = m.middle_radius / m.large_radius;  // 4 / 8
    const rSmall = m.small_radius / m.large_radius; // 2 / 8
    const rOnOS = Math.hypot(m.R[0], m.R[1]) / m.large_radius;   // 6 / 8
    const rm = R * rMid, rs = R * rSmall, rp = R * rOnOS;
    const w = spec.stroke_widths_pt;
    const scaleL = R / m.large_radius;              // a letter follows the point it names

    /** Draws the whole figure at K scene px per centimetre. */
    function paint(K) {
      const q = K / spec.scale_pt_per_cm;           // scene px per page pt
      /* the spec's model_cm is in page orientation (y grows downwards), so no flip here */
      const at = (x, y) => [O0[0] + x * K, O0[1] + y * K];
      const P = at(rm * Math.cos(dirP), rm * Math.sin(dirP));
      const Q = at(-R * Math.cos(dirP), -R * Math.sin(dirP));
      const S1 = at(R * Math.cos(dirS), R * Math.sin(dirS));
      const Rp = at(rp * Math.cos(dirS), rp * Math.sin(dirS));

      /* Every element carries the inventory name from the spec as data-role, so the 14 items can
       * be counted straight off the live SVG DOM (see the inventory audit) instead of eyeballed. */
      clear(svg);
      S("circle", { cx: O0[0], cy: O0[1], r: R * K, fill: "none", stroke: C.ink, "stroke-width": w.large * q, "data-role": "circle:large" }, svg);
      S("circle", { cx: O0[0], cy: O0[1], r: rm * K, fill: "none", stroke: C.ink, "stroke-width": w.middle * q, "data-role": "circle:middle" }, svg);
      S("circle", { cx: Rp[0], cy: Rp[1], r: rs * K, fill: "none", stroke: C.ink, "stroke-width": w.small * q, "data-role": "circle:small" }, svg);
      S("line", { x1: P[0], y1: P[1], x2: Q[0], y2: Q[1], stroke: C.ink, "stroke-width": w.PQ * q, "data-role": "line:PQ" }, svg);
      S("line", { x1: O0[0], y1: O0[1], x2: S1[0], y2: S1[1], stroke: C.ink, "stroke-width": w.OS * q, "data-role": "line:OS" }, svg);
      /* PS is the hypotenuse of triangle OPS, which part (c) asks about; the page prints it and
       * round 1 of the spec missed it. Both ends are the model's P and S, so its length is 8.944 cm
       * at R = 8 — never typed. */
      S("line", { x1: P[0], y1: P[1], x2: S1[0], y2: S1[1], stroke: C.ink, "stroke-width": w.PS * q, "data-role": "line:PS" }, svg);

      /* the right angle at O, between the ray to P and the ray to S: a true square, 6 pt arms */
      const arm = 6 * q;
      const unit = (to) => {
        const dx = to[0] - O0[0], dy = to[1] - O0[1], len = Math.hypot(dx, dy) || 1;
        return [dx / len, dy / len];
      };
      const uP = unit(P), uS = unit(S1);
      S("path", {
        d: `M${O0[0] + uP[0] * arm},${O0[1] + uP[1] * arm} `
          + `L${O0[0] + (uP[0] + uS[0]) * arm},${O0[1] + (uP[1] + uS[1]) * arm} `
          + `L${O0[0] + uS[0] * arm},${O0[1] + uS[1] * arm}`,
        fill: "none", stroke: C.ink, "stroke-width": w.mark * q, "stroke-linejoin": "miter",
        "data-role": "mark:right-angle-at-O",
      }, svg);

      /* only O and R are filled dots on the page; P, Q and S are intersections */
      S("circle", { cx: O0[0], cy: O0[1], r: spec.dots.O.r * q, fill: C.ink, "data-role": "dot:O" }, svg);
      S("circle", { cx: Rp[0], cy: Rp[1], r: spec.dots.R.r * q, fill: C.ink, "data-role": "dot:R" }, svg);

      /* The five letters sit at their measured page-pt centroids, scaled with R so a letter stays
       * beside the point it names, plus the ink-centroid correction measured on this very render
       * (Times' Q carries its tail below the baseline, so its ink sits lower than the cap centre). */
      for (const ch of ["O", "P", "Q", "R", "S"]) {
        const c = spec.letters[ch].c;
        const n = LETTER_NUDGE[ch] || [0, 0];
        const x = O0[0] + (c[0] - ref[0]) * q * scaleL + n[0];
        const y = O0[1] + (c[1] - ref[1]) * q * scaleL + n[1];
        T(svg, x, y + (spec.letters.cap_height_pt * q) / 2, ch, {
          "font-size": spec.letters.font_size_pt * q,
          "font-family": "Times New Roman, Times, serif",
          "text-anchor": "middle", fill: C.ink, "data-role": "letter:" + ch,
        });
      }

      /* version stamp, bottom right, in the 16 px margin so it never covers the figure */
      const stamp = `q46 · spec ${(spec.measured_by.match(/\d{4}-\d{2}-\d{2}/) || ["2026-12-01"])[0]}`;
      T(svg, 384, 384, stamp, { "font-size": 9.5, fill: C.grey, "text-anchor": "end", "data-role": "stamp" });
    }

    /** Union bbox of the marks the figure itself draws; the version stamp is not a mark. */
    function inkExtent() {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const el of svg.querySelectorAll("circle,line,path,text")) {
        if (el.closest("defs") || el.getAttribute("data-role") === "stamp") continue;
        const b = el.getBBox();
        x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y);
        x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
      }
      return { x0, y0, x1, y1 };
    }

    /* K = 15 is the printed page's own scale, and it is the scale the residual table is measured
     * at, so R = 8 must keep it. The letters stand outside the circles, so at R = 12 a fixed 15
     * pushes Q and S past the canvas instead of shrinking it — the fit below takes the largest
     * distance from O to any mark (measured on the live DOM, never typed) and reduces K only as far
     * as needed for every mark to keep the margin. CLEAR = 17 rather than 16 because getBBox
     * ignores the stroke, whose half width is under 1 px. */
    const MAX_K = 15, CLEAR = 17;
    let K = MAX_K;
    for (let pass = 0; pass < 4; pass += 1) {
      paint(K);
      const e = inkExtent();
      const need = Math.max(e.x1 - O0[0], e.y1 - O0[1], O0[0] - e.x0, O0[1] - e.y0);
      if (need <= 196 - CLEAR) break;
      K *= (196 - CLEAR) / need;
    }
    svg.dataset.k = K.toFixed(3);

    /* the readings: every ratio comes from the spec's model, never typed */
    const f1 = (v) => v.toFixed(1);
    out.set(
      `\\text{(a) } r = R \\div 4 = ${f1(R * rSmall)}\\text{ cm},\\qquad `
      + `\\text{(b) } PQ = 1.5R = ${f1(R * (1 + rMid))}\\text{ cm},\\qquad `
      + `\\text{(c) } \\triangle OPS = R^2 \\div 4 = ${f1((R * R * rMid) / 2)}\\text{ cm}^2`,
      null,
      "figure is a sketch; the lengths come from the given radius",
      { yes: "答案" },
    );
  }
}

/* ------------------------------------------------------------------ *
 * q24: print p05 — rectangle; right cell one large circle (d = height
 * = 40 cm); left cell two equal small circles stacked (each d = 20 cm).
 * Lock: large R ≈ 141.3 px rms 0.93 on tight crop; small ≈ R/2.
 * (a) small r = 10 cm  (b) perimeter = 2*(60+40) = 200 cm.
 * ------------------------------------------------------------------ */
function q24RectStack(root) {
  root.append(question(
    "圖中兩個小圓同樣大小。大圓右側標着高度 40 cm。"
    + "（a）小圓半徑？（b）長方形周界？",
  ));
  const svg = scene(560, 340);
  const out = readout();
  const bar = stepBar(4, () => again());
  const top = 40, H = 220, left = 70, R = H / 2, Rs = R / 2;
  const div = left + R, right = div + 2 * R, cy = top + R;

  function again() {
    const step = bar.get();
    clear(svg);
    seg(svg, left, top, right, top, C.ink, { width: 2 });
    seg(svg, left, top + H, right, top + H, C.ink, { width: 2 });
    seg(svg, left, top, left, top + H, C.ink, { width: 2 });
    seg(svg, right, top, right, top + H, C.ink, { width: 2 });
    seg(svg, div, top, div, top + H, step >= 1 ? C.amber : C.ink, { width: step >= 1 ? 2.5 : 2 });

    S("circle", { cx: div + R, cy, r: R, fill: C.blueSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    S("circle", { cx: left + Rs, cy: top + Rs, r: Rs, fill: C.greenSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    S("circle", { cx: left + Rs, cy: top + 3 * Rs, r: Rs, fill: C.greenSoft, stroke: C.ink, "stroke-width": 2 }, svg);

    seg(svg, right + 28, top, right + 28, top + H, C.red, { width: 2 });
    for (const yy of [top, top + H]) seg(svg, right + 22, yy, right + 34, yy, C.red, { width: 2 });
    lab(svg, right + 38, cy + 4, "40 cm", C.red);

    if (step >= 1) {
      seg(svg, div + R, top, div + R, top + H, C.blue, { width: 3 });
      lab(svg, div + R + 8, cy - 8, "大圓直徑", C.blue);
      lab(svg, div + R - 10, cy + 20, "= 40 cm", C.blue);
    }
    if (step >= 2) {
      seg(svg, left + Rs, top, left + Rs, top + 2 * Rs, C.green, { width: 3 });
      lab(svg, left + 8, top + Rs - 8, "小圓直徑", C.green);
      lab(svg, left + 8, top + Rs + 14, "= 20 cm", C.green);
    }
    if (step >= 3) {
      seg(svg, left, top + H + 28, right, top + H + 28, C.amber, { width: 2 });
      for (const x of [left, div, right]) seg(svg, x, top + H + 22, x, top + H + 34, C.amber, { width: 2 });
      lab(svg, (left + div) / 2 - 10, top + H + 48, "20", C.amber);
      lab(svg, (div + right) / 2 - 10, top + H + 48, "40", C.amber);
      lab(svg, (left + right) / 2 - 24, top + H + 66, "寬 60 cm", C.amber);
    }

    if (step === 0) {
      out.set("\\text{高度} = 40\\text{ cm}", true,
        "長方形高度等於右邊大圓的直徑；左邊兩個小圓疊起來也剛好等於這個高度。", { yes: "認圖" });
    } else if (step === 1) {
      out.set("\\text{大圓直徑} = 40\\text{ cm}", true,
        "大圓上下貼着長方形，所以直徑 = 高度 = 40 cm。", { yes: "大圓 d = 40" });
    } else if (step === 2) {
      out.set("\\text{小圓直徑} = 40 \\div 2 = 20\\text{ cm},\\quad r = 10\\text{ cm}", true,
        "兩個相同小圓疊滿 40 cm，每個直徑 20 cm，半徑 10 cm。", { yes: "(a) 10 cm" });
    } else if (step === 3) {
      out.set("\\text{寬} = 20 + 40 = 60\\text{ cm}", true,
        "左格寬 = 小圓直徑 20 cm，右格寬 = 大圓直徑 40 cm。", { yes: "寬 60" });
    } else {
      out.set("\\text{周界} = 2 \\times (60 + 40) = 200\\text{ cm}", true,
        "長方形周界 = 2 × (長 + 寬) = 2 × (60 + 40) = 200 cm。", { yes: "(b) 200 cm" });
    }
  }

  root.append(svg, bar.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * q35: print p06 — rectangle with two identical side-by-side circles.
 * Lock: print w/h ≈ 1.98 ≈ 2 ⇒ width = 4r, height = 2r.
 * r = 15 ⇒ peri = 2*(60+30) = 180 cm (B).
 * ------------------------------------------------------------------ */
function q35TwinRect(root) {
  root.append(question(
    "長方形內有兩個相同的圓，半徑 15 cm。長方形周界是多少？"
    + " A. 1800 cm  B. 180 cm  C. 120 cm  D. 90 cm",
  ));
  const svg = scene(560, 300);
  const out = readout();
  const bar = stepBar(3, () => again());
  const rSlider = slider({ label: "半徑 r（cm）", min: 5, max: 25, step: 1, value: 15, play: false });

  function again() {
    const r = rSlider.get();
    const step = bar.get();
    const PX = 3.2;
    const R = r * PX;
    const left = 80, top = 50, cy = top + R;
    const width = 4 * R, height = 2 * R;
    clear(svg);
    S("rect", { x: left, y: top, width, height, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
    S("circle", { cx: left + R, cy, r: R, fill: C.blueSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    S("circle", { cx: left + 3 * R, cy, r: R, fill: C.blueSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    if (step >= 1) {
      seg(svg, left + R, cy, left + 2 * R, cy, C.green, { width: 3 });
      lab(svg, left + R + 8, cy - 10, `r = ${r}`, C.green);
      seg(svg, left + R, top, left + R, top + height, C.blue, { width: 2.5 });
      lab(svg, left + R + 6, cy + 18, `高 = 2r = ${2 * r}`, C.blue);
    }
    if (step >= 2) {
      seg(svg, left, top + height + 24, left + width, top + height + 24, C.amber, { width: 2 });
      for (const x of [left, left + 2 * R, left + width]) seg(svg, x, top + height + 18, x, top + height + 30, C.amber, { width: 2 });
      lab(svg, left + width / 2 - 30, top + height + 48, `寬 = 4r = ${4 * r}`, C.amber);
    }
    if (step === 0) {
      out.set(`r = ${r}\\text{ cm}`, true,
        "兩個相同的圓左右緊貼，並貼着長方形的四邊。", { yes: "認圖" });
    } else if (step === 1) {
      out.set(`\\text{高} = 2r = ${2 * r}\\text{ cm}`, true,
        "圓上下貼邊，所以長方形高度 = 直徑 = 2r。", { yes: "高 = 2r" });
    } else if (step === 2) {
      out.set(`\\text{寬} = 4r = ${4 * r}\\text{ cm}`, true,
        "兩個圓並排貼邊，寬度 = 兩個直徑 = 4r。", { yes: "寬 = 4r" });
    } else {
      out.set(`\\text{周界} = 2(4r + 2r) = 12r = ${12 * r}\\text{ cm}`, true,
        `周界 = 2 × (寬 + 高) = 2 × (${4 * r} + ${2 * r}) = ${12 * r} cm。r = 15 時是 180 cm（B）。`, { yes: "180 cm" });
    }
  }

  rSlider.on(again);
  root.append(svg, bar.el, rSlider.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * q38: print p07 — G centre; inscribed square EBCD; AG down through F
 * on EB. Lock: circle rms≈1.49; F depth ≈ −0.69R ≈ −1/√2.
 * FG is not a radius (F inside on chord EB) → not correct = B.
 * ------------------------------------------------------------------ */
function q38FgNotRadius(root) {
  root.append(question(
    "圖中 G 是圓心。哪一項不正確？"
    + " A. BD 是直徑  B. FG 是半徑  C. BC 比 BD 短  D. AG = CG",
  ));
  const svg = scene(560, 360);
  const out = readout();
  const bar = stepBar(4, () => again());
  const cx = 280, cy = 175, R = 130;
  const s = R / Math.SQRT2;

  function again() {
    const step = bar.get();
    clear(svg);
    circle(svg, cx, cy, R);
    const E = [cx - s, cy - s], B = [cx + s, cy - s], Cpt = [cx + s, cy + s], D = [cx - s, cy + s];
    const A = [cx, cy - R], F = [cx, cy - s], G = [cx, cy];

    for (const [a, b] of [[E, B], [B, Cpt], [Cpt, D], [D, E]]) {
      seg(svg, a[0], a[1], b[0], b[1], step >= 2 ? C.amber : C.ink, { width: step >= 2 ? 2.6 : 1.8 });
    }
    for (const P of [B, Cpt, D]) seg(svg, G[0], G[1], P[0], P[1], C.grey, { width: 1.4 });
    seg(svg, A[0], A[1], G[0], G[1], step >= 1 ? C.blue : C.ink, { width: step >= 1 ? 2.8 : 2 });
    if (step >= 1) {
      seg(svg, G[0], G[1], B[0], B[1], C.green, { width: 2.4 });
      seg(svg, G[0], G[1], Cpt[0], Cpt[1], C.green, { width: 2.4 });
      seg(svg, B[0], B[1], D[0], D[1], C.blue, { dash: "6 4", width: 2 });
      lab(svg, (B[0] + D[0]) / 2 + 12, (B[1] + D[1]) / 2, "BD", C.blue);
    }
    if (step >= 2) {
      seg(svg, E[0], E[1], B[0], B[1], C.amber, { width: 3.2 });
      lab(svg, (E[0] + B[0]) / 2 - 10, E[1] - 10, "EB", C.amber);
    }
    if (step >= 3) {
      seg(svg, F[0], F[1], G[0], G[1], C.red, { width: 3.2 });
      lab(svg, F[0] + 14, (F[1] + G[1]) / 2, "FG", C.red);
      T(svg, F[0] + 16, F[1] - 4, "F 在弦上", {
        class: "g-lab", "font-size": 13, "font-weight": 700, fill: C.red,
      });
    }

    dot(svg, G[0], G[1], step >= 1 ? C.blue : C.ink);
    lab(svg, G[0] + 10, G[1] + 18, "G", step >= 1 ? C.blue : C.ink);
    lab(svg, A[0] - 4, A[1] - 10, "A");
    lab(svg, E[0] - 16, E[1] - 4, "E");
    lab(svg, B[0] + 8, B[1] - 4, "B");
    lab(svg, Cpt[0] + 8, Cpt[1] + 14, "C");
    lab(svg, D[0] - 16, D[1] + 14, "D");
    dot(svg, F[0], F[1], step >= 2 ? C.amber : C.ink);
    lab(svg, F[0] - 14, F[1] - 8, "F", step >= 2 ? C.amber : C.ink);

    if (step === 0) {
      out.set("\\text{G 是圓心}", true,
        "先認圓心 G，以及內接四邊形 EBCD 與豎線 AG。", { yes: "認圖" });
    } else if (step === 1) {
      out.set("\\text{BD 過 G → 直徑；AG、BG、CG 都是半徑}", true,
        "A、B、C、D 都在圓周上且連到 G，所以 AG = BG = CG = 半徑；BD 穿過圓心，是直徑。（A、D 對；BC 是弦，比直徑 BD 短，C 對）", { yes: "半徑／直徑" });
    } else if (step === 2) {
      out.set("\\text{F = AG} \\cap \\text{EB，F 在弦 EB 上}", true,
        "F 是 AG 與正方形頂邊 EB 的交點，在圓內的弦上，不是圓周上的點。", { yes: "F 在弦上" });
    } else if (step === 3) {
      out.set("\\text{FG 不是半徑}", true,
        "半徑必須一端在圓心、另一端在圓周。F 不在圓周，所以 FG 不是半徑。", { yes: "FG ≠ 半徑" });
    } else {
      out.set("\\text{not correct} = \\text{B}", true,
        "不正確的是 B（FG is the radius）。A、C、D 都正確。", { yes: "B" });
    }
  }

  root.append(svg, bar.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * q43: three equal tangent circles; A,B,C centres; peri(△ABC)=54.
 * Each side = 2r = d ⇒ d = 54/3 = 18 cm.
 * ------------------------------------------------------------------ */
function q43ThreeTangent(root) {
  root.append(question(
    "三個相同的圓，A、B、C 是圓心。△ABC 周界 54 cm。直徑是多少？",
  ));
  const svg = scene(560, 360);
  const out = readout();
  const bar = stepBar(3, () => again());
  const periSlider = slider({ label: "△ABC 周界（cm）", min: 30, max: 90, step: 6, value: 54, play: false });

  function again() {
    const peri = periSlider.get();
    const d = peri / 3;
    const r = d / 2;
    const step = bar.get();
    const PX = 4.2;
    const R = r * PX;
    const By = 260, Bx = 180, Cx = 180 + 2 * R, Cy = 260;
    const Ax = (Bx + Cx) / 2, Ay = By - R * Math.sqrt(3);
    clear(svg);
    for (const [cx0, cy0] of [[Ax, Ay], [Bx, By], [Cx, Cy]]) {
      S("circle", { cx: cx0, cy: cy0, r: R, fill: C.blueSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    }
    if (step >= 1) {
      for (const [a, b] of [[[Ax, Ay], [Bx, By]], [[Ax, Ay], [Cx, Cy]], [[Bx, By], [Cx, Cy]]]) {
        seg(svg, a[0], a[1], b[0], b[1], C.amber, { width: 2.8 });
      }
    }
    if (step >= 2) {
      seg(svg, Bx, By + 28, Cx, Cy + 28, C.green, { width: 2.5 });
      for (const x of [Bx, Cx]) seg(svg, x, By + 22, x, By + 34, C.green, { width: 2 });
      lab(svg, (Bx + Cx) / 2 - 36, By + 52, `BC = 2r = ${fmt(d)} cm`, C.green);
    }
    for (const [p, name] of [[[Ax, Ay], "A"], [[Bx, By], "B"], [[Cx, Cy], "C"]]) {
      dot(svg, p[0], p[1]);
      lab(svg, p[0] + 8, p[1] - 8, name);
    }

    if (step === 0) {
      out.set("\\text{三圓相同且兩兩外切}", true,
        "A、B、C 是三個相同圓的圓心，圓與圓外切。", { yes: "認圖" });
    } else if (step === 1) {
      out.set("\\text{AB} = \\text{BC} = \\text{CA} = 2r", true,
        "外切時圓心距 = 兩半徑之和 = 2r = 直徑。所以 △ABC 是等邊三角形。", { yes: "邊 = 直徑" });
    } else if (step === 2) {
      out.set(`\\text{周界} = 3 \\times 2r = ${peri}\\text{ cm}`, true,
        `三邊都是直徑，周界 = 3 × 直徑 = ${peri} cm。`, { yes: "3d = 周界" });
    } else {
      out.set(`\\text{直徑} = ${peri} \\div 3 = ${fmt(d)}\\text{ cm}`, true,
        `直徑 = 周界 ÷ 3 = ${peri} ÷ 3 = ${fmt(d)} cm。`, { yes: "18 cm" });
    }
  }

  periSlider.on(again);
  root.append(svg, bar.el, periSlider.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * q44: print p08 — X large, Y small; R_X = 3 R_Y; BCXY rectangle.
 * Print lock 2026-12-06 v251 (crops/q44_final_tight.jpg):
 *   X_rim rms≈1.18; Y_rim rms≈1.19; XY/XC/YB/BC ink mean <0.4;
 *   A = YB ∩ small lower rim (6 o'clock), ink_dist≈0.52 px
 *   (letter "A" is a label to the RIGHT of the point — not locked).
 *   gate max ≈1.19 px ≤ 1.5. Overlay: overlays/q44_v251_lock.png
 * Scene: taller canvas + X placed so large top arc clears margin
 * (keep v250 scene(560,420); old 560×340 clipped Rl=105 above y=0).
 * A = [Yx, Yy+Rs] on YB — NOT the 3 o'clock east rim (v250 trap).
 * XY = R+r = 10; height = R = 7.5; peri = 35. ANS unchanged.
 * ------------------------------------------------------------------ */
function q44BCXY(root) {
  root.append(question(
    "X、Y 是圓心。小圓半徑 2.5 m，大圓半徑是小圓的 3 倍。BCXY 是長方形。"
    + "（a）BC 與 XY？（b）BCXY 周界？",
  ));
  // Height must fit 2R + margins at slider max r=5 (R=15·PX).
  const svg = scene(560, 420);
  const out = readout();
  const bar = stepBar(4, () => again());
  const rSlider = slider({ label: "小圓半徑 r（m）", min: 1, max: 5, step: 0.5, value: 2.5, play: false });
  const M = 18;          // canvas margin (px)
  const PX = 12.5;       // scene px per metre; keeps r≤5 fully inside

  function again() {
    const rs = rSlider.get();
    const rl = 3 * rs;
    const step = bar.get();
    const Rs = rs * PX, Rl = rl * PX;
    // Place X so the large top arc clears the top margin: Xy = M + Rl
    const X = [M + Rl, M + Rl];
    const Y = [X[0] + Rl + Rs, X[1]];
    const Cpt = [X[0], X[1] + Rl], B = [Y[0], Y[1] + Rl];
    // Print: A = YB ∩ small lower arc (6 o'clock). Letter A sits to the
    // right of that point — do NOT lock letter ink (v250 trap = 3 o'clock).
    const A = [Y[0], Y[1] + Rs];
    clear(svg);
    S("circle", { cx: X[0], cy: X[1], r: Rl, fill: C.blueSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    S("circle", { cx: Y[0], cy: Y[1], r: Rs, fill: C.greenSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    S("path", {
      d: `M${X[0]},${X[1]} L${Y[0]},${Y[1]} L${B[0]},${B[1]} L${Cpt[0]},${Cpt[1]} Z`,
      fill: "rgba(255,200,80,0.18)", stroke: step >= 2 ? C.amber : C.ink, "stroke-width": 2.4,
    }, svg);

    if (step >= 1) {
      // R along upper-left radius (NW), away from XY label band
      const ux = X[0] - Rl * 0.70, uy = X[1] - Rl * 0.70;
      seg(svg, X[0], X[1], ux, uy, C.blue, { width: 3 });
      lab(svg, ux - 8, uy - 6, `R = ${fmt(rl)}`, C.blue);
      // r along YA (south to A on YB) — print radius ending at A
      seg(svg, Y[0], Y[1], A[0], A[1], C.green, { width: 3 });
      lab(svg, Y[0] + 10, (Y[1] + A[1]) / 2 + 4, `r = ${fmt(rs)}`, C.green);
    }
    if (step >= 2) {
      seg(svg, X[0], X[1], Y[0], Y[1], C.amber, { width: 3 });
      // XY label ABOVE the chord, clear of R/r labels
      lab(svg, (X[0] + Y[0]) / 2 - 28, X[1] - 22, `XY = ${fmt(rl + rs)}`, C.amber);
      seg(svg, X[0], X[1], Cpt[0], Cpt[1], C.red, { width: 2.5 });
      lab(svg, X[0] - 56, (X[1] + Cpt[1]) / 2 + 4, `高 ${fmt(rl)}`, C.red);
    }
    if (step >= 3) {
      seg(svg, Cpt[0], Cpt[1] + 18, B[0], B[1] + 18, C.amber, { width: 2.5 });
      lab(svg, (Cpt[0] + B[0]) / 2 - 28, Cpt[1] + 40, `BC = XY = ${fmt(rl + rs)}`, C.amber);
    }

    dot(svg, X[0], X[1]); lab(svg, X[0] - 16, X[1] - 8, "X");
    dot(svg, Y[0], Y[1]); lab(svg, Y[0] - 4, Y[1] - 14, "Y");
    lab(svg, Cpt[0] - 14, Cpt[1] + 16, "C");
    lab(svg, B[0] + 6, B[1] + 16, "B");
    // Letter A to the RIGHT of the 6 o'clock point (matches print label)
    dot(svg, A[0], A[1]); lab(svg, A[0] + 10, A[1] + 4, "A");

    if (step === 0) {
      out.set(`r = ${fmt(rs)}\\text{ m},\\quad R = 3r`, true,
        "大圓圓心 X、小圓圓心 Y；兩圓外切；BCXY 是長方形。A 在小圓正下方（YB 與下弧交點）。", { yes: "認圖" });
    } else if (step === 1) {
      out.set(`R = 3 \\times ${fmt(rs)} = ${fmt(rl)}\\text{ m}`, true,
        "大圓半徑是小圓的 3 倍。", { yes: "R = 7.5" });
    } else if (step === 2) {
      out.set(`\\text{XY} = R + r = ${fmt(rl + rs)}\\text{ m},\\quad \\text{高} = R = ${fmt(rl)}\\text{ m}`, true,
        "外切時 XY = R + r；長方形高度 = XC = 大圓半徑 R。", { yes: "XY, 高" });
    } else if (step === 3) {
      out.set(`\\text{BC} = \\text{XY} = ${fmt(rl + rs)}\\text{ m}`, true,
        "長方形對邊相等，所以 BC = XY。", { yes: "(a) 10 m" });
    } else {
      out.set(`\\text{周界} = 2(${fmt(rl + rs)} + ${fmt(rl)}) = ${fmt(2 * (rl + rs + rl))}\\text{ m}`, true,
        `周界 = 2 × (XY + 高) = 2 × (${fmt(rl + rs)} + ${fmt(rl)}) = ${fmt(2 * (2 * rl + rs))} m。`, { yes: "(b) 35 m" });
    }
  }

  rSlider.on(again);
  root.append(svg, bar.el, rSlider.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * q45: nested A⊃B⊃C sharing left tangent; Q = centre of A on rim of B;
 * P = centre of B on rim of C. Lock: left_spread≈1.1 px; ratios ≈ 1/2.
 * d_A = 26 ⇒ r_C = 26/8 = 3.25 cm.
 * ------------------------------------------------------------------ */
function q45NestedHalve(root) {
  root.append(question(
    "P 是圓 B 的圓心，Q 是圓 A 的圓心。圓 A 直徑 26 cm。圓 C 的半徑是多少？",
  ));
  const svg = scene(560, 340);
  const out = readout();
  const bar = stepBar(4, () => again());
  const dSlider = slider({ label: "圓 A 直徑（cm）", min: 8, max: 40, step: 2, value: 26, play: false });

  function again() {
    const dA = dSlider.get();
    const rA = dA / 2, rB = rA / 2, rC = rB / 2;
    const step = bar.get();
    const PX = 8.5;
    const RA = rA * PX, RB = rB * PX, RC = rC * PX;
    const left = 70, cy = 170;
    const Q = [left + RA, cy];
    const P = [left + RB, cy];
    const Oc = [left + RC, cy];
    clear(svg);
    S("circle", { cx: Q[0], cy: Q[1], r: RA, fill: "none", stroke: C.ink, "stroke-width": 2.2 }, svg);
    S("circle", { cx: P[0], cy: P[1], r: RB, fill: C.blueSoft, stroke: C.ink, "stroke-width": 2 }, svg);
    S("circle", { cx: Oc[0], cy: Oc[1], r: RC, fill: C.greenSoft, stroke: C.ink, "stroke-width": 2 }, svg);

    // Diameter line through shared left contact and centres (print has this ink).
    seg(svg, left, cy, left + 2 * RA, cy, step >= 1 ? C.amber : C.grey, { width: step >= 1 ? 2.4 : 1.5 });

    /* Print p09 labels — always on (step 0 too): A outside top-right of large rim;
     * B above B's top arc; C inside small circle (leftish); P/Q as X at centres of B/A
     * with letters to the RIGHT of the mark (print lock). */
    lab(svg, Q[0] + RA * 0.55, cy - RA * 0.72, "A", C.ink);
    lab(svg, P[0] - 4, cy - RB - 14, "B", C.ink);
    lab(svg, Oc[0] - RC * 0.25, cy - 6, "C", C.ink);
    // X marks at Q (centre of A = right rim of B) and P (centre of B = right rim of C)
    seg(svg, Q[0] - 5, Q[1] - 5, Q[0] + 5, Q[1] + 5, C.ink, { width: 1.8 });
    seg(svg, Q[0] - 5, Q[1] + 5, Q[0] + 5, Q[1] - 5, C.ink, { width: 1.8 });
    seg(svg, P[0] - 5, P[1] - 5, P[0] + 5, P[1] + 5, C.ink, { width: 1.8 });
    seg(svg, P[0] - 5, P[1] + 5, P[0] + 5, P[1] - 5, C.ink, { width: 1.8 });
    T(svg, Q[0] + 10, Q[1] + 5, "Q", { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.ink });
    T(svg, P[0] + 10, P[1] + 5, "P", { class: "g-lab", "font-size": 15, "font-weight": 700, fill: C.ink });

    if (step >= 2) {
      seg(svg, left, cy - 28, left + 2 * RA, cy - 28, C.red, { width: 2 });
      lab(svg, left + RA - 30, cy - 40, `直徑 A = ${dA} cm`, C.red);
      lab(svg, P[0] - 40, cy + 40, "Q 在圓 B 上", C.amber);
    }
    if (step >= 3) {
      lab(svg, Oc[0] - 30, cy + 56, "P 在圓 C 上", C.blue);
      seg(svg, left, cy + 70, left + 2 * RC, cy + 70, C.green, { width: 2 });
      lab(svg, left + RC - 20, cy + 88, "2r_C", C.green);
    }

    if (step === 0) {
      out.set("\\text{A} \\supset \\text{B} \\supset \\text{C}\\text{，左側相切}", true,
        "三個圓左邊貼齊；Q 是 A 的圓心，P 是 B 的圓心。", { yes: "認圖" });
    } else if (step === 1) {
      out.set("\\text{Q 在 B 上} \\Rightarrow r_B = r_A / 2", true,
        "Q 既是 A 的圓心，又在 B 的圓周上，且左端對齊，所以 B 的直徑 = A 的半徑。", { yes: "B 減半" });
    } else if (step === 2) {
      out.set("\\text{P 在 C 上} \\Rightarrow r_C = r_B / 2 = r_A / 4", true,
        "同理，P 在 C 的圓周上，C 的直徑 = B 的半徑，所以半徑再減半。", { yes: "C 再半" });
    } else if (step === 3) {
      out.set(`r_A = ${dA}/2 = ${fmt(rA)},\\quad r_C = r_A/4 = ${fmt(rC)}`, true,
        `r_C = 直徑 A ÷ 2 ÷ 2 ÷ 2 = ${dA} ÷ 8 = ${fmt(rC)} cm。`, { yes: "÷8" });
    } else {
      out.set(`r_C = ${fmt(rC)}\\text{ cm}`, true,
        `圓 C 的半徑是 ${fmt(rC)} cm。`, { yes: "3.25 cm" });
    }
  }

  dSlider.on(again);
  root.append(svg, bar.el, dSlider.el, out.el);
  again();
}


const REGISTRY = {
  q1: (root) => circleParts(root, "每一條直徑都穿過圓內同一個點。這個點叫做什麼？"),
  q2: (root) => circleParts(root, "由圓心畫到圓周的線段，叫做什麼？"),

  q10: (root) => radiusDiameter(root, "直徑的長度是半徑的多少倍？"),
  q11: (root) => orQrIdentify(root),
  q13: (root) => radiusDiameter(root, "半徑是直徑的一半，還是兩倍？", 6),
  q18: (root) => sixCircles(root, "Q18 的圓是 A。在圖中找出它：半徑 3 cm，直徑是多少？", "A"),
  q19: (root) => sixCircles(root, "Q19 的圓是 B。在圖中找出它：半徑 2 cm，直徑是多少？", "B"),
  q20: (root) => sixCircles(root, "Q20 的圓是 C。在圖中找出它：半徑 5 cm，直徑是多少？", "C"),
  q21: (root) => sixCircles(root, "Q21 的圓是 D。圖中寫着直徑 3 cm：它的半徑是多少？", "D", "r"),
  q22: (root) => sixCircles(root, "Q22 的圓是 E。在圖中找出它：半徑 3 cm，直徑是多少？", "E"),
  q23: (root) => sixCircles(root, "Q23 的圓是 F。在圖中找出它：半徑 6 cm，直徑是多少？", "F"),

  q12: (root) => beAcTrueFalse(root),
  q34: (root) => ayNotDiameter(root),
  q25: (root) => threeInDiameter(root, "O 是大圓的圓心，OQ 是 9 cm。三個同樣大小的小圓的直徑排在直徑 PR 上。小圓的半徑是多少？"),  q25: (root) => threeInDiameter(root, "O 是大圓的圓心，OQ 是 9 cm。三個同樣大小的小圓的直徑排在直徑 PR 上。小圓的半徑是多少？"),
  q33: (root) => twoSmallCircles(root, "A 點和 D 點是兩個同樣大小小圓的圓心，B 點是大圓的圓心。BD = 24 cm，AC = 39 cm。大圓直徑和小圓半徑各是多少？"),  q33: (root) => twoSmallCircles(root, "A 點和 D 點是兩個同樣大小小圓的圓心，B 點是大圓的圓心。BD = 24 cm，AC = 39 cm。大圓直徑和小圓半徑各是多少？"),
  q37: (root) => rectRoundCircle(root, "O 是圓心，PQ 是直徑。長方形 TPQR 的周界是 90 cm。半徑和長方形面積各是多少？"),
  q46: (root) => q46Figure(root),

  q36: (root) => circlesInRow(root, "四個相同的圓，直徑 24 cm。圖中每個圓都經過下一個圓的圓心。AB 有多長？", { count: 4, start: 12, overlap: true }),
  hw12: (root) => circlesInRow(root, "五個等圓，每個半徑 12 cm。AB 有多長？", { count: 5, start: 12 }),

  q24: (root) => q24RectStack(root),
  q35: (root) => q35TwinRect(root),
  q38: (root) => q38FgNotRadius(root),
  q43: (root) => q43ThreeTangent(root),
  q44: (root) => q44BCXY(root),
  q45: (root) => q45NestedHalve(root),

  q40: (root) => overlapCircles(root, "兩個圓互相穿過對方的圓心，PQ = 48 cm。求半徑與菱形周界。"),
};

export function hasGraphic(id) {
  return Boolean(REGISTRY[id]);
}

export function mountGraphic(id, root) {
  REGISTRY[id]?.(root);
}

