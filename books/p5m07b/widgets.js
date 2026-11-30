/**
 * Interactive graphics for P5 Maths 07 Circles (B).
 * House rules: docs/03-authoring-style.md §5.
 *
 * One model, six presets. Every preset is a set of circles whose centres are placed from the
 * tangency itself - touching circles have their centres one radius-sum apart, a contained circle
 * one radius-difference apart - so nothing on the canvas can drift away from the geometry. The
 * six presets are the questions whose printed figures are made of tangent circles:
 *
 *   q18  concentric: R = 30, small diameter 36, find RS          (RS = R - d/2)
 *   q19  three mutually tangent: r = 8, 16, 24, triangle FGH      (perimeter = 96)
 *   q23  two large R and two small r = 9 round a rhombus, 84 cm   (side 21 -> R = 12)
 *   q24  large / medium / small, XY = 20, triangle XYZ = 60       (medium radius 10 -> square 100)
 *   q25  big circle with four equal circles centred on its rim    (PO = 3.2, PR = 6.4)
 *   q28  three equal circles overlapping by 4, small circle inside (AC = 20, small d = 10)
 *
 * The two modes the page teaches are both here: mode 1 is a row of touching circles (q28), mode 2
 * is a circle contained in another (q18 q28's small circle). The slider moves one radius; every
 * length on the canvas and in the reading is recomputed from it.
 */

