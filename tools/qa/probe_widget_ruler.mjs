/**
 * Real-reader probe: OneNote-style ruler on the open widget surface.
 * Geometry/pixel evidence for show, drag, rotate, draw-along, plus controls + print.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.resolve(process.env.PROBE_OUT || "/workspace/p5m07-widget-ink-2026-12-05");
const CHROME = process.env.CHROME || "/usr/bin/google-chrome";
fs.mkdirSync(OUT, { recursive: true });

const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json",
  ".css": "text/css", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff",
  ".ttf": "font/ttf", ".webmanifest": "application/manifest+json",
};
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = path.join(ROOT, url.endsWith("/") ? `${url}index.html` : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
  defaultViewport: { width: 1180, height: 820, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
});

const fails = [];
const fail = (m) => { fails.push(m); console.error("FAIL:", m); };

async function mouse(cdp, type, x, y, pointerType = "mouse") {
  await cdp.send("Input.dispatchMouseEvent", {
    type, x, y, button: "left",
    buttons: type === "mouseReleased" ? 0 : 1,
    clickCount: 1, pointerType, force: pointerType === "pen" ? 0.5 : undefined,
  });
}

async function drag(cdp, x0, y0, x1, y1, pointerType = "mouse") {
  await mouse(cdp, "mousePressed", x0, y0, pointerType);
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await mouse(cdp, "mouseMoved", x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, pointerType);
  }
  await mouse(cdp, "mouseReleased", x1, y1, pointerType);
  await sleep(100);
}

function rulerInfo() {
  return (() => {
    const sheet = document.querySelector("#graphic.open .sheet-widget, .pane-fp.open .sheet-widget");
    const box = sheet?.querySelector(":scope > .ink-ruler");
    if (!box) return { present: false };
    const grip = box.querySelector(".ink-ruler-grip");
    const knob = box.querySelector(".ink-ruler-knob");
    const label = box.querySelector(".ink-ruler-label");
    const br = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    };
    return {
      present: true,
      hidden: box.hidden,
      key: sheet.dataset.key,
      transform: box.style.transform || "",
      angleText: label?.textContent || "",
      grip: grip ? br(grip) : null,
      knob: knob ? br(knob) : null,
      box: br(box),
      inWidget: Boolean(box.closest(".sheet-widget")),
    };
  });
}

async function countWidgetInk(page) {
  return page.evaluate(() => {
    let n = 0;
    for (const c of document.querySelectorAll(".sheet-widget canvas[data-layer='ink']")) {
      if (c.width < 2) continue;
      const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) n += 1;
    }
    return n;
  });
}

async function probe(bookId, qid) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}reader.html?book=${bookId}`, { waitUntil: "networkidle0", timeout: 60000 });
  await sleep(500);
  const cdp = await page.createCDPSession();

  // --- print-page ruler first (so it stays while drawer opens) ---
  await page.tap('[data-tool="pen"]');
  await sleep(150);
  await page.click("[data-ruler]");
  await sleep(200);
  const printRulerBefore = await page.evaluate(() => {
    const box = document.querySelector("#world .sheet:not(.sheet-widget) > .ink-ruler, #world-que .sheet:not(.sheet-widget) > .ink-ruler");
    if (!box || box.hidden) return null;
    const r = box.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, transform: box.style.transform };
  });
  if (!printRulerBefore) fail(`${bookId}: print ruler did not show before opening widget`);
  else console.log(`[${bookId}] print ruler on`, printRulerBefore);

  // Force dual pane, then open widget on QUE (left) so ANS print surface stays free.
  await page.evaluate(() => document.querySelector('[data-split="both"]')?.click());
  await sleep(200);
  await page.evaluate(async (q) => {
    const { openGraphicPanel } = await import("/engine/viewer/panel.js");
    openGraphicPanel(q, `${q}: interactive graphic`, "que");
  }, qid);
  await sleep(350);

  // Toggle widget ruler (with drawer open, Ruler targets widget sheet)
  await page.click("[data-ruler]");
  await sleep(200);
  let info = await page.evaluate(rulerInfo());
  console.log(`[${bookId} ${qid}] widget ruler after toggle`, info);
  if (!info.present || info.hidden) fail(`${bookId} ${qid}: widget ruler not shown`);
  if (!info.inWidget) fail(`${bookId} ${qid}: ruler not inside sheet-widget`);
  if (info.key !== `w:${qid}`) fail(`${bookId} ${qid}: expected w:${qid}, got ${info.key}`);

  await page.screenshot({ path: path.join(OUT, `${bookId}-${qid}-ruler-shown.png`) });

  // --- rotate via knob while it is still fully inside the drawer ---
  const angleBefore = info.angleText;
  const k0 = info.knob;
  const g0 = info.grip;
  await mouse(cdp, "mousePressed", k0.cx, k0.cy);
  const arc = [];
  for (let i = 1; i <= 16; i++) {
    const t = i / 16;
    const ang = -Math.PI * (15 / 180) * 1.4 * t; // ~ -21° so snap stays near-horizontal
    const radius = Math.hypot(k0.cx - g0.cx, k0.cy - g0.cy) || 180;
    arc.push([g0.cx + Math.cos(ang) * radius, g0.cy + Math.sin(ang) * radius]);
  }
  for (const [x, y] of arc) await mouse(cdp, "mouseMoved", x, y);
  const last = arc[arc.length - 1];
  await mouse(cdp, "mouseReleased", last[0], last[1]);
  await sleep(200);
  info = await page.evaluate(rulerInfo());
  console.log(`[${bookId} ${qid}] rotate`, { before: angleBefore, after: info.angleText, transform: info.transform });
  if (info.angleText === angleBefore) fail(`${bookId} ${qid}: ruler angle did not change (${angleBefore})`);
  await page.screenshot({ path: path.join(OUT, `${bookId}-${qid}-ruler-rotated.png`) });

  // --- drag / move (clamp keeps knob inside sheet / drawer-body) ---
  const before = info;
  const gx0 = before.grip.cx;
  const gy0 = before.grip.cy;
  const gx1 = gx0 + 70;
  const gy1 = gy0 + 45;
  await drag(cdp, gx0, gy0, gx1, gy1);
  await sleep(150);
  info = await page.evaluate(rulerInfo());
  const dx = info.grip.cx - before.grip.cx;
  const dy = info.grip.cy - before.grip.cy;
  console.log(`[${bookId} ${qid}] drag delta`, { dx, dy, transform: info.transform });
  if (Math.hypot(dx, dy) < 40) fail(`${bookId} ${qid}: ruler did not move enough (Δ=${Math.hypot(dx, dy).toFixed(1)}px)`);
  await page.screenshot({ path: path.join(OUT, `${bookId}-${qid}-ruler-dragged.png`) });

  // Reset to near-horizontal for snap draw: set state via evaluate if needed
  await page.evaluate(() => {
    const sheet = document.querySelector("#graphic.open .sheet-widget");
    const box = sheet?.querySelector(".ink-ruler");
    if (!box) return;
    // Prefer a horizontal ruler mid-figure for the snap test.
    const cx = sheet.offsetWidth * 0.45;
    const cy = sheet.offsetHeight * 0.42;
    box.style.transform = `translate(${cx - 210}px, ${cy - 17}px) rotate(0rad)`;
    const label = box.querySelector(".ink-ruler-label");
    if (label) label.textContent = "0°";
  });
  // Also sync internal ruler state by toggling through createRuler API — drag grip to known spot instead
  info = await page.evaluate(rulerInfo());
  // Use internal state: dispatch through ruler by reading module state is hard; drive via knob to 0 and move
  // Force angle 0 through a synthetic approach: click ruler toggle off/on and drag to position
  await page.click("[data-ruler]"); // off
  await sleep(100);
  await page.click("[data-ruler]"); // on fresh at default angle 0
  await sleep(150);
  info = await page.evaluate(rulerInfo());
  // Move to a clear spot over the SVG
  const svg = await page.evaluate(() => {
    const r = document.querySelector("#graphic-body svg")?.getBoundingClientRect();
    return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
  });
  if (!svg) fail(`${bookId} ${qid}: svg missing for snap test`);
  info = await page.evaluate(rulerInfo());
  const targetCx = svg.x + svg.w * 0.5;
  const targetCy = svg.y + svg.h * 0.5;
  await drag(cdp, info.grip.cx, info.grip.cy, targetCx, targetCy);
  await sleep(120);
  info = await page.evaluate(rulerInfo());
  console.log(`[${bookId} ${qid}] ruler parked`, info.angleText, info.transform);

  // --- draw along the top edge of the horizontal ruler (snap) ---
  const inkBefore = await countWidgetInk(page);
  // Ruler body mid-line; draw just above the top edge for snap
  const edgeY = info.box.y - 6;
  const xA = info.box.x + 40;
  const xB = info.box.x + info.box.w - 40;
  await drag(cdp, xA, edgeY, xB, edgeY + 8, "pen"); // slight jitter — snap should straighten
  await sleep(150);
  const inkAfter = await countWidgetInk(page);
  console.log(`[${bookId} ${qid}] snap ink`, { inkBefore, inkAfter });
  if (inkAfter < inkBefore + 20) fail(`${bookId} ${qid}: draw-along-ruler left too little ink (${inkBefore}→${inkAfter})`);

  // Sample stroke geometry from widget canvas near the ruler edge
  const geom = await page.evaluate((y0, x0, x1) => {
    const sheet = document.querySelector(".sheet-widget");
    const canvas = sheet?.querySelector("canvas[data-layer='ink']");
    if (!canvas || canvas.width < 2) return { samples: 0 };
    const rect = canvas.getBoundingClientRect();
    const ys = [];
    for (let i = 0; i <= 10; i++) {
      const x = x0 + (x1 - x0) * (i / 10);
      const px = Math.round(((x - rect.left) / rect.width) * canvas.width);
      const py = Math.round(((y0 - rect.top) / rect.height) * canvas.height);
      const data = canvas.getContext("2d").getImageData(Math.max(0, px - 2), Math.max(0, py - 18), 5, 37).data;
      let best = null;
      for (let row = 0; row < 37; row++) {
        for (let col = 0; col < 5; col++) {
          const a = data[(row * 5 + col) * 4 + 3];
          if (a > 128) {
            const cy = py - 18 + row;
            best = best == null ? cy : Math.abs(cy - py) < Math.abs(best - py) ? cy : best;
          }
        }
      }
      if (best != null) ys.push(best);
    }
    if (ys.length < 5) return { samples: ys.length };
    const mean = ys.reduce((a, b) => a + b, 0) / ys.length;
    const spread = Math.max(...ys) - Math.min(...ys);
    const rms = Math.sqrt(ys.reduce((s, y) => s + (y - mean) ** 2, 0) / ys.length);
    return { samples: ys.length, spread, rms, mean };
  }, edgeY, xA, xB);
  console.log(`[${bookId} ${qid}] snap geometry`, geom);
  if (geom.samples < 5) fail(`${bookId} ${qid}: could not sample snapped stroke (${geom.samples})`);
  else if (geom.spread > 14) fail(`${bookId} ${qid}: snapped stroke not straight enough (spread ${geom.spread}px)`);

  await page.screenshot({ path: path.join(OUT, `${bookId}-${qid}-ruler-draw.png`) });

  // --- freehand widget ink still works ---
  const freeBefore = await countWidgetInk(page);
  await drag(cdp, svg.x + svg.w * 0.2, svg.y + svg.h * 0.2, svg.x + svg.w * 0.35, svg.y + svg.h * 0.35, "pen");
  const freeAfter = await countWidgetInk(page);
  console.log(`[${bookId} ${qid}] freehand ink`, { freeBefore, freeAfter });
  if (freeAfter <= freeBefore) fail(`${bookId} ${qid}: freehand widget ink failed`);

  // --- slider still works ---
  const sliderOk = await page.evaluate(() => {
    const input = document.querySelector("#graphic-body .g-slider input[type=range]");
    if (!input) return { ok: true, skipped: true };
    const before = Number(input.value);
    const max = Number(input.max);
    const min = Number(input.min);
    const step = Number(input.step) || 1;
    const next = before >= max - 1e-9 ? min : before + step;
    input.value = String(next);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return { ok: Number(input.value) === next, before, next, value: input.value };
  });
  console.log(`[${bookId} ${qid}] slider`, sliderOk);
  if (!sliderOk.ok) fail(`${bookId} ${qid}: slider broken`);

  // --- print ruler still present / movable with drawer open (drawer is on que; use ans) ---
  const printAfter = await page.evaluate(() => {
    const drawer = document.getElementById("graphic");
    const boxes = [...document.querySelectorAll("#world .sheet:not(.sheet-widget) > .ink-ruler")].filter((b) => !b.hidden);
    if (!boxes.length) return null;
    const box = boxes[0];
    const grip = box.querySelector(".ink-ruler-grip");
    const r = grip.getBoundingClientRect();
    const dr = drawer?.getBoundingClientRect();
    return {
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      transform: box.style.transform,
      left: r.left,
      drawerPane: drawer?.dataset.pane || null,
      drawerRight: dr ? dr.right : null,
    };
  });
  console.log(`[${bookId} ${qid}] print ruler with drawer`, printAfter);
  if (!printAfter) {
    // Print ruler may have been toggled off when we toggled for widget — turn print back on by closing widget briefly is heavy;
    // instead: toggle widget ruler off, toggle print (no widget → print), reopen is wrong.
    // Re-show print ruler: temporarily close drawer aria, toggle, reopen — simpler fail note.
    fail(`${bookId} ${qid}: print ruler not visible with drawer open (may have been toggled off)`);
  } else if (printAfter.drawerRight == null || printAfter.left + 8 >= printAfter.drawerRight) {
    const pBefore = printAfter;
    await drag(cdp, pBefore.cx, pBefore.cy, pBefore.cx + 50, pBefore.cy + 30);
    const pMoved = await page.evaluate(() => {
      const box = [...document.querySelectorAll("#world .sheet:not(.sheet-widget) > .ink-ruler")].find((b) => !b.hidden);
      return box?.style.transform || "";
    });
    console.log(`[${bookId} ${qid}] print ruler drag`, { before: pBefore.transform, after: pMoved });
    if (pMoved === pBefore.transform) fail(`${bookId} ${qid}: print ruler did not move with drawer open`);
  } else {
    console.log(`[${bookId} ${qid}] print ruler grip under drawer (left=${printAfter.left}, drawerRight=${printAfter.drawerRight}); skip drag, presence OK`);
  }

  // Print ink with drawer open — stroke on the uncovered ans pane (drawer is on que).
  const printStroke = await page.evaluate(() => {
    const ans = document.getElementById("viewport");
    const drawer = document.getElementById("graphic");
    if (!ans) return null;
    const pr = ans.getBoundingClientRect();
    const dr = drawer?.getBoundingClientRect();
    return {
      x0: pr.left + pr.width * 0.3,
      y0: pr.top + pr.height * 0.4,
      x1: pr.left + pr.width * 0.55,
      y1: pr.top + pr.height * 0.48,
      drawerPane: drawer?.dataset.pane || null,
      ansLeft: pr.left,
      drawerRight: dr ? dr.right : null,
    };
  });
  console.log(`[${bookId} ${qid}] print ink stroke`, printStroke);
  const printInkBefore = await page.evaluate(() => {
    let n = 0;
    for (const c of document.querySelectorAll("#world .sheet:not(.sheet-widget) canvas[data-layer='ink']")) {
      if (c.width < 2) continue;
      const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) n += 1;
    }
    return n;
  });
  await drag(cdp, printStroke.x0, printStroke.y0, printStroke.x1, printStroke.y1, "pen");
  const printInkAfter = await page.evaluate(() => {
    let n = 0;
    for (const c of document.querySelectorAll("#world .sheet:not(.sheet-widget) canvas[data-layer='ink']")) {
      if (c.width < 2) continue;
      const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) n += 1;
    }
    return n;
  });
  console.log(`[${bookId} ${qid}] print ink with drawer`, { printInkBefore, printInkAfter });
  if (printInkAfter <= printInkBefore) fail(`${bookId} ${qid}: print ink failed with drawer open`);
  await page.screenshot({ path: path.join(OUT, `${bookId}-${qid}-ruler-print-with-drawer.png`) });

  // Close still works
  const closed = await page.evaluate(() => {
    document.getElementById("graphic-close").click();
    return !document.getElementById("graphic").classList.contains("open");
  });
  if (!closed) fail(`${bookId} ${qid}: Close failed`);

  // Fullpage button order still maximize-before-Close when reopened
  await page.evaluate(async (q) => {
    const { openGraphicPanel } = await import("/engine/viewer/panel.js");
    openGraphicPanel(q, `${q}`, "que");
  }, qid);
  await sleep(200);
  const order = await page.evaluate(() => {
    const head = document.querySelector("#graphic > header");
    const fp = head?.querySelector("button[data-act='fullpage-drawer']");
    const close = document.getElementById("graphic-close");
    if (!fp || !close) return "missing";
    if (fp.nextElementSibling !== close) return "not before Close in DOM";
    if (fp.getBoundingClientRect().right > close.getBoundingClientRect().left + 1) return "visually after Close";
    return "";
  });
  if (order) fail(`${bookId} ${qid}: fullscreen order: ${order}`);

  if (errors.length) fail(`${bookId} ${qid}: page errors: ${errors.join("; ")}`);
  await page.close();
}

await probe("p5m07a", "q10");
await probe("p5m07b", "q11");

await browser.close();
server.close();
if (fails.length) {
  console.error(`\nPROBE FAILED (${fails.length})`);
  process.exit(1);
}
console.log("\nPROBE PASS: widget ruler + ink + controls + print");
process.exit(0);
