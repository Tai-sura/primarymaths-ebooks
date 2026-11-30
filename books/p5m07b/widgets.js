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

const PRESETS = ["q18", "q19", "q23", "q24", "q25", "q28"];

function tangentModel(root, start) {
  root.append(question(
    "六個預設都是同一個模型：相切的圓，圓心距離等於兩個半徑的和；一個圓包含另一個時，"
    + "圓心距離等於兩個半徑的差。拉滑桿改變其中一個半徑，圖上所有長度會一齊重算。"));
  const svg = scene(B7W, B7H);
  const out = readout();

  let id = PRESETS.includes(start) ? start : "q18";
  let v = 0;                                    // the slider's value, in cm (or cm of overlap)

  const SLIDE = {
    q18: { label: "小圓直徑 d（cm）", min: 6, max: 56, step: 2, value: 36 },
    q19: { label: "綠圓半徑（cm）", min: 10, max: 24, step: 1, value: 16 },
    q23: { label: "大圓半徑 R（cm）", min: 6, max: 20, step: 1, value: 12 },
    q24: { label: "中圓半徑（cm）", min: 5, max: 15, step: 1, value: 10 },
    q25: { label: "大圓半徑 OM（cm）", min: 2, max: 5.5, step: 0.1, value: 3.2 },
    q28: { label: "兩圓重疊（cm）", min: 2, max: 6, step: 0.5, value: 4 },
  };

  const bar = H("div", { class: "g-btns" });
  const buttons = {};
  for (const p of PRESETS) {
    const b = H("button", { type: "button", onclick: () => { id = p; sync(); again(); } }, [p.toUpperCase()]);
    buttons[p] = b;
    bar.append(b);
  }
  /* One slider per preset - min, max, step and label are fixed when a slider is built, so a
   * single shared control would clamp q25's 3.2 to q18's minimum of 6 and keep q18's label. */
  const SLIDERS = {};
  for (const p of PRESETS) {
    const s = slider(SLIDE[p]);
    s.on((val) => { if (p === id) { v = val; again(); } });
    s.el.hidden = p !== id;
    s.el.style.display = p === id ? "" : "none";
    SLIDERS[p] = s;
  }

  function sync() {
    buttons[id].classList.add("on");
    for (const p of PRESETS) if (p !== id) buttons[p].classList.remove("on");
    v = SLIDE[id].value;
    for (const p of PRESETS) {
      const on = p === id;
      SLIDERS[p].el.hidden = !on;
      SLIDERS[p].el.style.display = on ? "" : "none";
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
      /* Printed figure measured on pages/p06.jpg (3 px/pt): Z (405.0, 667.3) r 34, X (490.0, 667.3)
       * r 50.7, Y (435.3, 626.7) r 16, so Z and X sit on one line 85.3 pt = 25 cm apart, Y is 9 cm
       * right and 12 cm above Z, and the page's scale is 3.40 pt/cm. The square keeps its side = the
       * medium radius (10 cm - the answer's 100 cm2); its corner sits on Z and its two free corners
       * carry the right angles, as the page draws them. */
      const m = v, XY = 20, r = 5, R = 15;
      const YZ = r + m, XZ = R + m;
      const k = 250 / 27;
      const Z = [cx - 150, cy + 60], X = [Z[0] + 25 * k, Z[1]];
      const yx = (YZ * YZ + 625 - XY * XY) / 50;
      const yy = Math.sqrt(Math.max(0, YZ * YZ - yx * yx));
      const Y = [Z[0] + yx * k, Z[1] - yy * k];
      circleD(svg, X[0], X[1], R * k, "#e8f1fb");
      circleD(svg, Z[0], Z[1], m * k, "#dcecd2");
      circleD(svg, Y[0], Y[1], r * k, "#fbe3c0");
      for (const [a, b] of [[Z, Y], [Y, X], [Z, X]]) segD(svg, a[0], a[1], b[0], b[1], C.ink, 1.6);
      const ux = (Y[0] - Z[0]) / (YZ * k), uy = (Y[1] - Z[1]) / (YZ * k);
      const rot = (vx, vy, a) => [vx * Math.cos(a) - vy * Math.sin(a), vx * Math.sin(a) + vy * Math.cos(a)];
      const d1 = rot(ux, uy, -Math.PI / 4), d2 = rot(ux, uy, Math.PI / 4);
      const sq = m * k;
      const c1 = [Z[0] + sq * d1[0], Z[1] + sq * d1[1]];
      const c2 = [Z[0] + sq * d2[0], Z[1] + sq * d2[1]];
      const c3 = [c1[0] + (c2[0] - Z[0]), c1[1] + (c2[1] - Z[1])];
      S("polygon", { points: [Z, c1, c3, c2].map((q) => q.join(",")).join(" "),
        fill: "#b9c2c8", "fill-opacity": 0.72, stroke: C.ink, "stroke-width": 1.6 }, svg);
      const mark = (p0, a, b, size = 11) => {
        const u = [a[0] - p0[0], a[1] - p0[1]], w = [b[0] - p0[0], b[1] - p0[1]];
        const lu = Math.hypot(...u) || 1, lw = Math.hypot(...w) || 1;
        const p1 = [p0[0] + (u[0] / lu) * size, p0[1] + (u[1] / lu) * size];
        const p2 = [p0[0] + (u[0] / lu + w[0] / lw) * size, p0[1] + (u[1] / lu + w[1] / lw) * size];
        const p3 = [p0[0] + (w[0] / lw) * size, p0[1] + (w[1] / lw) * size];
        S("path", { d: `M${p1[0]},${p1[1]} L${p2[0]},${p2[1]} L${p3[0]},${p3[1]}`, fill: "none", stroke: C.ink, "stroke-width": 1.4 }, svg);
      };
      mark(c1, Z, c3);
      mark(c2, Z, c3);
      for (const [pt, nm, dx, dy] of [[Z, "Z", -18, 6], [Y, "Y", -6, -12], [X, "X", 12, 16], [c2, "W", 14, 14]]) {
        dotD(svg, pt[0], pt[1]);
        labD(svg, pt[0] + dx, pt[1] + dy, nm);
      }
      out.set(`\\text{square} = ${m} \\times ${m} = ${f(m * m)}\\text{ cm}^2`, true,
        `XY = 20，三角形 XYZ 周界 = 20 + ${f(YZ)} + ${f(XZ)} = ${f(20 + YZ + XZ)} cm。陰影正方形的邊 = 中圓半徑 ${m} cm（印刷圖冇標這個關係），面積 = ${m} × ${m} = ${f(m * m)} cm²。`,
        { yes: "面積" });
    } else if (id === "q25") {
      /* The page (p07) shows one big circle with four equal small circles whose centres P Q R S lie
       * on its rim in a square, O at the centre, M at the bottom of the rim, so PO = OM = R and PR
       * is a diameter. Measured there: big circle r 45.3 pt and a small circle's centre 66.5 pt from
       * O - the print is NOT to scale, which is why this follows the tangency instead. */
      const R = v, r = R / Math.SQRT2, k = 230 / (2 * R);
      S("circle", { cx, cy, r: R * k, fill: "none", stroke: C.ink, "stroke-width": 2 }, svg);
      const pts = [];
      for (let i = 0; i < 4; i++) {
        const a = (-135 + 90 * i) * Math.PI / 180;
        pts.push([cx + R * k * Math.cos(a), cy + R * k * Math.sin(a)]);
      }
      for (const p of pts) circleD(svg, p[0], p[1], r * k, "#f7dcea");
      for (let i = 0; i < 4; i++) segD(svg, pts[i][0], pts[i][1], pts[(i + 1) % 4][0], pts[(i + 1) % 4][1], C.ink, 1.4);
      segD(svg, pts[0][0], pts[0][1], pts[2][0], pts[2][1], C.ink, 1.4);
      dotD(svg, cx, cy);
      labD(svg, cx + 10, cy - 8, "O");
      const nm = ["P", "Q", "R", "S"];
      pts.forEach((p, i) => { dotD(svg, p[0], p[1]); labD(svg, p[0] - 16, p[1] - 8, nm[i]); });
      const M = [cx, cy + R * k];
      segD(svg, cx, cy, M[0], M[1], C.grey, 1.2, "5 4");
      dotD(svg, M[0], M[1]);
      labD(svg, M[0], M[1] + 20, "M");
      out.set(`\\text{PO} = \\text{OM} = ${f(R)}\\text{ cm},\\qquad \\text{PR} = 2 \\times ${f(R)} = ${f(2 * R)}\\text{ cm}`, true,
        `P 和 M 都在大圓周上，所以 PO 和 OM 都是大圓的半徑：OM 是 ${f(R)} cm，PO 也是 ${f(R)} cm。PR 穿過圓心 O，是直徑 = ${f(2 * R)} cm。（印刷圖把小圓畫得偏外；小圓的圓心其實在大圓周上）`,
        { yes: "PO, PR" });
    } else {
      /* The page (p08) shows three equal circles in a row, overlapping 4 cm, centres A B C on one
       * line, with an orange small circle of diameter BC beside C. Measured there: large r 48.3 pt
       * (7 cm), centre distance 70 pt (10 cm), scale 7 pt/cm. */
      const R = 7, ov = v, AB = 2 * R - ov, r = AB / 2;
      const k = 430 / (2 * AB + 2 * R);
      const A = [30 + R * k, cy], B = [A[0] + AB * k, cy], Cc = [A[0] + 2 * AB * k, cy];
      for (const p of [A, B, Cc]) circleD(svg, p[0], p[1], R * k, "#f7f0a6");
      circleD(svg, (B[0] + Cc[0]) / 2, cy, r * k, "#f2b439");
      segD(svg, A[0], A[1], Cc[0], Cc[1], C.ink, 1.4);
      for (const [p, nm] of [[A, "A"], [B, "B"], [Cc, "C"]]) { dotD(svg, p[0], p[1]); labD(svg, p[0], p[1] - 14, nm); }
      segD(svg, A[0], A[1], A[0], A[1] - R * k, C.ink, 1.2);
      labD(svg, A[0] + 16, A[1] - R * k * 0.55, "7 cm", C.ink, "start");
      for (const [p1, p2] of [[A, B], [B, Cc]]) {
        const x1 = p2[0] - R * k, x2 = p1[0] + R * k, yy = cy + R * k + 34;
        segD(svg, x1, cy + R * k - 40, x1, yy + 10, C.grey, 1.1, "5 4");
        segD(svg, x2, cy + R * k - 40, x2, yy + 10, C.grey, 1.1, "5 4");
        segD(svg, x1, yy, x2, yy, C.ink, 1.6);
        for (const x of [x1, x2]) segD(svg, x, yy - 6, x, yy + 6, C.ink, 1.6);
        labD(svg, (x1 + x2) / 2, yy + 26, `${f(ov)} cm`, C.ink);
      }
      out.set(`\\text{AC} = 2 \\times (14 - ${v}) = ${f(2 * AB)}\\text{ cm},\\quad \\text{small } d = ${f(2 * r)}\\text{ cm}`, true,
        `大圓直徑 14 cm，兩個圓重疊 ${v} cm，所以圓心距 = 14 − ${v} = ${f(AB)} cm；AC = 2 × ${f(AB)} = ${f(2 * AB)} cm。小圓直徑等於 BC 的距離 = ${f(2 * r)} cm，半徑 = ${f(r)} cm。`,
        { yes: "AC" });
    }
  }

  sync();
  root.append(svg, bar, ...PRESETS.map((p) => SLIDERS[p].el), out.el);
  again();
}

const REGISTRY = {
  q18: (root) => tangentModel(root, "q18"),
  q19: (root) => tangentModel(root, "q19"),
  q23: (root) => tangentModel(root, "q23"),
  q24: (root) => tangentModel(root, "q24"),
  q25: (root) => tangentModel(root, "q25"),
  q28: (root) => tangentModel(root, "q28"),
};

export function hasGraphic(id) {
  return Boolean(REGISTRY[id]);
}

export function mountGraphic(id, root) {
  REGISTRY[id]?.(root);
}
