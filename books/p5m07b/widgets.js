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
      /* XY is a radius sum, the medium radius is what the square is worth. */
      const m = v, XY = 20, r = 5, R = 15;
      const YZ = r + m, XZ = R + m;
      const k = 250 / (XZ + 10);
      /* Y at the top, the side to Z leaning left and the side to X leaning right; the angle at Y
       * follows the three sides, so at m = 10 it is the page's 90 deg (15-20-25). */
      const th1 = 160 * Math.PI / 180;
      const angleY = Math.acos(Math.max(-1, Math.min(1, (YZ * YZ + XY * XY - XZ * XZ) / (2 * YZ * XY))));
      const Y = [cx + 6, cy - 118];
      const Z = [Y[0] + YZ * k * Math.cos(th1), Y[1] + YZ * k * Math.sin(th1)];
      const X = [Y[0] + XY * k * Math.cos(th1 - angleY), Y[1] + XY * k * Math.sin(th1 - angleY)];
      circleD(svg, X[0], X[1], R * k, "#e7f0fa");
      circleD(svg, Z[0], Z[1], m * k, "#cfe3c8");
      circleD(svg, Y[0], Y[1], r * k, "#f7d9a8");
      for (const [a, b] of [[Z, Y], [Y, X], [Z, X]]) segD(svg, a[0], a[1], b[0], b[1], C.ink, 1.6);
      /* The shaded square: Z is one corner, the two sides that leave it are the medium radius m,
       * and the right angles are marked at the two corners that are not circle centres. */
      const ux = (Y[0] - Z[0]) / (YZ * k), uy = (Y[1] - Z[1]) / (YZ * k);
      const rot = (vx, vy, a) => [vx * Math.cos(a) - vy * Math.sin(a), vx * Math.sin(a) + vy * Math.cos(a)];
      const dir1 = rot(ux, uy, -Math.PI / 4), dir2 = rot(ux, uy, Math.PI / 4);
      const sq = m * k;
      const c1 = [Z[0] + sq * dir1[0], Z[1] + sq * dir1[1]];
      const c2 = [Z[0] + sq * dir2[0], Z[1] + sq * dir2[1]];
      const c3 = [c1[0] + (c2[0] - Z[0]), c1[1] + (c2[1] - Z[1])];
      S("polygon", { points: [Z, c1, c3, c2].map((q) => q.join(",")).join(" "),
        fill: "#b9c2c8", "fill-opacity": 0.72, stroke: C.ink, "stroke-width": 1.6 }, svg);
      const mark = (p0, a, b, size = 10) => {
        const u = [a[0] - p0[0], a[1] - p0[1]], v = [b[0] - p0[0], b[1] - p0[1]];
        const lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1;
        const p1 = [p0[0] + (u[0] / lu) * size, p0[1] + (u[1] / lu) * size];
        const p2 = [p0[0] + (u[0] / lu + v[0] / lv) * size, p0[1] + (u[1] / lu + v[1] / lv) * size];
        const p3 = [p0[0] + (v[0] / lv) * size, p0[1] + (v[1] / lv) * size];
        S("path", { d: `M${p1[0]},${p1[1]} L${p2[0]},${p2[1]} L${p3[0]},${p3[1]}`, fill: "none", stroke: C.ink, "stroke-width": 1.3 }, svg);
      };
      mark(c1, Z, c3);
      mark(c2, Z, c3);
      for (const [pt, nm, dx, dy] of [[Y, "Y", 10, -10], [X, "X", 10, 12], [Z, "Z", -16, -6]]) {
        dotD(svg, pt[0], pt[1]);
        labD(svg, pt[0] + dx, pt[1] + dy, nm);
      }
      out.set(`\\text{square} = ${m} \\times ${m} = ${f(m * m)}\\text{ cm}^2`, true,
        `XY = 20，三角形 XYZ 周界 = XY + YZ + ZX = 20 + ${f(YZ)} + ${f(XZ)} = ${f(20 + YZ + XZ)} cm。中圓半徑 = ${m} cm，也就是陰影正方形的邊長，面積 = ${m} × ${m} = ${f(m * m)} cm²。`,
        { yes: "面積" });
    } else if (id === "q25") {
      /* The four small circles are centred on the big circle itself, so PO is a radius. */
      const R = v, r = R / Math.SQRT2, k = 230 / (2 * R);
      circleD(svg, cx, cy, R * k, "#f7e0f0");
      const pts = [];
      for (let i = 0; i < 4; i++) {
        const a = (-135 + 90 * i) * Math.PI / 180;
        pts.push([cx + R * k * Math.cos(a), cy + R * k * Math.sin(a)]);
      }
      circleD(svg, cx, cy, R * k, "none");
      for (const p of pts) circleD(svg, p[0], p[1], r * k, "#f7e0f0");
      for (let i = 0; i < 4; i++) segD(svg, pts[i][0], pts[i][1], pts[(i + 1) % 4][0], pts[(i + 1) % 4][1], C.ink, 1.4);
      segD(svg, pts[0][0], pts[0][1], pts[2][0], pts[2][1], C.ink, 1.4);
      dotD(svg, cx, cy);
      labD(svg, cx + 10, cy - 8, "O");
      const nm = ["P", "Q", "R", "S"];
      pts.forEach((p, i) => { dotD(svg, p[0], p[1]); labD(svg, p[0] - 14, p[1] - 8, nm[i]); });
      const M = [cx, cy + R * k];
      segD(svg, cx, cy, M[0], M[1], C.grey, 1.2, "5 4");
      dotD(svg, M[0], M[1]);
      labD(svg, M[0], M[1] + 20, "M");
      out.set(`\\text{PO} = \\text{OM} = ${f(R)}\\text{ cm},\\qquad \\text{PR} = 2 \\times ${f(R)} = ${f(2 * R)}\\text{ cm}`, true,
        `P 和 M 都在大圓周上，所以 PO 和 OM 都是大圓的半徑：OM 是 ${f(R)} cm，PO 也是 ${f(R)} cm。PR 穿過圓心 O，是直徑 = ${f(2 * R)} cm。`,
        { yes: "PO, PR" });
    } else {
      /* q28: three equal circles in a row, overlapping; the small circle sits inside the last. */
      const R = 7, ov = v, AB = 2 * R - ov, r = AB / 2;   // the small circle's diameter is AB
      const k = 430 / (2 * AB + 2 * R);
      const A = [cx - (AB + R) * k, cy], B = [A[0] + AB * k, cy], Cc = [A[0] + 2 * AB * k, cy];
      for (const p of [A, B, Cc]) circleD(svg, p[0], p[1], R * k, "#f6f0a8");
      const Sm = [Cc[0] + (R - r) * k, cy];
      circleD(svg, Sm[0], Sm[1], r * k, "#f2b439");
      segD(svg, A[0], A[1], Cc[0], Cc[1], C.ink, 1.4);
      for (const [p, nm] of [[A, "A"], [B, "B"], [Cc, "C"]]) { dotD(svg, p[0], p[1]); labD(svg, p[0], p[1] - 14, nm); }
      dimD(svg, A[0], cy + R * k + 30, Cc[0], cy + R * k + 30, `AC = ${f(2 * AB)} cm`, C.red, 0, 18);
      out.set(`\\text{AC} = 2 \\times (14 - ${v}) = ${f(2 * AB)}\\text{ cm},\\quad \\text{small } d = ${f(2 * r)}\\text{ cm}`, true,
        `大圓直徑 14 cm，兩個圓重疊 ${v} cm，所以圓心距 = 14 − ${v} = ${f(AB)} cm；AC = 2 × ${f(AB)} = ${f(2 * AB)} cm。小圓貼着 C 右邊，直徑 = ${f(2 * r)} cm，半徑 = ${f(r)} cm。`,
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
