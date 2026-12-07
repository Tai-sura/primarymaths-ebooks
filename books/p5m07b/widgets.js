/**
 * Interactive graphics for P5 Maths 07 Circles (B).
 * House rules: docs/03-authoring-style.md §5.
 *
 * Fill-in figures q11–q17 each get their own widget (nested radii, diameter row, the WXYZ
 * trapezium of four tangent circles, the AB rhombus, the inscribed hexagon). Long questions
 * q18–q29 share one tangent model: centres are placed from the tangency itself - touching
 * circles one radius-sum apart, a contained circle one radius-difference apart - so nothing
 * on the canvas can drift away from the geometry.
 *
 *   q11  nested P/Q/R, middle radius 8 → small 4, large diameter 32
 *   q12  MN through 3 equal small circles r = 3 → large diameter 18
 *   q13–15  2 small r = 13 + 2 large r = 17; WXYZ trapezium (d = 34, WZ = 30, peri = 120)
 *   q16  two equal circles, each centre on the other, r = 8 → shaded peri = 32
 *   q17  hexagon of 6 equilateral triangles side 24 → peri 144, diameter 48
 *   q18  concentric: R = 30, small diameter 36, find RS          (RS = R - d/2)
 *   q19  three mutually tangent: r = 8, 16, 24, triangle FGH      (perimeter = 96)
 *   q20  2 equal overlapping circles in a rectangle (d=14 → area 294) — stepped
 *   q21  4 equal circles in a square (area 100 → d = 5) — stepped
 *   q22  diameter AC ⊥ radius BO; area of triangle ABC
 *   q23  two large R and two small r = 9 round a rhombus, 84 cm   (side 21 -> R = 12)
 *   q24  large / medium / small, XY = 20, triangle XYZ = 60       (medium radius 10 -> square 100)
 *   q25  big circle with four equal circles centred on its rim    (PO = 3.2, PR = 6.4)
 *   q26  2 large + 2 small centres → trapezium — stepped
 *   q27  3 concentric circles, radii 1:2:3 — stepped
 *   q28  three equal circles overlapping by 4, small circle inside (AC = 20, small d = 10)
 *   q29  two squares + inscribed circles; YW diameter of circle X
 *
 * The slider moves one radius (or side); every length on the canvas and in the reading is
 * recomputed from it. Draw each quantity once; keep unrounded internals.
 */

import { C, S, T, H, fmt, scene, clear, slider, readout, question, buttonRow, regular } from "../../engine/widgets/kit.js";

const B7W = 560, B7H = 350;

function circleD(svg, cx, cy, r, fill) {
  S("circle", { cx, cy, r, fill, stroke: C.ink, "stroke-width": 2 }, svg);
}

function dotD(svg, x, y, col = C.ink) {
  S("circle", { cx: x, cy: y, r: 4, fill: col, stroke: "#fff", "stroke-width": 1.5 }, svg);
}

function labD(svg, x, y, text, col = C.ink, anchor = "middle") {
  T(svg, x, y, text, {
    class: "g-lab", "font-size": 15, "font-weight": 700, fill: col, "text-anchor": anchor,
    stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round",
  });
}

function segD(svg, x1, y1, x2, y2, col = C.ink, w = 2, dash = "") {
  S("line", { x1, y1, x2, y2, stroke: col, "stroke-width": w, "stroke-dasharray": dash }, svg);
}

/** A measured length: the line, a tick at each end, the value in the middle. */
function dimD(svg, x1, y1, x2, y2, text, col = C.ink, offX = 0, offY = -8) {
  segD(svg, x1, y1, x2, y2, col, 1.4);
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a);
  for (const [x, y] of [[x1, y1], [x2, y2]]) {
    segD(svg, x - nx * 5 + Math.cos(a) * 0, y - ny * 5, x + nx * 5, y + ny * 5, col, 1.4);
  }
  labD(svg, (x1 + x2) / 2 + offX, (y1 + y2) / 2 + offY, text, col);
}

/** Three circles touching each other: the centres are one radius-sum apart, so SSS fixes the
 * triangle up to reflection. A at (0,0), B at (c,0), C above the line AB. */