import { C, S, T, H, fmt, scene, clear, slider, readout, question } from "../../engine/widgets/kit.js";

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
    if (id === "q18") {
      /* Concentric: both circles share Q, so RS is what is left of the radius after QR. */
      const R = 30, r = v / 2, k = 230 / (2 * R);
      circleD(svg, cx, cy, R * k, "#f7c27a");
      circleD(svg, cx, cy, r * k, "#ffd95e");
      segD(svg, cx - R * k, cy, cx + R * k, cy);
      dotD(svg, cx - R * k, cy); dotD(svg, cx, cy); dotD(svg, cx + r * k, cy); dotD(svg, cx + R * k, cy);
      labD(svg, cx - R * k - 12, cy - 8, "P", C.ink, "end");
      labD(svg, cx + 2, cy - 14, "Q");
      labD(svg, cx + r * k + 10, cy - 10, "R", C.ink, "start");
      labD(svg, cx + R * k + 12, cy - 8, "S", C.ink, "start");
      dimD(svg, cx + r * k, cy + 30, cx + R * k, cy + 30, `RS = ${f(30 - r)} cm`, C.red, 0, 20);
      out.set(`\\text{RS} = ${R} - ${v} \\div 2 = ${f(R - r)}\\text{ cm}`, true,
        `PQ 是大圓半徑 ${R} cm；QR 是小圓半徑 ${f(r)} cm（直徑 ${v} cm 的一半）。兩個圓同一個圓心，所以 RS 就是大圓半徑減小圓半徑。`,
        { yes: "RS" });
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
      for (let i = 0; i < 3; i++) { dotD(svg, P[i][0], P[i][1]); labD(svg, P[i][0] - 14, P[i][1] - 6, names[i]); }
      segD(svg, P[0][0], P[0][1], P[1][0], P[1][1], C.ink, 1.6);
      segD(svg, P[0][0], P[0][1], P[2][0], P[2][1], C.ink, 1.6);
      segD(svg, P[1][0], P[1][1], P[2][0], P[2][1], C.ink, 1.6);
      labD(svg, (P[0][0] + P[1][0]) / 2 - 14, (P[0][1] + P[1][1]) / 2, `${f(FG)}`, C.blue);
      labD(svg, (P[0][0] + P[2][0]) / 2 + 10, (P[0][1] + P[2][1]) / 2 - 12, `${f(FH)}`, C.pink);
      labD(svg, (P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2 + 24, `${f(GH)}`, C.green);
      out.set(`\\text{perimeter} = ${f(FG)} + ${f(FH)} + ${f(GH)} = ${f(FG + FH + GH)}\\text{ cm}`, true,
        `橙圓半徑 8、綠圓半徑 ${rg}、藍圓直徑 48（半徑 24）。每兩圓相切，所以 FGH 每邊都是一個半徑和：FG = ${f(FG)}、FH = ${f(FH)}、GH = ${f(GH)}。`,
        { yes: "周界" });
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
      const area = (2 * v) * v / 2;
      out.set(`\\text{area} = \\text{AC} \\times \\text{BO} \\div 2 = ${f(2 * v)} \\times ${f(v)} \\div 2 = ${f(area)}\\text{ cm}^2`, true,
        `AC 是直徑 = 2 × ${f(v)} = ${f(2 * v)} cm；BO 是半徑 ${f(v)} cm 而且垂直 AC。三角形 ABC 的面積 = 底 × 高 ÷ 2 = ${f(2 * v)} × ${f(v)} ÷ 2 = ${f(area)} cm²。`,
        { yes: "面積" });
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
      for (const [a, b] of [[P, Q], [Q, Rr], [Rr, Sp], [Sp, P]]) segD(svg, a[0], a[1], b[0], b[1], C.ink, 1.6);
      for (const [pt, nm] of [[P, "P"], [Q, "Q"], [Rr, "R"], [Sp, "S"]]) { dotD(svg, pt[0], pt[1]); labD(svg, pt[0] + 10, pt[1] - 8, nm); }
      labD(svg, (P[0] + Q[0]) / 2 + 12, (P[1] + Q[1]) / 2, `${f(side)}`, C.blue);
      /* The first line is the question's own arithmetic (84 cm, so side 21 and R = 12) and never
       * moves; the second line carries what the slider is showing. A single line would print
       * "84 ÷ 4 = 15" the moment the slider left 12. */
      out.set(`\\begin{aligned}84 \\div 4 &= 21,\\quad R = 21 - 9 = 12\\text{ cm}\\\\[-2pt] `
        + `\\text{現在 } R &= ${f(R)}\\text{ cm} \\Rightarrow \\text{周界} = 4 \\times ${f(side)} = ${f(4 * side)}\\text{ cm}\\end{aligned}`, true,
        `四個圓兩兩相切，所以菱形每邊都是一個大半徑加一個小半徑：${R} + 9 = ${f(side)}。周界 = 4 × ${f(side)} = ${f(4 * side)} cm。`,
        { yes: "周界" });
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
      out.set(`\\text{square} = ${v} \\times ${v} = ${f(v * v)}\\text{ cm}^2`, true,
        `兩圓相切，所以圓心距 = 兩個半徑的和：XY = 大圓半徑 + 小圓半徑 = 20 cm。三角形 XYZ 周界 60 cm，所以 XZ + YZ = 40 cm；XZ 和 YZ 合起來 = XY 再加 2 個中圓半徑 = 20 + 2 × 中圓半徑，所以 2 × 中圓半徑 = 20，中圓半徑 = 10 cm。陰影正方形的邊 = 中圓半徑 = 10 cm，面積 = 10 × 10 = 100 cm²。印刷圖只是示意，邊長以計算為準。`,
        { yes: "面積" });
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
      out.set(`\\text{PO} = \\text{OM} = ${f(R)}\\text{ cm},\\qquad \\text{PR} = 2 \\times ${f(R)} = ${f(2 * R)}\\text{ cm}`, true,
`O 是正方形 PQRS 的中心，P、Q、R、S 到 O 的距離都是對角線的一半，所以 OP = OR。M 到 O 的距離與 P 到 O 的距離相同，所以 PO = OM = ${f(R)} cm。PR 穿過 O，是正方形的一條對角線 = ${f(R)} × 2 = ${f(2 * R)} cm。`,
        { yes: "PO, PR" });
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
  root.append(...(ctl ? [svg, ctl, out.el] : [svg, out.el]));
  again();
}

const REGISTRY = {
  q18: (root) => tangentModel(root, "q18"),
  q19: (root) => tangentModel(root, "q19"),
  q22: (root) => tangentModel(root, "q22"),
  q23: (root) => tangentModel(root, "q23"),
  q24: (root) => tangentModel(root, "q24"),
  q25: (root) => tangentModel(root, "q25"),
  q28: (root) => tangentModel(root, "q28"),
  q29: (root) => tangentModel(root, "q29"),
};

export function hasGraphic(id) {
  return Boolean(REGISTRY[id]);
}

export function mountGraphic(id, root) {
  REGISTRY[id]?.(root);
}