function triangleCentres(ra, rb, rc) {
  const ab = ra + rb, ac = ra + rc, bc = rb + rc;
  const x = (ac * ac + ab * ab - bc * bc) / (2 * ab);
  const y = Math.sqrt(Math.max(0, ac * ac - x * x));
  return [[0, 0], [ab, 0], [x, y]];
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

const PRESETS = ["q18", "q19", "q22", "q23", "q24", "q25", "q28", "q29"];

function tangentModel(root, start) {
  /* Each question is its own widget, so each gets its own sentence: there is no preset bar and,
   * for q28, the slider moves the overlap rather than a radius (maths-lead, 2026-11-30). */
  const BLURB = {
    q18: "大圓半徑 30 cm，小圓直徑 = d（用滑桿改）；PQ、QR 都是半徑，所以 RS = 30 − d ÷ 2。",
    q19: "橙圓半徑 8、綠圓半徑 = r（用滑桿改）、藍圓直徑 48；三圓兩兩相切，所以 FG = r + 8、FH = r + 24、GH = 32。",
    q22: "AC 是圓的直徑，BO 是半徑而且垂直 AC，所以三角形 ABC 的面積 = AC × BO ÷ 2 = 32 × 16 ÷ 2 = 256 cm²（用滑桿改半徑）。",
    q23: "菱形每邊 = R + 9，周界 84 → 邊 21 → R = 12（用滑桿改 R）。",
    q24: "這幅圖照印刷原圖畫：三個圓兩兩相切，依圖三個圓心相距 25、15、20 cm，所以三個半徑是 10、15、5 cm。"
      + "題目給的 XY = 20 cm 和周界 60 cm 只定出中圓半徑 = 10 cm；這幅圖的形狀固定，冇嘢可以拉，所以不設滑桿。",
    q25: "P、M 都在大圓周上，所以 PO = OM = 大圓半徑；PR = 2 × OM（用滑桿改大圓半徑）。",
    q28: "三個大圓半徑都是 7 cm，相鄰兩圓重疊 = v（用滑桿改），所以圓心距 BC = 14 − v；AC = 2 × BC；小圓直徑 = BC。",
    q29: "兩個正方形一樣大，邊長 = s（用滑桿改）；兩圓各自內切於左上格與右下格，半徑 = s ÷ 2；Y、W 在圓 X 上，YW 是直徑。",
  };
  root.append(question(BLURB[start] || BLURB.q18));
  const svg = scene(B7W, B7H);
  const out = readout();

  let id = PRESETS.includes(start) ? start : "q18";
  let v = 0;                                    // the slider's value, in cm (or cm of overlap)
  /* Per-question teaching steps (q18/19/22–25). q28/q29 stay flat.
   * Length lock / print geometry unchanged; steps stage labels, highlights, readout. */
  const STEP_MAX = { q18: 3, q19: 3, q22: 3, q23: 3, q24: 3, q25: 3 };
  const bar = STEP_MAX[id] != null ? stepBar(STEP_MAX[id], () => again()) : null;

  const SLIDE = {
    q18: { label: "小圓直徑 d（cm）", min: 6, max: 56, step: 2, value: 36 },
    q19: { label: "綠圓半徑（cm）", min: 10, max: 24, step: 1, value: 16 },
    q22: { label: "圓半徑（cm）", min: 8, max: 24, step: 1, value: 16 },
    q23: { label: "大圓半徑 R（cm）", min: 6, max: 20, step: 1, value: 12 },
    q24: { label: "中圓半徑（cm）", min: 5, max: 15, step: 1, value: 10 },
    q25: { label: "大圓半徑 OM（cm）", min: 2, max: 5.5, step: 0.1, value: 3.2 },
    q28: { label: "兩圓重疊（cm）", min: 2, max: 6, step: 0.5, value: 4 },
    q29: { label: "正方形邊長 s（cm）", min: 2, max: 10, step: 0.5, value: 7 },
  };

  /* One slider per preset - min, max, step and label are fixed when a slider is built, so a
   * single shared control would clamp q25's 3.2 to q18's minimum of 6 and keep q18's label. */
  const SLIDERS = {};
  for (const p of PRESETS) {
    if (p === "q24") continue;             // the three radii are forced; nothing to drag
    const s = slider(SLIDE[p]);
    s.on((val) => { if (p === id) { v = val; again(); } });
    s.el.hidden = p !== id;
    s.el.style.display = p === id ? "" : "none";
    SLIDERS[p] = s;
  }

  function sync() {
    /* q24: rZ + rX = 25, rZ + rY = 15, rX + rY = 20 has the single solution 10/15/5
     * (maths-lead, 2026-11-30), so its figure is fixed and it has no slider. */
    v = SLIDE[id].value;
    for (const p of PRESETS) {
      const s = SLIDERS[p];
      if (!s) continue;
      const on = p === id;
      s.el.hidden = !on;
      s.el.style.display = on ? "" : "none";
    }
  }

  const cx = 280, cy = 182;
  const px = (cm, k) => cm * k;

  function again() {
    clear(svg);
    const f = fmt;
    const step = bar ? bar.get() : 99;           // no bar → show full figure
    if (id === "q18") {
      /* Concentric: both circles share Q, so RS is what is left of the radius after QR. */
      const R = 30, r = v / 2, k = 230 / (2 * R);
      circleD(svg, cx, cy, R * k, "#f7c27a");
      if (step >= 1) circleD(svg, cx, cy, r * k, "#ffd95e");
      dotD(svg, cx, cy);
      labD(svg, cx + 2, cy - 14, "Q");
      if (step >= 2) {
        segD(svg, cx - R * k, cy, cx + R * k, cy);
        dotD(svg, cx - R * k, cy); dotD(svg, cx + r * k, cy); dotD(svg, cx + R * k, cy);
        labD(svg, cx - R * k - 12, cy - 8, "P", C.ink, "end");
        labD(svg, cx + r * k + 10, cy - 10, "R", C.ink, "start");
        labD(svg, cx + R * k + 12, cy - 8, "S", C.ink, "start");
      }
      if (step >= 3) {
        segD(svg, cx, cy, cx + r * k, cy, C.blue, 2.4);
        labD(svg, cx + r * k / 2, cy - 16, `QR = ${f(r)}`, C.blue);
        dimD(svg, cx + r * k, cy + 30, cx + R * k, cy + 30, `RS = ${f(30 - r)} cm`, C.red, 0, 20);
      }
      if (step === 0) {
        out.set(`\\text{large circle, centre } Q,\\ R = 30\\text{ cm}`, true,
          "先認大圓：圓心 Q，半徑 30 cm。小圓稍後畫在同一個圓心上。", { yes: "大圓" });
      } else if (step === 1) {
        out.set(`\\text{small diameter } d = ${f(v)}\\text{ cm}`, true,
          `加上小圓（同一圓心 Q）。小圓直徑 d = ${f(v)} cm，所以小圓半徑 = d ÷ 2。`, { yes: "小圓" });
      } else if (step === 2) {
        out.set(`P,Q,R,S\\ \\text{on one diameter}`, true,
          "直徑上依序是 P、Q、R、S：PQ 是大圓半徑，QR 是小圓半徑，RS 就是剩下的一段。", { yes: "直徑" });
      } else {
        out.set(`\\text{RS} = ${R} - ${v} \\div 2 = ${f(R - r)}\\text{ cm}`, true,
          `PQ 是大圓半徑 ${R} cm；QR 是小圓半徑 ${f(r)} cm（直徑 ${v} cm 的一半）。兩個圓同一個圓心，所以 RS 就是大圓半徑減小圓半徑。`,
          { yes: "RS" });
      }
    } else if (id === "q19") {
      /* Three circles each touching the other two: every side of FGH is a radius sum. */
      const rg = v, ro = 8, rb = 24;
      const FG = rg + ro, FH = rg + rb, GH = ro + rb;
      const all = [rg, ro, rb];
      const kk = 250 / (FH + 30);                       // one scale for the whole figure
      /* G bottom left, H to its right, F above - the printed arrangement. The three centres are
       * one radius-sum apart, so every side of FGH stays a radius sum for any slider value. */
      const tri = triangleCentres(ro, rb, rg);           // G at the origin, H on the x axis, F above
      const G = [cx - 110 + tri[0][0] * kk, cy + 70 - tri[0][1] * kk];
      const H = [cx - 110 + tri[1][0] * kk, cy + 70 - tri[1][1] * kk];
      const F = [cx - 110 + tri[2][0] * kk, cy + 70 - tri[2][1] * kk];
      const P = [F, G, H];
      const col = ["#8fd18a", "#f5b25a", "#59c3e0"];
      for (let i = 0; i < 3; i++) circleD(svg, P[i][0], P[i][1], all[i] * kk, col[i]);
      const names = ["F", "G", "H"];
      if (step >= 1) {
        for (let i = 0; i < 3; i++) { dotD(svg, P[i][0], P[i][1]); labD(svg, P[i][0] - 14, P[i][1] - 6, names[i]); }
      }
      if (step >= 2) {
        segD(svg, P[0][0], P[0][1], P[1][0], P[1][1], C.ink, 1.6);
        segD(svg, P[0][0], P[0][1], P[2][0], P[2][1], C.ink, 1.6);
        segD(svg, P[1][0], P[1][1], P[2][0], P[2][1], C.ink, 1.6);
        labD(svg, (P[0][0] + P[1][0]) / 2 - 14, (P[0][1] + P[1][1]) / 2, `${f(FG)}`, C.blue);
        labD(svg, (P[0][0] + P[2][0]) / 2 + 10, (P[0][1] + P[2][1]) / 2 - 12, `${f(FH)}`, C.pink);
        labD(svg, (P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2 + 24, `${f(GH)}`, C.green);
      }
      if (step === 0) {
        out.set(`\\text{3 mutually tangent circles}`, true,
          "先認三圓：橙圓半徑 8、綠圓半徑用滑桿改、藍圓直徑 48（半徑 24）。每兩圓都外切。", { yes: "認圓" });
      } else if (step === 1) {
        out.set(`F,G,H = \\text{centres}`, true,
          "標出三個圓心 F、G、H；稍後連線就得到三角形 FGH。", { yes: "圓心" });
      } else if (step === 2) {
        out.set(`FG = r+8,\\ FH = r+24,\\ GH = 32`, true,
          `每兩圓相切，所以每邊都是半徑和：FG = ${f(FG)}、FH = ${f(FH)}、GH = ${f(GH)}。`, { yes: "邊長" });
      } else {
        out.set(`\\text{perimeter} = ${f(FG)} + ${f(FH)} + ${f(GH)} = ${f(FG + FH + GH)}\\text{ cm}`, true,
          `橙圓半徑 8、綠圓半徑 ${rg}、藍圓直徑 48（半徑 24）。每兩圓相切，所以 FGH 每邊都是一個半徑和：FG = ${f(FG)}、FH = ${f(FH)}、GH = ${f(GH)}。`,
          { yes: "周界" });
      }
    } else if (id === "q22") {
      /* Traced from pages/p06.jpg per specs/fig-q22.json: O (478.46,204.00), A (478.48,146.11),
       * B (420.58,203.81), C (478.43,261.88), r 57.88 pt. One similarity transform only:
       * every element is a measured page-pt value scaled by k and shifted by the canvas offset. */
      const SC = 2.2, OX = 280, OY = 175;              // px per pt, canvas offset
      const k = v / 16.0;                              // slider in cm; the page is drawn at 16 cm
      const px = (p1) => OX + (p1[0] - 478.46) * SC * k;
      const py = (p1) => OY + (p1[1] - 204.00) * SC * k;
      const O = [478.46, 204.00], A = [478.48, 146.11], B = [420.58, 203.81], Cc = [478.43, 261.88];
      S("circle", { cx: px(O), cy: py(O), r: 57.0 * SC * k, fill: "#fff", stroke: C.ink, "stroke-width": 1.8 }, svg);
      for (const [p1, p2] of [[A, Cc], [B, O], [A, B], [B, Cc]]) {
        segD(svg, px(p1), py(p1), px(p2), py(p2), C.ink, 1.8);
      }
      /* the right angle sits up-LEFT of O, between OA (up) and OB (left): arms 6.15 pt,
       * stroke 0.98 pt, as measured (printed ink bbox x 472.33-477.33, y 197.67-203.00) */
      const arms = 6.15, sz = arms * SC * k;
      const r1 = [px(O), py(O) - sz], r2 = [px(O) - sz, py(O) - sz], r3 = [px(O) - sz, py(O)];
      S("path", { d: `M${r1[0]},${r1[1]} L${r2[0]},${r2[1]} L${r3[0]},${r3[1]}`, fill: "none", stroke: C.ink, "stroke-width": 0.98 * SC * k }, svg);
      dotD(svg, px(O), py(O));
      const LET = [["A", 479.18, 140.83], ["B", 413.71, 205.41], ["O", 486.86, 205.53], ["C", 477.10, 268.28]];
      for (const [nm, lx, ly] of LET) {
        const cx2 = 280 + (lx - 478.46) * SC * k, cy2 = 175 + (ly - 204.00) * SC * k;
        T(svg, cx2, cy2, nm, {
          "font-size": 29 * k, style: `font-size:${29 * k}px`, "font-weight": 700, fill: C.ink,
          "text-anchor": "middle", "dominant-baseline": "central",
          stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", "stroke-linejoin": "round",
        });
      }

      /* Teaching highlights (geometry already print-locked above). */
      if (step >= 1) {
        segD(svg, px(A), py(A), px(Cc), py(Cc), C.red, 2.6);
        labD(svg, px(O) + 18 * k, py(O) + 22 * k, `AC = ${f(2 * v)}`, C.red);
      }
      if (step >= 2) {
        segD(svg, px(B), py(B), px(O), py(O), C.blue, 2.6);
        labD(svg, px(B) + 10 * k, py(O) - 14 * k, `BO = ${f(v)}`, C.blue);
      }
      const area = (2 * v) * v / 2;
      if (step === 0) {
        out.set(`\\text{circle, diameter AC, radius BO}`, true,
          "先認圖：AC 是直徑，O 是圓心，BO 是半徑；圖上有直角標記。", { yes: "認圖" });
      } else if (step === 1) {
        out.set(`\\text{AC} = 2 \\times ${f(v)} = ${f(2 * v)}\\text{ cm}`, true,
          `AC 是直徑 = 2 × 半徑 = ${f(2 * v)} cm。`, { yes: "AC" });
      } else if (step === 2) {
        out.set(`\\text{BO} \\perp \\text{AC},\\ \\text{BO} = ${f(v)}\\text{ cm}`, true,
          `直角標記表示 BO 垂直 AC，所以三角形 ABC 的高就是半徑 BO = ${f(v)} cm。`, { yes: "高" });
      } else {
        out.set(`\\text{area} = \\text{AC} \\times \\text{BO} \\div 2 = ${f(2 * v)} \\times ${f(v)} \\div 2 = ${f(area)}\\text{ cm}^2`, true,
          `AC 是直徑 = 2 × ${f(v)} = ${f(2 * v)} cm；BO 是半徑 ${f(v)} cm 而且垂直 AC。三角形 ABC 的面積 = 底 × 高 ÷ 2 = ${f(2 * v)} × ${f(v)} ÷ 2 = ${f(area)} cm²。`,
          { yes: "面積" });
      }
    } else if (id === "q23") {
      /* Two large and two small circles round a rhombus: every side is R + r. */
      const R = v, r = 9, side = R + r;
      /* Derived, not traced: P and R are the two large circles, so PR = 2R; every rhombus side is
       * R + r = 21, so half the other diagonal is sqrt(21^2 - R^2) and SQ = 2 sqrt(441 - R^2).
       * At R = 12 that is PR = 24, SQ = 34.5, ratio 1.436. */
      const dV = 2 * R, dH = 2 * Math.sqrt(Math.max(0, side * side - R * R));
      const k = 250 / (dH + 2 * R + 6);
      const cxx = 280, cyy = 178;
      const P = [cxx, cyy - dV / 2 * k], Q = [cxx + dH / 2 * k, cyy], Rr = [cxx, cyy + dV / 2 * k], Sp = [cxx - dH / 2 * k, cyy];
      circleD(svg, P[0], P[1], R * k, "#d8e6f8"); circleD(svg, Rr[0], Rr[1], R * k, "#d8e6f8");
      circleD(svg, Q[0], Q[1], r * k, "#f7c27a"); circleD(svg, Sp[0], Sp[1], r * k, "#f7c27a");
      if (step >= 1) {
        for (const [pt, nm] of [[P, "P"], [Q, "Q"], [Rr, "R"], [Sp, "S"]]) { dotD(svg, pt[0], pt[1]); labD(svg, pt[0] + 10, pt[1] - 8, nm); }
      }
      if (step >= 2) {
        for (const [a, b] of [[P, Q], [Q, Rr], [Rr, Sp], [Sp, P]]) segD(svg, a[0], a[1], b[0], b[1], C.ink, 1.6);
        labD(svg, (P[0] + Q[0]) / 2 + 12, (P[1] + Q[1]) / 2, `${f(side)}`, C.blue);
      }
      if (step === 0) {
        out.set(`2\\ \\text{large} + 2\\ \\text{small, mutually tangent}`, true,
          "先認四圓：兩個大圓、兩個小圓，相鄰都外切。", { yes: "認圓" });
      } else if (step === 1) {
        out.set(`P,Q,R,S = \\text{centres}`, true,
          "標出四個圓心；相鄰圓心距 = 大半徑 + 小半徑。", { yes: "圓心" });
      } else if (step === 2) {
        out.set(`\\text{side} = R + 9 = ${f(side)}\\text{ cm}`, true,
          `菱形每邊 = R + 9 = ${f(side)} cm。周界 84 → 邊 21 → 可求 R。`, { yes: "邊長" });
      } else {
        out.set(`\\begin{aligned}84 \\div 4 &= 21,\\quad R = 21 - 9 = 12\\text{ cm}\\\\[-2pt] `
          + `\\text{現在 } R &= ${f(R)}\\text{ cm} \\Rightarrow \\text{周界} = 4 \\times ${f(side)} = ${f(4 * side)}\\text{ cm}\\end{aligned}`, true,
          `四個圓兩兩相切，所以菱形每邊都是一個大半徑加一個小半徑：${R} + 9 = ${f(side)}。周界 = 4 × ${f(side)} = ${f(4 * side)} cm。`,
          { yes: "周界" });
      }
    } else if (id === "q24") {
      /* Traced from pages/p06.jpg at 3.0003 px/pt. Circles: Z (404.87,667.41) r 34,
       * Y (435.60,626.52) r 17, X (490.06,667.46) r 51 - centres and radii both from
       * a 720-ray sub-pixel refit of the printed rings (maths-lead, 2026-11-30), so the
       * three tangencies land within 0.2 pt: ZX 85.19 - 85 = +0.19, ZY 51.15 - 51 = +0.15,
       * XY 68.13 - 68 = +0.13 (rZ + rX = 85, rZ + rY = 51, rX + rY = 68: 10/15/5 cm x 3.40).
       * Shaded square: corners (407.00,667.33) (424.33,641.67) (451.67,659.67) (430.33,686.33),
       * sides 30.09/32.73/34.15/30.97 pt, bbox 44.67 x 44.67 pt - about 9.4 cm, i.e. the same
       * 10 cm the answer works out, drawn slightly small by hand. The earlier "115.9 x 109.6 pt"
       * was a colour mask that also caught the anti-aliased halo of every printed line and the
       * grey gradient; it is not the square. */
      const sc = 2.0 * (v / 10);
      /* Centre the figure: it spans page x 370.9..541.1, y 609.5..721.6, so at 2 px/pt its
       * 340 x 224 canvas box sits at (110.0, 62.9). */
      const ox = 178, oy = 177;
      const X = (p1) => ox + (p1 - 405.0) * sc;
      const Y = (p1) => oy + (p1 - 666.7) * sc;
const Zp = [404.87, 667.41], Yp = [435.60, 626.52], Xp = [490.06, 667.46], Wp = [459.33, 708.33];
      const CIRCLES = [[404.87, 667.41, 34.0], [435.60, 626.52, 17.0], [490.06, 667.46, 51.0]];
      /* The square's own corners, copied from the print and scaled about its left corner, so at
       * the slider's default the canvas is the page's own layout. */
      /* The shaded area reaches the circles, as the page draws it: its left corner is the Z centre,
       * and the top and bottom corners run on until they meet the circumference that is next to
       * them (Y above, Z below). The right corner keeps the measured spot. */
      /* maths-lead measured the printed square twice (fill boundary + ink centreline, W132):
       * its four ink corners are A, and the grey stops on the inside of the 2.4 pt line, so the
       * fill is the same square pulled in by 1.216 pt along each diagonal (B). */
      const SQ_A = [[404.87, 667.41], [425.30, 640.22], [452.50, 660.61], [432.07, 687.80]];
      const SQ_B = [[406.07, 667.24], [425.47, 641.42], [451.30, 660.78], [431.90, 686.60]];
      const LC = SQ_A[0];
      const sc10 = (q) => [LC[0] + (q[0] - LC[0]) * v / 10, LC[1] + (q[1] - LC[1]) * v / 10];
      const sq = SQ_A.map(sc10);
      const sqPts = sq.map((q) => `${X(q[0])},${Y(q[1])}`).join(" ");
      /* The shading covers the square only, inset to the inside of the line. */
      const sqFillPts = SQ_B.map(sc10).map((q) => `${X(q[0])},${Y(q[1])}`).join(" ");
      /* Fills first, then every stroke. The page draws each circle's arc over the grey square
       * (see pages/p06.jpg), so drawing the grey fill last would wash those arcs out. */
      for (const [px1, py1, pr] of CIRCLES) {
        S("circle", { cx: X(px1), cy: Y(py1), r: pr * sc, fill: "#fff", stroke: "none" }, svg);
      }
      S("polygon", { points: sqFillPts, fill: "#c0c0c0", stroke: "none" }, svg);
      for (const [px1, py1, pr] of CIRCLES) {
        S("circle", { cx: X(px1), cy: Y(py1), r: pr * sc, fill: "none", stroke: C.ink, "stroke-width": 1.8 }, svg);
      }
      /* Every other line on the print: triangle XYZ, the two short legs from the square's top and
       * bottom corners, and X to W. Measured on the page by ink coverage along each candidate
       * segment (a line is printed only where the ink fraction is 1.00). */
      const seg = (a, b) => segD(svg, X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), C.ink, 1.6);
      seg(Zp, Xp); seg(Zp, Yp); seg(Yp, Xp);
      /* ZY and ZW are single straight lines in the page: the square's left corner lies on ZY and
       * its bottom corner on ZW, so only the two far edges of the square are drawn on their own. */
      seg(sq[1], sq[2]); seg(sq[2], sq[3]);
      seg(Zp, Wp); seg(Xp, Wp);
      const mark = (corner, a1, b1, size = 9) => {
        const u = [a1[0] - corner[0], a1[1] - corner[1]], w = [b1[0] - corner[0], b1[1] - corner[1]];
        const lu = Math.hypot(...u) || 1, lw = Math.hypot(...w) || 1;
        const p1 = [corner[0] + (u[0] / lu) * size, corner[1] + (u[1] / lu) * size];
        const p2 = [corner[0] + (u[0] / lu + w[0] / lw) * size, corner[1] + (u[1] / lu + w[1] / lw) * size];
        const p3 = [corner[0] + (w[0] / lw) * size, corner[1] + (w[1] / lw) * size];
        S("path", { d: `M${p1[0]},${p1[1]} L${p2[0]},${p2[1]} L${p3[0]},${p3[1]}`, fill: "none", stroke: C.ink, "stroke-width": 1.3 }, svg);
      };
      /* The page marks its two right angles at Y (between Y to the square's top corner and YX,
       * measured 89.6 deg) and at W (between W to the square's bottom corner and WX, 89.8 deg). */
      mark([X(Yp[0]), Y(Yp[1])], [X(sq[1][0]), Y(sq[1][1])], [X(Xp[0]), Y(Xp[1])]);
      mark([X(Wp[0]), Y(Wp[1])], [X(sq[3][0]), Y(sq[3][1])], [X(Xp[0]), Y(Xp[1])]);
      /* Letter positions are the ink centroids measured off the page, not offsets from the dots.
       * labD draws on the baseline, so each label is pushed down by the measured 5 px rise. */
      for (const [px1, py1, nm, lx, ly] of [[Zp[0], Zp[1], "Z", 398.45, 668.14], [Yp[0], Yp[1], "Y", 427.61, 625.07],
        [Xp[0], Xp[1], "X", 496.69, 667.41], [Wp[0], Wp[1], "W", 456.6, 717.1]]) {
        S("circle", { cx: X(px1), cy: Y(py1), r: 2.5 * sc, fill: C.ink, stroke: "#fff", "stroke-width": 1.5 }, svg);
        labD(svg, X(lx), Y(ly) + 5, nm);
      }
      /* Teaching overlays — full print-locked figure already drawn. */
      if (step >= 1) {
        segD(svg, X(Xp[0]), Y(Xp[1]), X(Yp[0]), Y(Yp[1]), C.red, 2.6);
        labD(svg, (X(Xp[0]) + X(Yp[0])) / 2 + 12, (Y(Xp[1]) + Y(Yp[1])) / 2 - 10, `XY = 20`, C.red);
      }
      if (step >= 2) {
        S("polygon", { points: sqPts, fill: "none", stroke: C.blue, "stroke-width": 2.4 }, svg);
        labD(svg, (X(sq[0][0]) + X(sq[2][0])) / 2, (Y(sq[0][1]) + Y(sq[2][1])) / 2, `邊 = ${f(v)}`, C.blue);
      }
      if (step === 0) {
        out.set(`\\text{three mutually tangent circles + shaded square}`, true,
          "先認圖：三圓兩兩相切，陰影是正方形。", { yes: "認圖" });
      } else if (step === 1) {
        out.set(`\\text{XY} = r_X + r_Y = 20\\text{ cm}`, true,
          "XY 是大圓與小圓的圓心距 = 兩半徑之和 = 20 cm。", { yes: "XY" });
      } else if (step === 2) {
        out.set(`\\text{mid radius } r_Z = 10\\text{ cm}`, true,
          "三角形周界 60 → XZ+YZ = 40；又 XZ+YZ = XY + 2r_Z → r_Z = 10。陰影正方形邊 = r_Z。", { yes: "中圓" });
      } else {
        out.set(`\\text{square} = ${v} \\times ${v} = ${f(v * v)}\\text{ cm}^2`, true,
          `兩圓相切，所以圓心距 = 兩個半徑的和：XY = 大圓半徑 + 小圓半徑 = 20 cm。三角形 XYZ 周界 60 cm，所以 XZ + YZ = 40 cm；XZ 和 YZ 合起來 = XY 再加 2 個中圓半徑 = 20 + 2 × 中圓半徑，所以 2 × 中圓半徑 = 20，中圓半徑 = 10 cm。陰影正方形的邊 = 中圓半徑 = 10 cm，面積 = 10 × 10 = 100 cm²。印刷圖只是示意，邊長以計算為準。`,
          { yes: "面積" });
      }
    } else if (id === "q25") {
      /* Traced element by element from pages/p07.jpg. The printed figure is not symmetric: big
       * circle O r 64 pt; small circles P r 19.1, Q r 17.5, S r 19.0, R r 19.0 whose centres sit
       * on the big circle; M on the rim at the bottom. Everything is held in printed pt and scaled
       * once by R/3.2, so at the slider's default the canvas is the page's own layout. */
      /* The printed big circle measures r = 46 pt: it is inscribed in PQRS (its rim runs 45.3-47.5
       * from O at every angle) and the four small circles sit at the square's corners and touch it.
       * It is NOT the square's circumcircle, so it does not pass through P; an earlier 64 pt came
       * from mistaking the square's sides for the circle. */
      const RBIG = 46.30;
      const sc = 2.0 * (v / 3.2);                // canvas px per printed pt
      const R = v;                               // the big radius in cm (the slider)
      const ox = cx, oy = cy;
      const X = (p1) => ox + (p1 - 471.16) * sc;
      const Y = (p1) => oy + (p1 - 285.5) * sc;
      const pink = "#f9d9e6";
      const SMALL = [["P", 424.86, 239.20, 19.18], ["Q", 517.46, 239.20, 19.18],
        ["S", 424.86, 331.80, 19.18], ["R", 517.46, 331.80, 19.18]];
      /* Fills first, then every rim: the page draws each circle over the pink of the others,
       * so the big circle's rim stays visible where the small ones sit on it. */
      S("circle", { cx: ox, cy: oy, r: RBIG * sc, fill: pink, stroke: "none" }, svg);
      for (const item of SMALL) {
        S("circle", { cx: X(item[1]), cy: Y(item[2]), r: item[3] * sc, fill: pink, stroke: "none" }, svg);
      }
      S("circle", { cx: ox, cy: oy, r: RBIG * sc, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
      for (const item of SMALL) {
        S("circle", { cx: X(item[1]), cy: Y(item[2]), r: item[3] * sc, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
      }
      const at = (nm) => { const s1 = SMALL.find((q) => q[0] === nm); return [X(s1[1]), Y(s1[2])]; };
      const P = at("P"), Q = at("Q"), Rr = at("R"), Sp = at("S");
      for (const seg1 of [[P, Q], [Q, Rr], [Rr, Sp], [Sp, P]]) segD(svg, seg1[0][0], seg1[0][1], seg1[1][0], seg1[1][1], C.ink, 1.3);
      segD(svg, P[0], P[1], Rr[0], Rr[1], C.ink, 1.3);
      const M = [X(471.16), Y(350.98)];
      segD(svg, ox, oy, M[0], M[1], C.ink, 1.2, "4.3 3.8");
      /* the page also runs a dashed horizontal through M, from S\'s column to R\'s */
      segD(svg, X(424.86), M[1], X(517.46), M[1], C.ink, 1.2, "5 2.7");
      /* the page marks O, P, Q, R, S and M with a small cross, not a dot */
      const cross = (x, y, h) => {
        segD(svg, x - h, y - h * 0.93, x + h, y + h * 0.93, C.ink, 1.8);
        segD(svg, x - h, y + h * 0.93, x + h, y - h * 0.93, C.ink, 1.8);
      };
      cross(ox, oy, 5.3 * sc);
      labD(svg, ox + 11.5 * sc, oy - 4.7 * sc, "O");
      for (const item of SMALL) {
        cross(X(item[1]), Y(item[2]), 5.3 * sc);
        const LP = { P: [-5.3, -7.9], Q: [5.3, -7.9], S: [-8.2, 2.8], R: [10.3, 2.3] }[item[0]];

        labD(svg, X(item[1]) + LP[0] * sc, Y(item[2]) + LP[1] * sc, item[0]);
      }
      cross(M[0], M[1], 5.3 * sc);
      labD(svg, M[0] + 2.3 * sc, M[1] + 13.5 * sc, "M");
      /* Teaching overlays — print-locked figure already drawn. */
      if (step >= 1) {
        segD(svg, ox, oy, M[0], M[1], C.red, 2.6);
        labD(svg, ox + 14 * sc, (oy + M[1]) / 2, `OM = ${f(R)}`, C.red);
      }
      if (step >= 2) {
        segD(svg, P[0], P[1], Rr[0], Rr[1], C.blue, 2.6);
        labD(svg, (P[0] + Rr[0]) / 2 + 12, (P[1] + Rr[1]) / 2, `PR = ${f(2 * R)}`, C.blue);
      }
      if (step === 0) {
        out.set(`\\text{square PQRS, centre O, M on rim}`, true,
          "先認圖：大正方形 PQRS，O 是中心；四個小圓在頂點；M 在大圓周上。", { yes: "認圖" });
      } else if (step === 1) {
        out.set(`\\text{PO} = \\text{OM} = ${f(R)}\\text{ cm}`, true,
          `P、M 到 O 的距離相同，都是大圓半徑，所以 PO = OM = ${f(R)} cm。`, { yes: "PO=OM" });
      } else if (step === 2) {
        out.set(`\\text{PR is a diameter through O}`, true,
          "P、O、R 共線，所以 PR 是直徑 = 2 × OM。", { yes: "直徑" });
      } else {
        out.set(`\\text{PO} = \\text{OM} = ${f(R)}\\text{ cm},\\qquad \\text{PR} = 2 \\times ${f(R)} = ${f(2 * R)}\\text{ cm}`, true,
`O 是正方形 PQRS 的中心，P、Q、R、S 到 O 的距離都是對角線的一半，所以 OP = OR。M 到 O 的距離與 P 到 O 的距離相同，所以 PO = OM = ${f(R)} cm。PR 穿過 O，是正方形的一條對角線 = ${f(R)} × 2 = ${f(2 * R)} cm。`,
          { yes: "PO, PR" });
      }
    } else if (id === "q29") {
      /* From books/p5m07b/specs/fig-q29.json (maths-lead W133). Printed: two equal squares
       * s = 72 pt sharing V, T-V-U one straight -45.08 deg line, and the two circles are the
       * incircles of the upper-left and lower-right cells (r = s/2). Y, W lie on circle X and
       * YW is a diameter at 60 deg; SV = r*sqrt(2), not a radius. The printed 72 pt square is
       * 21.18 cm at this page's 3.40 pt/cm, so the slider's s cm maps to s*3.40 pt. */
      const sPt = v * 3.40;                       // the square's side in printed pt
      const SC = 320 / (1.4142 * sPt);            // px per printed pt: T-U (diagonal) = 320 px
      const Vx = 0, Vy = 0;                       // work relative to V, drawn at the canvas centre
      const half = sPt / 2;
      const PX = (p1) => 280 + p1 * SC;
      const PY = (p1) => 175 + p1 * SC;
      const Ux = half, Uy = -half, Tx = -half, Ty = half;
      /* upper square: V, (0,-half), U, (half,0) / lower square: V, (-half,0), T, (0,half) */
      const QU = [[0, 0], [0, -half], [Ux, Uy], [half, 0]];
      const QL = [[0, 0], [-half, 0], [Tx, Ty], [0, half]];
      for (const q of [QU, QL]) {
        for (let i = 0; i < 4; i++) {
          const a = q[i], b1 = q[(i + 1) % 4];
          segD(svg, PX(a[0]), PY(a[1]), PX(b1[0]), PY(b1[1]), C.ink, 1.6);
        }
      }
      segD(svg, PX(Tx), PY(Ty), PX(Ux), PY(Uy), C.ink, 1.6);        // T - V - U, one line
      const S1 = [-half / 2, -half / 2], X1 = [half / 2, half / 2];
      const rr = half / 2;
      const Y1 = [X1[0] - rr * 0.5, X1[1] + rr * 0.866], W1 = [X1[0] + rr * 0.5, X1[1] - rr * 0.866];
      S("circle", { cx: PX(S1[0]), cy: PY(S1[1]), r: rr * SC, fill: "none", stroke: C.ink, "stroke-width": 1.3 }, svg);
      S("circle", { cx: PX(X1[0]), cy: PY(X1[1]), r: rr * SC, fill: "none", stroke: C.ink, "stroke-width": 1.3 }, svg);
      /* the page joins S to V and X to Y and X to W (the radii in part (a)); Y-W itself is not drawn */
      segD(svg, PX(S1[0]), PY(S1[1]), PX(0), PY(0), C.ink, 1.6);
      segD(svg, PX(X1[0]), PY(X1[1]), PX(Y1[0]), PY(Y1[1]), C.ink, 1.6);
      segD(svg, PX(X1[0]), PY(X1[1]), PX(W1[0]), PY(W1[1]), C.ink, 1.6);
      for (const [p1, nm, dx, dy] of [[S1, "S", -13, -9], [X1, "X", 8, 13], [Y1, "Y", 10, 11], [W1, "W", 11, -3],
        [[0, 0], "V", 9, 13], [[Tx, Ty], "T", -12, 3], [[Ux, Uy], "U", 10, -5]]) {
        dotD(svg, PX(p1[0]), PY(p1[1]));
        labD(svg, PX(p1[0]) + dx, PY(p1[1]) + dy, nm);
      }
      out.set(`r = ${f(v)} \\div 2 = ${f(v / 2)},\\quad SV = 1.41 r = ${f(1.4142 * v / 2)}`, true,
        `兩個正方形一樣大（邊長 ${f(v)} cm），兩個圓各自內切於左上格與右下格，所以半徑 = 邊長的一半 = ${f(v / 2)} cm。Y、W 在圓 X 上，YW 是直徑；SV 是 1.41 個半徑 = ${f(1.4142 * v / 2)} cm，不是半徑。圓周 ≈ 3.14 × ${f(v)} = ${f(3.1416 * v)} cm，正方形周界 = 4 × ${f(v)} = ${f(4 * v)} cm，所以圓周比較短。`,
        { yes: "半徑" });
    } else {
      /* q28 - traced element by element from pages/p08.jpg (3.0003 px/pt; page px below).
       * Radial stroke fits (48 rays, outlier-rejected, rms 0.6-0.8 px): A (619.93, 610.91)
       * r 145.71; B (829.87, 611.64) r 145.77; C (1038.80, 612.57) r 145.54 - the three circles
       * are identical to 0.2 px and the centres are collinear (slope 1.66/418.9 = 0.227 deg).
       * Small circle (1081.84, 611.31) r 103.55 (rms 0.45), i.e. 0.711 of R and set on C's radius
       * so its right edge touches the big circle there - NOT centred on the middle of BC.
       * Guides: x 683 / 766 / 893 / 976, from the centre line (y 611) down to 816, solid for the
       * first 30 px then 12-on / 5-off. Dimension arrows y 792.5, x 682..767, heads at both ends.
       * "4 cm" ink centres (724.5, 817) and (936, 818); "7 cm" (568, 552.5); the 7 cm line runs up
       * from x 620 at A's centre to the top of the circle. Letters ink centres A (619.5, 629.5),
       * B (827.5, 630.5), C (1041, 631); the printed centre marker is a small X, not a dot.
       * Strokes: big circles 3 px (1 pt), centre line 3.5 px, 7 cm line 1 px. Colours: pale
       * #f0ef95, orange #f3c62d, ink #766c6a. Page scale of the figure is 20.9 px/cm (the 7 cm
       * radius is drawn 145.7 px), so one printed px is q = K / 20.9 canvas px. */
      const PXCM = 20.9, K = 13.9, q = K / PXCM;   // canvas px per cm, and per printed px
      const TILT = 0.003963;                       // rad, from the three measured centres
      const ux = Math.cos(TILT), uy = Math.sin(TILT);
      const nx = -uy, ny = ux;                     // "down" normal of the tilted axis
      const AX = 107, AY = 150;                    // A's centre on the canvas
      const at = (along, down) => [AX + (ux * along + nx * down) * K,
        AY + (uy * along + ny * down) * K];
      const pale = "#f0ef95", orange = "#f3c62d", ink = "#766c6a", ink2 = "#4a423c";
      const R = 7, d = 2 * R - v;                  // cm: AB = BC = d, adjacent overlap = v
      const A = [AX, AY], B = at(d, 0), Cc = at(2 * d, 0);
      /* Fills first, then the rims: the page keeps every arc visible over the pale fills, so
       * the two lenses stay readable (see pages/p08.jpg). */
      for (const p of [A, B, Cc]) {
        S("circle", { cx: p[0], cy: p[1], r: R * K, fill: pale, stroke: "none" }, svg);
      }
      for (const p of [A, B, Cc]) {
        S("circle", { cx: p[0], cy: p[1], r: R * K, fill: "none", stroke: ink, "stroke-width": 2 }, svg);
      }
      /* The small circle: orange, finely dashed, radius = BC/2 so that the caption's relation
       * (its diameter is BC) is visible on the canvas. The print draws it 0.18 cm smaller (4.82 vs
       * 5 cm); we keep the exact 5 cm (maths-lead, 2026-11-30). */
      const rs = d / 2;
      const sc = at(2 * d + (R - rs), 0);
      S("circle", { cx: sc[0], cy: sc[1], r: rs * K, fill: orange, stroke: "#7d6633",
        "stroke-width": 1.8, "stroke-dasharray": "2.2 1.5" }, svg);
      /* centre line A..C and the printed X marks at the three centres */
      segD(svg, A[0], A[1], Cc[0], Cc[1], ink2, 2.2);
      for (const p of [A, B, Cc]) {
        const h = 4.6;
        segD(svg, p[0] - h, p[1] - h * 0.93, p[0] + h, p[1] + h * 0.93, ink2, 2);
        segD(svg, p[0] - h, p[1] + h * 0.93, p[0] + h, p[1] - h * 0.93, ink2, 2);
      }
      /* the printed radius line: straight up from A's centre to the top of the circle */
      segD(svg, A[0], A[1], A[0], A[1] - R * K, ink, 1.2);
      T(svg, A[0] - 2.48 * K, A[1] - 2.79 * K, "7 cm", {
        "font-size": 19, "font-weight": 700, fill: ink2, "text-anchor": "middle", "dominant-baseline": "middle",
      });
      /* Two overlap dimensions. Each guide drops from the two tangent points where the circles
       * cross the centre line, so the span between them IS the overlap. */
      for (const a1 of [0, d]) {
        const g1 = at(a1 + R, 0), g2 = at(a1 + d - R, 0);
        for (const g of [g1, g2]) {
          const t1 = [g[0] + nx * 1.43 * K, g[1] + ny * 1.43 * K];
          const t2 = [g[0] + nx * 9.81 * K, g[1] + ny * 9.81 * K];
          segD(svg, g[0], g[1], t1[0], t1[1], ink2, 2);
          segD(svg, t1[0], t1[1], t2[0], t2[1], ink2, 2, "5.7 2.4");
        }
        const yA = [g1[0] + nx * 8.68 * K, g1[1] + ny * 8.68 * K];
        const yB = [g2[0] + nx * 8.68 * K, g2[1] + ny * 8.68 * K];
        segD(svg, yA[0], yA[1], yB[0], yB[1], ink2, 2);
        for (const [tip, sgn] of [[yA, -1], [yB, 1]]) {
          const bx = tip[0] - ux * sgn * 5.2, by = tip[1] - uy * sgn * 5.2;
          S("path", { d: `M${tip[0]},${tip[1]} L${bx + nx * 3.3},${by + ny * 3.3} L${bx - nx * 3.3},${by - ny * 3.3} Z`,
            fill: ink2 }, svg);
        }
        const mid = at(a1 + d / 2, 9.86);
        T(svg, mid[0], mid[1], `${f(v)} cm`, {
          "font-size": 19, "font-weight": 700, fill: ink2, "text-anchor": "middle", "dominant-baseline": "middle",
        });
      }
      /* letters, 0.89 cm below each centre as printed */
      const L = (p, nm) => T(svg, p[0], p[1] + 0.89 * K + 5.6, nm, {
        "font-size": 21, "font-weight": 700, fill: ink2, "text-anchor": "middle",
      });
      L(A, "A"); L(B, "B"); L(Cc, "C");
      out.set(`\\text{AC} = 2 \\times \\text{BC} = 2 \\times ${f(d)} = ${f(2 * d)}\\text{ cm},\\quad \\text{small } d = ${f(d)}\\text{ cm}`, true,
        `三個大圓半徑都是 7 cm，相鄰兩圓重疊 4 cm，所以圓心距 BC = 14 − 4 = 10 cm；AC = 2 × 10 = 20 cm。印刷把小圓畫在 C 的右邊（圓周貼住第三個大圓的右端），但它的直徑 = BC（相鄰兩個大圓的圓心距）= 10 cm，半徑 = 5 cm。`,
        { yes: "AC" });
    }
  }

  sync();
  /* q24 has no slider, so only the canvas and the readout are appended for it. */
  const ctl = SLIDERS[id] ? SLIDERS[id].el : null;
  const parts = [svg];
  if (bar) parts.push(bar.el);
  if (ctl) parts.push(ctl);
  parts.push(out.el);
  root.append(...parts);
  again();
}


/* -------------------------------------------------------------------------- */
/* q11–q17: fill-in figures                                                   */
/* -------------------------------------------------------------------------- */

/**
 * q11 — three nested circles touching at the TOP; centres P (small), Q (middle), R (large)
 * collinear on a vertical.
 *
 * Measured from pages/p03.jpg at 3 px/pt:
 *   middle-radius ink (Q → left rim, labelled "8 cm"): page y ≈ 512.0 pt, span ≈ 38.3 pt
 *   centres on a vertical near page x ≈ 137 pt; common contact at the TOP of the stack
 *   Q lies on the small circle; R lies on the middle circle
 *   large-circle bottom ≈ page y 627 pt; figure in the left column (~x 65–200 pt)
 *
 * Geometry (ANS): middle radius m = 8 → small = m/2 = 4, large = 2m = 16, large diameter = 32.
 */
function nestedRadii(root) {
  root.append(question(
    "P、Q、R 是三個圓的圓心，三圓在頂點相切；中圓半徑 = m（用滑桿改）。",
    [
      "Let the middle radius (Q to the rim) be $m$ cm (printed $m = 8$).",
      "Small radius $= m \\div 2$; large diameter $= 4m$.",
    ],
  ));
  const svg = scene(B7W, B7H);
  const ctl = slider({ label: "中圓半徑 m（cm）", min: 4, max: 12, step: 1, value: 8 });
  const out = readout();
  const bar = stepBar(3, () => draw());
  const quick = buttonRow([
    ["印題 8 cm", () => ctl.set(8)],
    ["較小 6", () => ctl.set(6)],
    ["較大 10", () => ctl.set(10)],
  ]);
  let m = 8;
  ctl.on((v) => { m = v; draw(); });
  function draw() {
    clear(svg);
    const step = bar.get();
    const small = m / 2;
    const large = 2 * m;
    const diam = 2 * large;
    const k = 140 / Math.max(large, 1);
    const cx = 280;
    const top = 36;
    const P = [cx, top + small * k];
    const Q = [cx, top + m * k];
    const R = [cx, top + large * k];
    /* fills then strokes (nested: large → middle → small) */
    S("circle", { cx: R[0], cy: R[1], r: large * k, fill: "#f7c27a", stroke: "none" }, svg);
    if (step >= 1) S("circle", { cx: Q[0], cy: Q[1], r: m * k, fill: "#ffd95e", stroke: "none" }, svg);
    if (step >= 2) S("circle", { cx: P[0], cy: P[1], r: small * k, fill: "#ffe9a8", stroke: "none" }, svg);
    S("circle", { cx: R[0], cy: R[1], r: large * k, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
    if (step >= 1) S("circle", { cx: Q[0], cy: Q[1], r: m * k, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
    if (step >= 2) S("circle", { cx: P[0], cy: P[1], r: small * k, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
    if (step >= 3) {
      segD(svg, Q[0], Q[1], Q[0] - m * k, Q[1], C.ink, 2);
      labD(svg, Q[0] - m * k / 2, Q[1] - 12, `${fmt(m)} cm`, C.red);
    }
    const labs = [[R, "R"]];
    if (step >= 1) labs.push([Q, "Q"]);
    if (step >= 2) labs.push([P, "P"]);
    for (const [pt, name] of labs) {
      dotD(svg, pt[0], pt[1]);
      labD(svg, pt[0] + 12, pt[1] + 5, name, C.ink, "start");
    }
    const ok = Math.abs(m - 8) < 1e-9;
    if (step === 0) {
      out.set(`R = \\text{大圓心},\\quad R_{\\text{large}} = 2m`, true,
        "先認大圓：三圓在頂點相切，大圓心 R 在中圓圓周上。", { yes: "大圓" });
    } else if (step === 1) {
      out.set(`Q = \\text{中圓心},\\quad m = ${fmt(m)}\\text{ cm}`, true,
        "加上中圓：Q 在小圓圓周上；中圓半徑就是印題標的 m。", { yes: "中圓" });
    } else if (step === 2) {
      out.set(`P = \\text{小圓心},\\quad r = m \\div 2 = ${fmt(small)}\\text{ cm}`, true,
        "小圓半徑 = PQ = m − r → r = m ÷ 2。", { yes: "小圓" });
    } else {
      out.set(
        `\\text{small } r = ${fmt(m)} \\div 2 = ${fmt(small)}\\text{ cm},\\quad
          \\text{large diameter} = 2 \\times ${fmt(large)} = ${fmt(diam)}\\text{ cm}`,
        ok,
        `三圓在頂點相切，所以 PQ = 中圓半徑 − 小圓半徑 = 小圓半徑，即小圓半徑 = m ÷ 2；QR = 大圓半徑 − 中圓半徑 = 中圓半徑，即大圓半徑 = 2m，直徑 = 4m。印題 m = 8 → 小圓 4 cm、大圓直徑 32 cm。`,
        { yes: "印題值", no: "試印題 8" },
      );
    }
  }
  root.append(svg, bar.el, ctl.el, quick, out.el);
  draw();
}

function threeOnDiameter(root) {
  root.append(question(
    "MN 是大圓直徑，穿過 3 個一樣大的小圓圓心；小圓半徑 = r（用滑桿改）。",
    [
      "Let each small radius be $r$ cm (printed $r = 3$).",
      "MN is 3 small diameters, so $MN = 6r$.",
    ],
  ));
  const svg = scene(B7W, B7H);
  const ctl = slider({ label: "小圓半徑 r（cm）", min: 1, max: 6, step: 0.5, value: 3 });
  const out = readout();
  const bar = stepBar(2, () => draw());
  const quick = buttonRow([
    ["印題 3 cm", () => ctl.set(3)],
    ["2 cm", () => ctl.set(2)],
    ["4 cm", () => ctl.set(4)],
  ]);
  let r = 3;
  ctl.on((v) => { r = v; draw(); });
  function draw() {
    clear(svg);
    const step = bar.get();
    const MN = 6 * r;
    const k = 220 / Math.max(MN, 1);
    const ang = -55 * Math.PI / 180;
    const ux = Math.cos(ang), uy = Math.sin(ang);
    const cx = 280, cy = 175;
    const half = (MN / 2) * k;
    const M = [cx + ux * half, cy + uy * half];
    const N = [cx - ux * half, cy - uy * half];
    S("circle", { cx, cy, r: half, fill: "#f3e6c8", stroke: "none" }, svg);
    if (step >= 1) {
      for (const t of [-2 * r, 0, 2 * r]) {
        const px = cx + ux * t * k, py = cy + uy * t * k;
        S("circle", { cx: px, cy: py, r: r * k, fill: "#cfe8ff", stroke: "none" }, svg);
      }
    }
    S("circle", { cx, cy, r: half, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
    if (step >= 1) {
      for (const t of [-2 * r, 0, 2 * r]) {
        const px = cx + ux * t * k, py = cy + uy * t * k;
        S("circle", { cx: px, cy: py, r: r * k, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
        dotD(svg, px, py);
      }
    }
    if (step >= 2) {
      segD(svg, M[0], M[1], N[0], N[1], C.ink, 2);
      dotD(svg, M[0], M[1]); dotD(svg, N[0], N[1]);
      labD(svg, M[0] + 10, M[1] - 6, "M", C.ink, "start");
      labD(svg, N[0] - 10, N[1] + 16, "N", C.ink, "end");
      dimD(svg,
        cx - uy * (r * k + 18), cy + ux * (r * k + 18),
        cx - uy * (r * k + 18) + ux * 2 * r * k, cy + ux * (r * k + 18) + uy * 2 * r * k,
        `${fmt(2 * r)} cm`, C.blue, 0, -10);
    }
    const ok = Math.abs(r - 3) < 1e-9;
    if (step === 0) {
      out.set(`\\text{large circle along MN}`, true,
        "先認大圓：MN 將會是大圓直徑。", { yes: "大圓" });
    } else if (step === 1) {
      out.set(`3 \\times \\text{equal small circles},\\ r = ${fmt(r)}\\text{ cm}`, true,
        "三個一樣大的小圓沿直徑相切；每個直徑 = 2r。", { yes: "小圓" });
    } else {
      out.set(
        `\\text{MN} = 3 \\times 2r = 6 \\times ${fmt(r)} = ${fmt(MN)}\\text{ cm}`,
        ok,
        `MN 穿過三個一樣大的小圓圓心，又是大圓直徑，所以 MN = 3 個小圓直徑 = 6r。印題 r = 3 → MN = 18 cm。`,
        { yes: "印題值", no: "試印題 3" },
      );
    }
  }
  root.append(svg, bar.el, ctl.el, quick, out.el);
  draw();
}


/**
 * q13–q15 share one printed figure: 2 small + 2 large externally tangent circles;
 * centres W,X (top small) and Z,Y (bottom large) form isosceles trapezium WXYZ.
 *
 * Measured from pages/p04.jpg at 3 px/pt:
 *   W,X on the upper row; Z,Y on the lower row; WX // ZY (horizontal)
 *   W above Z, X above Y; WZ and XY are the non-parallel sides (each = rs + rl)
 *   figure band ≈ page y 160–340 pt, centred near x 300 pt
 *
 * Geometry (ANS): rs = 13, rl = 17 → large diameter 34; WZ = 30; peri = 26+30+34+30 = 120.
 * focus: "q13" | "q14" | "q15"
 */
function fourCircleTrapezium(root, focus) {
  const BLURB = {
    q13: "下面由 2 個小圓（半徑 13）同 2 個大圓組成；大圓半徑 = R（用滑桿改）。求大圓直徑。",
    q14: "W、X、Y、Z 是圓心；小圓半徑 = r（用滑桿改），大圓半徑 17 cm。WZ 連接小圓心與大圓心。",
    q15: "梯形 WXYZ 的四邊都是圓心距；小圓半徑 = r（用滑桿改），大圓半徑 17 cm。求周界。",
  };
  const LETS = {
    q13: [
      "Let the large radius be $R$ cm (printed $R = 17$).",
      "Large diameter $= 2R$.",
    ],
    q14: [
      "Let the small radius be $r$ cm (printed $r = 13$).",
      "WZ joins a small centre to a large centre, so $WZ = r + 17$.",
    ],
    q15: [
      "Let the small radius be $r$ cm (printed $r = 13$).",
      "$WX = 2r$, $YZ = 34$, $WZ = XY = r + 17$; perimeter $= WX + XY + YZ + ZW$.",
    ],
  };
  root.append(question(BLURB[focus], LETS[focus]));
  const svg = scene(B7W, B7H);
  const out = readout();
  const bar = stepBar(3, () => draw());
  let v, ctl, quick;
  if (focus === "q13") {
    ctl = slider({ label: "大圓半徑 R（cm）", min: 10, max: 24, step: 1, value: 17 });
    v = 17;
    quick = buttonRow([
      ["印題 17 cm", () => ctl.set(17)],
      ["13 cm", () => ctl.set(13)],
      ["20 cm", () => ctl.set(20)],
    ]);
  } else {
    ctl = slider({ label: "小圓半徑 r（cm）", min: 6, max: 18, step: 1, value: 13 });
    v = 13;
    quick = buttonRow([
      ["印題 13 cm", () => ctl.set(13)],
      ["10 cm", () => ctl.set(10)],
      ["15 cm", () => ctl.set(15)],
    ]);
  }
  ctl.on((val) => { v = val; draw(); });

  function draw() {
    clear(svg);
    const step = bar.get();
    const rs = focus === "q13" ? 13 : v;
    const rl = focus === "q13" ? v : 17;
    const WX = 2 * rs, YZ = 2 * rl, WZ = rs + rl, XY = rs + rl;
    const peri = WX + XY + YZ + WZ;
    const k = 200 / Math.max(YZ + 2 * rl, 1);
    const cx = 280, cy = 160;
    const W = [cx - WX * k / 2, cy];
    const X = [cx + WX * k / 2, cy];
    const h = Math.sqrt(Math.max(0, WZ * WZ - ((YZ - WX) / 2) ** 2));
    const Z = [cx - YZ * k / 2, cy + h * k];
    const Y = [cx + YZ * k / 2, cy + h * k];
    /* fills then strokes */
    for (const [pt, rr, col] of [[W, rs, "#cfe8ff"], [X, rs, "#cfe8ff"], [Z, rl, "#f7c27a"], [Y, rl, "#f7c27a"]]) {
      S("circle", { cx: pt[0], cy: pt[1], r: rr * k, fill: col, stroke: "none" }, svg);
    }
    for (const [pt, rr] of [[W, rs], [X, rs], [Z, rl], [Y, rl]]) {
      S("circle", { cx: pt[0], cy: pt[1], r: rr * k, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
    }
    if (step >= 1) {
      for (const [pt, name] of [[W, "W"], [X, "X"], [Y, "Y"], [Z, "Z"]]) {
        dotD(svg, pt[0], pt[1]);
        labD(svg, pt[0], pt[1] - 14, name);
      }
    }
    if (step >= 2) {
      segD(svg, W[0], W[1], X[0], X[1], C.ink, 2);
      segD(svg, X[0], X[1], Y[0], Y[1], C.ink, 2);
      segD(svg, Y[0], Y[1], Z[0], Z[1], C.ink, 2);
      segD(svg, Z[0], Z[1], W[0], W[1], C.ink, 2);
    }
    if (step >= 3) {
      if (focus === "q13") {
        segD(svg, Y[0] - rl * k, Y[1], Y[0] + rl * k, Y[1], C.red, 2);
        labD(svg, Y[0], Y[1] + rl * k + 18, `diameter ${fmt(2 * rl)} cm`, C.red);
        const ok = Math.abs(rl - 17) < 1e-9;
        out.set(
          `\\text{large diameter} = 2 \\times ${fmt(rl)} = ${fmt(2 * rl)}\\text{ cm}`,
          ok,
          `大圓半徑 R，直徑就係 2R。印題 R = 17 → 直徑 34 cm。（ANS 鍵誤寫 340；17 × 2 = 34。）`,
          { yes: "印題值", no: "試印題 17" },
        );
      } else if (focus === "q14") {
        labD(svg, (W[0] + Z[0]) / 2 - 18, (W[1] + Z[1]) / 2, `${fmt(WZ)}`, C.red);
        const ok = Math.abs(rs - 13) < 1e-9;
        out.set(
          `\\text{WZ} = ${fmt(rs)} + 17 = ${fmt(WZ)}\\text{ cm}`,
          ok,
          `WZ 連接小圓心 W 同大圓心 Z，兩圓外切，所以 WZ = 小圓半徑 + 大圓半徑。印題 13 + 17 = 30 cm。`,
          { yes: "印題值", no: "試印題 13" },
        );
      } else {
        labD(svg, (W[0] + X[0]) / 2, (W[1] + X[1]) / 2 - 12, `${fmt(WX)}`, C.blue);
        labD(svg, (X[0] + Y[0]) / 2 + 12, (X[1] + Y[1]) / 2, `${fmt(XY)}`, C.pink);
        labD(svg, (Y[0] + Z[0]) / 2, (Y[1] + Z[1]) / 2 + 18, `${fmt(YZ)}`, C.green);
        labD(svg, (Z[0] + W[0]) / 2 - 12, (Z[1] + W[1]) / 2, `${fmt(WZ)}`, C.red);
        const ok = Math.abs(rs - 13) < 1e-9;
        out.set(
          `\\text{perimeter} = ${fmt(WX)} + ${fmt(XY)} + ${fmt(YZ)} + ${fmt(WZ)} = ${fmt(peri)}\\text{ cm}`,
          ok,
          `WX = 2r、YZ = 2 × 17、WZ = XY = r + 17。印題 r = 13 → 周界 26 + 30 + 34 + 30 = 120 cm。`,
          { yes: "印題值", no: "試印題 13" },
        );
      }
    } else if (step === 0) {
      out.set(`2\\ \\text{small} + 2\\ \\text{large, externally tangent}`, true,
        "先認四圓：上排兩個小圓、下排兩個大圓，相鄰都外切。", { yes: "認圓" });
    } else if (step === 1) {
      out.set(`W,X = \\text{小圓心},\\quad Z,Y = \\text{大圓心}`, true,
        "標出四個圓心；稍後連線就是梯形 WXYZ。", { yes: "圓心" });
    } else {
      out.set(`WXYZ\\ \\text{isosceles trapezium}`, true,
        "連圓心：WX ∥ ZY，WZ = XY = r + R，所以是等腰梯形。", { yes: "梯形" });
    }
  }
  root.append(svg, bar.el, ctl.el, quick, out.el);
  draw();
}


/**
 * q16 — two equal circles; each centre lies on the other circle; shaded rhombus
 * (two equilateral triangles on AB) has perimeter 4r.
 *
 * Measured from pages/p04.jpg at 3 px/pt:
 *   A left, B right; AB slopes slightly down L→R
 *   shaded kite/rhombus = A, upper intersection, B, lower intersection
 *   figure right column ≈ page y 470–590 pt, x 400–530 pt
 *
 * Geometry (ANS): r = 8 → perimeter = 4 × 8 = 32.
 */
function shadedRhombus(root) {
  root.append(question(
    "A、B 是兩個一樣大的圓的圓心，每個圓心都在另一個圓周上；半徑 = r（用滑桿改）。陰影四邊都是半徑。",
    [
      "Let each radius be $r$ cm (printed $r = 8$).",
      "Shaded perimeter $= 4r$ (four radii).",
    ],
  ));
  /* Canvas sized to the rotated figure with modest pad — avoid the old
   * 560×420 cream sea that made the same equilateral look "fallen". */
  const svg = scene(B7W, 400);
  const ctl = slider({ label: "半徑 r（cm）", min: 4, max: 14, step: 1, value: 8 });
  const out = readout();
  const bar = stepBar(3, () => draw());
  const quick = buttonRow([
    ["印題 8 cm", () => ctl.set(8)],
    ["6 cm", () => ctl.set(6)],
    ["10 cm", () => ctl.set(10)],
  ]);
  let r = 8;
  ctl.on((v) => { r = v; draw(); });
  function draw() {
    clear(svg);
    const step = bar.get();
    const peri = 4 * r;
    /* Print lock: AB = +37.07° CW; rigid equilateral; paint fills then strokes. */
    const ang = 37.07 * Math.PI / 180;
    const k = 210 / Math.max(2.2 * r, 1);
    const half = (r * k) / 2;
    const cx = 280, cy = 200;
    const A = [cx - half * Math.cos(ang), cy - half * Math.sin(ang)];
    const B = [cx + half * Math.cos(ang), cy + half * Math.sin(ang)];
    const dx = B[0] - A[0], dy = B[1] - A[1];
    const rot = (px, py, a) => [
      A[0] + px * Math.cos(a) - py * Math.sin(a),
      A[1] + px * Math.sin(a) + py * Math.cos(a),
    ];
    const U = rot(dx, dy, -Math.PI / 3);
    const D = rot(dx, dy, Math.PI / 3);
    /* Always draw both hollow circles with strokes on top (t32u). */
    S("circle", { cx: A[0], cy: A[1], r: r * k, fill: "#fff", stroke: "none" }, svg);
    S("circle", { cx: B[0], cy: B[1], r: r * k, fill: "#fff", stroke: "none" }, svg);
    if (step >= 2) {
      S("path", {
        d: `M${A[0]},${A[1]} L${U[0]},${U[1]} L${B[0]},${B[1]} L${D[0]},${D[1]} Z`,
        fill: "#87c774", stroke: C.ink, "stroke-width": 1.5,
        "stroke-linejoin": "miter", "stroke-miterlimit": 8,
      }, svg);
    }
    S("circle", { cx: A[0], cy: A[1], r: r * k, fill: "none", stroke: C.ink, "stroke-width": 1.6 }, svg);
    S("circle", { cx: B[0], cy: B[1], r: r * k, fill: "none", stroke: C.ink, "stroke-width": 1.6 }, svg);
    if (step >= 1) {
      /* Mark that each centre lies on the other circle (AB = r). */
      segD(svg, A[0], A[1], B[0], B[1], C.amber, 2.2);
      labD(svg, (A[0] + B[0]) / 2 + 10, (A[1] + B[1]) / 2 - 12, `AB = r`, C.amber);
    }
    dotD(svg, A[0], A[1]);
    labD(svg, A[0] - 16, A[1] + 4, "A", C.ink, "end");
    dotD(svg, B[0], B[1]);
    labD(svg, B[0] + 14, B[1] + 5, "B", C.ink, "start");
    const ok = Math.abs(r - 8) < 1e-9;
    if (step === 0) {
      out.set(`A,B\\ \\text{centres};\\ \\text{each rim through the other centre}`, true,
        "兩圓一樣大；注意 A 的圓周清楚穿過 B 圓心、B 的圓周穿過 A 圓心。", { yes: "兩圓" });
    } else if (step === 1) {
      out.set(`AB = r = ${fmt(r)}\\text{ cm}`, true,
        "每個圓心都在另一個圓周上，所以圓心距 AB 等於半徑 r。", { yes: "AB = r" });
    } else if (step === 2) {
      out.set(`\\text{shaded rhombus} = 2 \\times \\text{equilateral}`, true,
        "陰影四邊都是半徑：上下交點與 A、B 組成兩個等邊三角形 → 菱形。", { yes: "菱形" });
    } else {
      out.set(
        `\\text{perimeter} = 4 \\times ${fmt(r)} = ${fmt(peri)}\\text{ cm}`,
        ok,
        `陰影菱形四邊都是半徑（每個圓心在另一個圓周上），所以周界 = 4r。印題 r = 8 → 32 cm。`,
        { yes: "印題值", no: "試印題 8" },
      );
    }
  }

  root.append(svg, bar.el, ctl.el, quick, out.el);
  draw();
}


/**
 * q17 — circle + 6 identical equilateral triangles → regular hexagon inscribed in the circle.
 *
 * Measured from pages/p04.jpg at 3 px/pt:
 *   vertex-up regular hexagon (flat? no — point at top); six triangles meet at the centre
 *   circle through all six vertices; figure right column ≈ page y 640–790 pt
 *
 * Geometry (ANS): side s = 24 → hexagon perimeter = 6s = 144; diameter = 2s = 48.
 */
function hexagonInCircle(root) {
  root.append(question(
    "圓內有 6 個一樣大的等邊三角形，組成正六邊形；邊長 = s（用滑桿改）。",
    [
      "Let each equilateral side be $s$ cm (printed $s = 24$).",
      "Hexagon perimeter $= 6s$; circle diameter $= 2s$.",
    ],
  ));
  const svg = scene(B7W, B7H);
  const ctl = slider({ label: "邊長 s（cm）", min: 8, max: 30, step: 1, value: 24 });
  const out = readout();
  const bar = stepBar(3, () => draw());
  const quick = buttonRow([
    ["印題 24 cm", () => ctl.set(24)],
    ["12 cm", () => ctl.set(12)],
    ["18 cm", () => ctl.set(18)],
  ]);
  let s = 24;
  ctl.on((v) => { s = v; draw(); });
  function draw() {
    clear(svg);
    const step = bar.get();
    const peri = 6 * s;
    const diam = 2 * s;
    const k = 130 / Math.max(s, 1);
    const cx = 280, cy = 175;
    const R = s * k;
    const verts = regular(6, cx, cy, R, -Math.PI / 2);
    /* fill circle, then hexagon, then strokes / radii */
    S("circle", { cx, cy, r: R, fill: "#8cc878", stroke: "none" }, svg);
    if (step >= 1) {
      S("path", {
        d: "M" + verts.map(([x, y]) => `${x},${y}`).join("L") + "Z",
        fill: "#46bedc", stroke: "none",
      }, svg);
    }
    S("circle", { cx, cy, r: R, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
    if (step >= 1) {
      S("path", {
        d: "M" + verts.map(([x, y]) => `${x},${y}`).join("L") + "Z",
        fill: "none", stroke: C.ink, "stroke-width": 2,
      }, svg);
    }
    if (step >= 2) {
      for (const [x, y] of verts) segD(svg, cx, cy, x, y, C.ink, 1.4);
      dotD(svg, cx, cy);
    }
    if (step >= 3) {
      const a = verts[0], b = verts[1];
      labD(svg, (a[0] + b[0]) / 2 + 14, (a[1] + b[1]) / 2 - 4, `${fmt(s)} cm`, C.red);
    }
    const ok = Math.abs(s - 24) < 1e-9;
    if (step === 0) {
      out.set(`\\text{circle through 6 vertices}`, true,
        "外接圓：六個頂點都在圓周上；半徑稍後等於三角形邊長 s。", { yes: "圓" });
    } else if (step === 1) {
      out.set(`\\text{regular hexagon}`, true,
        "正六邊形內接於圓；每邊稍後等於半徑。", { yes: "六邊形" });
    } else if (step === 2) {
      out.set(`6 \\times \\text{equilateral triangles}`, true,
        "由中心連到六個頂點，得到 6 個一樣大的等邊三角形；邊長 = 半徑 = s。", { yes: "三角形" });
    } else {
      out.set(
        `\\text{perimeter} = 6 \\times ${fmt(s)} = ${fmt(peri)}\\text{ cm},\\quad
          \\text{diameter} = 2 \\times ${fmt(s)} = ${fmt(diam)}\\text{ cm}`,
        ok,
        `正六邊形由 6 個等邊三角形組成，邊長 = 半徑 = s，所以周界 = 6s，直徑 = 2s。印題 s = 24 → 周界 144 cm、直徑 48 cm。`,
        { yes: "印題值", no: "試印題 24" },
      );
    }
  }
  root.append(svg, bar.el, ctl.el, quick, out.el);
  draw();
}




/* ------------------------------------------------------------------ *
 * q20: 2 identical circles in a rectangle; centres one radius apart.
 * Print lock (p05 crop): centres ≈ 1.0·r apart; height = diameter;
 * width = 3r. Letter-free figure — only centre dots.
 * ANS: (14 + 14÷2)×14 = 294 cm².
 * ------------------------------------------------------------------ */
function q20RectOverlap(root) {
  root.append(question(
    "兩個一樣的圓在長方形內，直徑 14 cm；每個圓心在另一個圓周上。求長方形面積。",
    [
      "Let the diameter be $d = 14$ cm, so $r = 7$ cm.",
      "Height $= d$; width $= 3r$; area $= 3r \\times d$.",
    ],
  ));
  // Fit 3r-wide × 2r-tall figure with margins (slider max d=20 → r=10).
  const svg = scene(560, 320);
  const out = readout();
  const bar = stepBar(4, () => again());
  const dSlider = slider({ label: "直徑 d（cm）", min: 8, max: 20, step: 1, value: 14, play: false });

  function again() {
    const d = dSlider.get();
    const r = d / 2;
    const step = bar.get();
    const PX = 12;                         // px per cm; at d=20, width 360 + margins
    const R = r * PX;
    const left = 70, top = 40;
    const L = [left + R, top + R];
    const Rr = [left + R + R, top + R];    // centres one radius apart
    const rect = [left, top, left + 3 * R, top + 2 * R];
    clear(svg);
    S("rect", {
      x: rect[0], y: rect[1], width: 3 * R, height: 2 * R,
      fill: "#f3f6fa", stroke: C.ink, "stroke-width": 2,
    }, svg);
    circleD(svg, L[0], L[1], R, "rgba(247,194,122,0.45)");
    circleD(svg, Rr[0], Rr[1], R, "rgba(255,217,94,0.45)");
    dotD(svg, L[0], L[1]);
    dotD(svg, Rr[0], Rr[1]);

    if (step >= 1) {
      // height = diameter along left
      segD(svg, left - 18, top, left - 18, top + 2 * R, C.blue, 2);
      labD(svg, left - 28, top + R + 5, `高 = d = ${fmt(d)}`, C.blue, "end");
    }
    if (step >= 2) {
      // centre-to-centre = r
      segD(svg, L[0], L[1], Rr[0], Rr[1], C.green, 2.5);
      labD(svg, (L[0] + Rr[0]) / 2, L[1] - 14, `圓心距 = r = ${fmt(r)}`, C.green);
    }
    if (step >= 3) {
      // width = 3r along bottom
      segD(svg, left, top + 2 * R + 22, left + 3 * R, top + 2 * R + 22, C.amber, 2.5);
      labD(svg, left + 1.5 * R, top + 2 * R + 42, `闊 = 3r = ${fmt(3 * r)}`, C.amber);
    }

    const area = 3 * r * d;
    if (step === 0) {
      out.set(`d = ${fmt(d)}\\text{ cm},\\quad r = ${fmt(r)}\\text{ cm}`, true,
        "兩個一樣的圓；每個圓心在另一個圓周上；圓貼著長方形的上下左右邊。", { yes: "認圖" });
    } else if (step === 1) {
      out.set(`\\text{高} = d = ${fmt(d)}\\text{ cm}`, true,
        "圓貼著上下邊，所以長方形的高 = 直徑。", { yes: "高" });
    } else if (step === 2) {
      out.set(`\\text{圓心距} = r = ${fmt(r)}\\text{ cm}`, true,
        "每個圓心在另一個圓周上，所以兩圓心相距一個半徑。", { yes: "圓心距" });
    } else if (step === 3) {
      out.set(`\\text{闊} = r + r + r = 3r = ${fmt(3 * r)}\\text{ cm}`, true,
        "左緣到左圓心 = r，兩圓心 = r，右圓心到右緣 = r，合共 3r。", { yes: "闊" });
    } else {
      out.set(`\\text{面積} = ${fmt(3 * r)} \\times ${fmt(d)} = ${fmt(area)}\\text{ cm}^2`, true,
        `面積 = 闊 × 高 = 3r × d = ${fmt(3 * r)} × ${fmt(d)} = ${fmt(area)} cm²。`, { yes: "294" });
    }
  }

  dSlider.on(again);
  root.append(svg, bar.el, dSlider.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * q21: 4 identical circles in a 2×2 pack inside a square.
 * Print: square side = 2d; area 100 → side 10 → d = 5.
 * No named points on print — only the square and four rims.
 * ------------------------------------------------------------------ */
function q21FourInSquare(root) {
  root.append(question(
    "正方形內有 4 個一樣的圓，正方形面積 100 cm²。每個圓的直徑是多少？",
    [
      "Area $100 = 10 \\times 10$, so the side is $10$ cm.",
      "Side $= 2 \\times$ diameter, so diameter $= 5$ cm.",
    ],
  ));
  const svg = scene(560, 340);
  const out = readout();
  const bar = stepBar(4, () => again());
  const aSlider = slider({ label: "正方形面積（cm²）", min: 36, max: 196, step: 4, value: 100, play: false });
  const quick = buttonRow([
    ["100", () => { aSlider.set(100); again(); }],
    ["64", () => { aSlider.set(64); again(); }],
    ["144", () => { aSlider.set(144); again(); }],
  ]);

  function again() {
    const area = aSlider.get();
    const side = Math.sqrt(area);
    const d = side / 2;
    const r = d / 2;
    const step = bar.get();
    const PX = 18;
    const Slen = side * PX;
    const R = r * PX;
    /* Top margin ≥ 48 so side dim + label (at top-28 / top-16) stay inside viewBox
     * 0…340 — enrichment put the label at y=0 and the SVG clipped it. */
    const left = (560 - Slen) / 2, top = 52;
    clear(svg);
    S("rect", {
      x: left, y: top, width: Slen, height: Slen,
      fill: "#fff", stroke: C.ink, "stroke-width": 2.2,
    }, svg);
    const centres = [
      [left + R, top + R],
      [left + 3 * R, top + R],
      [left + R, top + 3 * R],
      [left + 3 * R, top + 3 * R],
    ];
    if (step >= 1) {
      for (const [cx, cy] of centres) circleD(svg, cx, cy, R, "#f7c27a");
    }

    if (step >= 2) {
      /* Side marks on two edges + area as side x side. Do not teach square roots (not in P5). */
      const sLab = fmt(side);
      segD(svg, left, top - 16, left + Slen, top - 16, C.blue, 2);
      labD(svg, left + Slen / 2, top - 26, sLab, C.blue);
      segD(svg, left - 16, top, left - 16, top + Slen, C.blue, 2);
      labD(svg, left - 28, top + Slen / 2, sLab, C.blue);
      labD(svg, left + Slen + 14, top + 18, `${sLab} × ${sLab} = ${fmt(area)}`, C.blue, "start");
    }
    if (step >= 3) {
      // one row of two diameters
      segD(svg, left, top + R, left + Slen, top + R, C.green, 2.5);
      labD(svg, left + Slen / 2, top + R - 14, `邊 = 2 × 直徑`, C.green);
    }
    if (step >= 4) {
      // highlight one diameter on the top-left circle
      const [cx0, cy0] = centres[0];
      segD(svg, cx0 - R, cy0, cx0 + R, cy0, C.red, 2.8);
      labD(svg, cx0, cy0 + R + 18, `直徑 = ${fmt(d)}`, C.red);
    }

    if (step === 0) {
      out.set(`\\text{面積} = ${fmt(area)}\\text{ cm}^2`, true,
        "先認正方形；四個一樣的圓稍後排成 2×2，貼著邊且相鄰相切。", { yes: "正方形" });
    } else if (step === 1) {
      out.set(`4\\ \\text{equal circles in a } 2\\times 2`, true,
        "4 個一樣的圓排成 2×2，貼著正方形的邊，相鄰圓亦相切。", { yes: "認圓" });
    } else if (step === 2) {
      out.set(`${fmt(side)} \\times ${fmt(side)} = ${fmt(area)}\\text{ cm}^2`, true,
        "正方形面積 = 邊 × 邊。", { yes: "邊×邊" });
    } else if (step === 3) {
      out.set(`\\text{邊} = 2 \\times \\text{直徑}`, true,
        "橫向兩個直徑剛好等於正方形的邊。", { yes: "2d" });
    } else {
      out.set(`\\text{直徑} = ${fmt(side)} \\div 2 = ${fmt(d)}\\text{ cm}`, true,
        `直徑 = 邊 ÷ 2 = ${fmt(side)} ÷ 2 = ${fmt(d)} cm。`, { yes: "5 cm" });
    }
  }

  aSlider.on(again);
  root.append(svg, bar.el, aSlider.el, quick, out.el);
  again();
}

function q26TrapeziumCentres(root) {
  root.append(question(
    "兩個一樣的大圓、兩個一樣的小圓；把四個圓心連起來，這個四邊形是什麼？",
    [
      "Large centres are $2R$ apart; small centres are $2r$ apart.",
      "The two horizontal sides are parallel and unequal → trapezium.",
    ],
  ));
  const svg = scene(560, 340);
  const out = readout();
  const bar = stepBar(3, () => again());
  const rSlider = slider({ label: "小圓半徑 r（cm）", min: 2, max: 6, step: 0.5, value: 4, play: false });

  function again() {
    const r = rSlider.get();
    /* Print lock (p07 yellow-fill crop): R/r ≈ 1.56 from fill radii.
     * Exact external-tangency isosceles trapezium of centres:
     *   AB_small = 2r,  DC_large = 2R,  AD = BC = R+r,
     *   height = 2√(Rr)   ← NOT (R+r); the latter left blue-V gaps
     *                       because small/large are horizontally offset.
     * No PULL, no yellow seal patches. Fills at exact r; strokes inset by
     * sw/2 so dark rims cannot open a blue-V cusp or bite the contacts. */
    const R = r * 1.56;
    const step = bar.get();
    const PX = 14;
    const rs = r * PX, Rl = R * PX;
    const midX = 280;
    const h = 2 * Math.sqrt(rs * Rl);       // exact external-tangency height
    const topY = 78, botY = topY + h;
    const TL = [midX - rs, topY], TR = [midX + rs, topY];
    const BL = [midX - Rl, botY], BR = [midX + Rl, botY];
    const pad = 18;
    const rx0 = BL[0] - Rl - pad, ry0 = TL[1] - rs - pad;
    const rx1 = BR[0] + Rl + pad, ry1 = BL[1] + Rl + pad;
    clear(svg);
    S("rect", {
      x: rx0, y: ry0, width: rx1 - rx0, height: ry1 - ry0,
      fill: "#cfe0f0", stroke: C.ink, "stroke-width": 1.6,
    }, svg);
    const YEL = "#ffe08a";
    const circles = [[TL[0], TL[1], rs], [TR[0], TR[1], rs], [BL[0], BL[1], Rl], [BR[0], BR[1], Rl]];
    /* Exact external-tangency centres ⇒ fill exteriors just touch.
     * Stroke is INSET (r − sw/2) so the dark rim sits inside the yellow and
     * cannot open a blue-V cusp or dark bite at the four contacts. */
    const SW = 1.5;
    for (const [cx, cy, rr] of circles) {
      S("circle", { cx, cy, r: rr, fill: YEL, stroke: "none" }, svg);
    }
    for (const [cx, cy, rr] of circles) {
      S("circle", { cx, cy, r: Math.max(0.5, rr - SW / 2), fill: "none", stroke: C.ink, "stroke-width": SW }, svg);
    }

    if (step >= 1) {
      for (const [pt, nm] of [[TL, "A"], [TR, "B"], [BR, "C"], [BL, "D"]]) {
        dotD(svg, pt[0], pt[1]);
        labD(svg, pt[0] + 10, pt[1] - 8, nm);
      }
    }
    if (step >= 2) {
      S("path", {
        d: `M${TL[0]},${TL[1]} L${TR[0]},${TR[1]} L${BR[0]},${BR[1]} L${BL[0]},${BL[1]} Z`,
        fill: "rgba(255,200,80,0.22)", stroke: C.amber, "stroke-width": 2.6,
      }, svg);
      for (const pt of [TL, TR, BR, BL]) dotD(svg, pt[0], pt[1]);
    }
    if (step >= 3) {
      segD(svg, TL[0], TL[1] - 14, TR[0], TR[1] - 14, C.blue, 2.5);
      labD(svg, midX, TL[1] - 28, `AB = 2r = ${fmt(2 * r)}`, C.blue);
      segD(svg, BL[0], BL[1] + 14, BR[0], BR[1] + 14, C.green, 2.5);
      labD(svg, midX, BL[1] + 34, `DC = 2R = ${fmt(2 * R)}`, C.green);
    }

    if (step === 0) {
      out.set(`r = ${fmt(r)}\\text{ cm},\\quad R \\approx ${fmt(R)}\\text{ cm}`, true,
        "上面兩個小圓一樣大、下面兩個大圓一樣大；四邊外切（圓心距 2r／2R／R+r，高 2√(Rr)）。", { yes: "認圖" });
    } else if (step === 1) {
      out.set(`A,B = \\text{小圓心},\\quad D,C = \\text{大圓心}`, true,
        "標出四個圓心（教學用字母；印刷圖只有圓，沒有字母）。", { yes: "圓心" });
    } else if (step === 2) {
      out.set(`ABCD`, true,
        "把四個圓心連起來，得到四邊形 ABCD。", { yes: "四邊形" });
    } else {
      out.set(`\\text{trapezium}`, true,
        `AB ∥ DC（兩組圓心同高），但 AB = 2r ≠ DC = 2R，所以是梯形 trapezium。`, { yes: "梯形" });
    }
  }

  rSlider.on(again);
  root.append(svg, bar.el, rSlider.el, out.el);
  again();
}

/* ------------------------------------------------------------------ *
 * q27: 3 concentric circles, centre S; radii 1 : 2 : 3.
 * Print: blue rims, S under the centre mark. Hand-drawn ratios ≈1:2:2.2;
 * widget locks the stated 1:2:3 (cm truth), not letter ink.
 * (a) middle d=20 → largest d=30; (b) largest d=48 → middle r=16.
 * ------------------------------------------------------------------ */
function q27ConcentricRatios(root) {
  root.append(question(
    "S 是三個同心圓的圓心。中圓半徑 = 2 × 小圓；大圓半徑 = 3 × 小圓。",
    [
      "(a) Middle diameter $20$ → largest diameter $30$.",
      "(b) Largest diameter $48$ → middle radius $16$.",
    ],
  ));
  const svg = scene(560, 340);
  const out = readout();
  const bar = stepBar(4, () => again());
  const mode = slider({
    label: "題目", min: 0, max: 1, step: 1, value: 0, play: false,
    fmt: (v) => (v < 0.5 ? "(a) 中圓直徑 20" : "(b) 大圓直徑 48"),
  });

  function again() {
    const partB = mode.get() >= 0.5;
    const step = bar.get();
    let small, middle, large;
    if (!partB) {
      middle = 10;                 // diameter 20
      small = middle / 2;
      large = 3 * small;
    } else {
      large = 24;                  // diameter 48
      small = large / 3;
      middle = 2 * small;
    }
    const PX = 5.2;
    const cx = 280, cy = 170;
    clear(svg);
    S("circle", { cx, cy, r: large * PX, fill: "none", stroke: "#5ba4d6", "stroke-width": 2.4 }, svg);
    S("circle", { cx, cy, r: middle * PX, fill: "none", stroke: "#5ba4d6", "stroke-width": 2.2 }, svg);
    S("circle", { cx, cy, r: small * PX, fill: "none", stroke: "#5ba4d6", "stroke-width": 2 }, svg);
    // centre mark + letter S below (print: letter under the mark)
    S("path", {
      d: `M${cx - 5},${cy} L${cx + 5},${cy} M${cx},${cy - 5} L${cx},${cy + 5}`,
      stroke: C.ink, "stroke-width": 1.6,
    }, svg);
    labD(svg, cx, cy + 18, "S");

    if (step >= 1) {
      segD(svg, cx, cy, cx + small * PX, cy, C.green, 2.5);
      labD(svg, cx + small * PX / 2, cy - 12, `r = ${fmt(small)}`, C.green);
    }
    if (step >= 2) {
      segD(svg, cx, cy, cx, cy - middle * PX, C.blue, 2.5);
      labD(svg, cx + 14, cy - middle * PX / 2, `2r = ${fmt(middle)}`, C.blue, "start");
    }
    if (step >= 3) {
      segD(svg, cx, cy, cx - large * PX * 0.7, cy - large * PX * 0.7, C.amber, 2.5);
      const lx = cx - large * PX * 0.35, ly = cy - large * PX * 0.35;
      labD(svg, lx - 8, ly - 8, `3r = ${fmt(large)}`, C.amber, "end");
    }

    if (step === 0) {
      out.set(`\\text{S 是圓心}`, true,
        "三個圓同一個圓心 S；半徑比小：中：大 = 1 : 2 : 3。", { yes: "認圖" });
    } else if (step === 1) {
      out.set(`r = ${fmt(small)}\\text{ cm}`, true,
        partB
          ? `大圓直徑 48 → 大圓半徑 24 = 3r → r = 8。`
          : `中圓直徑 20 → 中圓半徑 10 = 2r → r = 5。`,
        { yes: "小圓 r" });
    } else if (step === 2) {
      out.set(`\\text{中圓半徑} = 2r = ${fmt(middle)}\\text{ cm}`, true,
        "中圓半徑是小圓的兩倍。", { yes: "中圓" });
    } else if (step === 3) {
      out.set(`\\text{大圓半徑} = 3r = ${fmt(large)}\\text{ cm}`, true,
        "大圓半徑是小圓的三倍。", { yes: "大圓" });
    } else if (!partB) {
      out.set(`\\text{大圓直徑} = 2 \\times ${fmt(large)} = ${fmt(2 * large)}\\text{ cm}`, true,
        "(a) 大圓直徑 = 30 cm。", { yes: "(a) 30" });
    } else {
      out.set(`\\text{中圓半徑} = ${fmt(middle)}\\text{ cm}`, true,
        "(b) 中圓半徑 = 16 cm。", { yes: "(b) 16" });
    }
  }

  mode.on(again);
  root.append(svg, bar.el, mode.el, out.el);
  again();
}

const REGISTRY = {
  q11: (root) => nestedRadii(root),
  q12: (root) => threeOnDiameter(root),
  q13: (root) => fourCircleTrapezium(root, "q13"),
  q14: (root) => fourCircleTrapezium(root, "q14"),
  q15: (root) => fourCircleTrapezium(root, "q15"),
  q16: (root) => shadedRhombus(root),
  q17: (root) => hexagonInCircle(root),
  q18: (root) => tangentModel(root, "q18"),
  q19: (root) => tangentModel(root, "q19"),
  q20: (root) => q20RectOverlap(root),
  q21: (root) => q21FourInSquare(root),
  q22: (root) => tangentModel(root, "q22"),
  q23: (root) => tangentModel(root, "q23"),
  q24: (root) => tangentModel(root, "q24"),
  q25: (root) => tangentModel(root, "q25"),
  q26: (root) => q26TrapeziumCentres(root),
  q27: (root) => q27ConcentricRatios(root),
  q28: (root) => tangentModel(root, "q28"),
  q29: (root) => tangentModel(root, "q29"),
};

export function hasGraphic(id) {
  return Boolean(REGISTRY[id]);
}

export function mountGraphic(id, root) {
  REGISTRY[id]?.(root);
}
