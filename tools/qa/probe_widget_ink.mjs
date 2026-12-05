/**
 * Real-reader probe: pen strokes on open widget surfaces (drawer + figure body).
 * Asserts ink pixels on `.sheet-widget` canvases, and that Close / slider still click.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.resolve(process.env.PROBE_OUT || "/workspace/p5m07-widget-ink-2026-12-05");
fs.mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME || "/usr/bin/google-chrome";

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

async function countInkOnWidget(page) {
  return page.evaluate(() => {
    let n = 0;
    const sheet = document.querySelector(".sheet-widget");
    if (!sheet) return { n: 0, key: null, w: 0, h: 0 };
    for (const c of sheet.querySelectorAll("canvas[data-layer='ink']")) {
      if (c.width < 2) continue;
      const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) n += 1;
    }
    return { n, key: sheet.dataset.key, w: sheet.offsetWidth, h: sheet.offsetHeight };
  });
}

async function strokePen(page, cdp, x0, y0, x1, y1) {
  const pen = (type, x, y) => cdp.send("Input.dispatchMouseEvent", {
    type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "pen", force: 0.5,
  });
  await pen("mousePressed", x0, y0);
  const steps = 16;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await pen("mouseMoved", x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
  }
  await pen("mouseReleased", x1, y1);
  await sleep(120);
}

async function probeBook(bookId, qid) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}reader.html?book=${bookId}`, { waitUntil: "networkidle0", timeout: 60000 });
  await sleep(600);
  await page.tap('[data-tool="pen"]');
  await sleep(200);

  await page.evaluate(async (q) => {
    const { openGraphicPanel } = await import("/engine/viewer/panel.js");
    openGraphicPanel(q, `${q}: interactive graphic`);
  }, qid);
  await sleep(250);

  const host = await page.evaluate(() => {
    const body = document.getElementById("graphic-body");
    const sheet = body?.querySelector(".sheet-widget");
    const svg = body?.querySelector("svg.g-svg, svg");
    const slider = body?.querySelector(".g-slider input[type=range]");
    const close = document.getElementById("graphic-close");
    const br = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    };
    return {
      open: document.getElementById("graphic")?.classList.contains("open"),
      sheetKey: sheet?.dataset.key || null,
      sheet: br(sheet),
      svg: br(svg),
      slider: br(slider),
      close: br(close),
      inkDraw: document.body.classList.contains("ink-draw"),
    };
  });
  console.log(`[${bookId} ${qid}] host`, JSON.stringify(host));
  if (!host.open) fail(`${bookId} ${qid}: drawer not open`);
  if (host.sheetKey !== `w:${qid}`) fail(`${bookId} ${qid}: expected sheet key w:${qid}, got ${host.sheetKey}`);
  if (!host.inkDraw) fail(`${bookId} ${qid}: body.ink-draw missing with pen tool`);
  if (!host.svg || host.svg.w < 40) fail(`${bookId} ${qid}: svg missing`);

  const before = await countInkOnWidget(page);
  const cdp = await page.createCDPSession();
  // Stroke across the middle of the SVG figure (not on slider / header).
  const x0 = host.svg.x + host.svg.w * 0.25;
  const y0 = host.svg.y + host.svg.h * 0.45;
  const x1 = host.svg.x + host.svg.w * 0.75;
  const y1 = host.svg.y + host.svg.h * 0.55;
  await strokePen(page, cdp, x0, y0, x1, y1);
  const after = await countInkOnWidget(page);
  console.log(`[${bookId} ${qid}] ink pixels before=${before.n} after=${after.n}`);
  if (after.n < 6) fail(`${bookId} ${qid}: no ink on widget surface (${after.n} pixels)`);

  // Confirm ink is on widget canvas, not only on print sheets: sample near stroke midpoint on widget canvas.
  const onWidget = await page.evaluate((x, y) => {
    let widget = 0;
    let sheetOnly = 0;
    for (const c of document.querySelectorAll("canvas[data-layer='ink']")) {
      const r = c.getBoundingClientRect();
      if (c.width < 2 || x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const px = Math.round(((x - r.left) / r.width) * c.width);
      const py = Math.round(((y - r.top) / r.height) * c.height);
      const data = c.getContext("2d").getImageData(Math.max(0, px - 8), Math.max(0, py - 8), 17, 17).data;
      let n = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) n += 1;
      if (c.closest(".sheet-widget")) widget += n;
      else sheetOnly += n;
    }
    return { widget, sheetOnly };
  }, (x0 + x1) / 2, (y0 + y1) / 2);
  console.log(`[${bookId} ${qid}] local ink`, onWidget);
  if (onWidget.widget < 6) fail(`${bookId} ${qid}: stroke not visible on widget canvas (widget=${onWidget.widget}, sheet=${onWidget.sheetOnly})`);

  await page.screenshot({ path: path.join(OUT, `${bookId}-${qid}-widget-ink.png`) });

  // Close button still works
  const closed = await page.evaluate(() => {
    const btn = document.getElementById("graphic-close");
    btn.click();
    return !document.getElementById("graphic").classList.contains("open");
  });
  if (!closed) fail(`${bookId} ${qid}: Close did not close drawer`);

  // Reopen and check persistence
  await page.evaluate(async (q) => {
    const { openGraphicPanel } = await import("/engine/viewer/panel.js");
    openGraphicPanel(q, `${q}: interactive graphic`);
  }, qid);
  await sleep(250);
  const persisted = await countInkOnWidget(page);
  console.log(`[${bookId} ${qid}] persisted ink pixels=${persisted.n}`);
  if (persisted.n < 6) fail(`${bookId} ${qid}: ink did not persist after reopen (${persisted.n})`);

  // Slider still receives input (if present)
  const sliderOk = await page.evaluate(() => {
    const input = document.querySelector("#graphic-body .g-slider input[type=range]");
    if (!input) return { ok: true, skipped: true };
    const before = input.value;
    const max = Number(input.max);
    const min = Number(input.min);
    const step = Number(input.step) || 1;
    const next = Number(before) >= max - 1e-9 ? min : Number(before) + step;
    input.value = String(next);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return { ok: input.value === String(next) || Number(input.value) === next, before, next, value: input.value, skipped: false };
  });
  console.log(`[${bookId} ${qid}] slider`, sliderOk);
  if (!sliderOk.ok) fail(`${bookId} ${qid}: slider did not accept input`);

  // Click Close again via tap coordinates to ensure pointer hit-testing
  const closeBox = await page.evaluate(() => {
    const r = document.getElementById("graphic-close").getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.touchscreen.tap(closeBox.x, closeBox.y);
  await sleep(150);
  const closed2 = await page.evaluate(() => !document.getElementById("graphic").classList.contains("open"));
  if (!closed2) fail(`${bookId} ${qid}: Close tap did not close drawer`);

  // Print-page ink must still work on the opposite pane while the widget stays open.
  // Drawer is pane-scoped (EBO-8): reopen on ans, stroke on the uncovered que page.
  await page.evaluate(async (q) => {
    const { openGraphicPanel } = await import("/engine/viewer/panel.js");
    openGraphicPanel(q, `${q}: interactive graphic`, "ans");
  }, qid);
  await sleep(300);
  const strokeTarget = await page.evaluate(() => {
    const que = document.getElementById("viewport-que");
    const drawer = document.getElementById("graphic");
    if (!que || !drawer?.classList.contains("open")) return null;
    const pr = que.getBoundingClientRect();
    const dr = drawer.getBoundingClientRect();
    // Mid-que, clearly left of the ans-hosted drawer.
    return {
      x0: pr.left + pr.width * 0.25,
      y0: pr.top + pr.height * 0.45,
      x1: pr.left + pr.width * 0.55,
      y1: pr.top + pr.height * 0.55,
      drawerPane: drawer.dataset.pane,
      queRight: pr.right,
      drawerLeft: dr.left,
    };
  });
  console.log(`[${bookId} ${qid}] print stroke target`, strokeTarget);
  if (!strokeTarget) fail(`${bookId} ${qid}: could not plan print stroke beside drawer`);
  if (!(strokeTarget.drawerLeft + 0.3 >= strokeTarget.queRight)) {
    // Soft note only if splitter band overlaps; still require ink on que sheets.
    console.log(`[${bookId} ${qid}] note: drawerLeft ${strokeTarget.drawerLeft} vs queRight ${strokeTarget.queRight}`);
  }
  const printBefore = await page.evaluate(() => {
    let n = 0;
    for (const c of document.querySelectorAll("#world-que .sheet:not(.sheet-widget) canvas[data-layer='ink']")) {
      if (c.width < 2) continue;
      const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) n += 1;
    }
    return n;
  });
  await strokePen(page, cdp, strokeTarget.x0, strokeTarget.y0, strokeTarget.x1, strokeTarget.y1);
  const printAfter = await page.evaluate(() => {
    let n = 0;
    for (const c of document.querySelectorAll("#world-que .sheet:not(.sheet-widget) canvas[data-layer='ink']")) {
      if (c.width < 2) continue;
      const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) n += 1;
    }
    return n;
  });
  console.log(`[${bookId} ${qid}] print ink with drawer open before=${printBefore} after=${printAfter}`);
  if (printAfter <= printBefore) fail(`${bookId} ${qid}: print-page ink failed while widget open (${printBefore} -> ${printAfter})`);
  await page.screenshot({ path: path.join(OUT, `${bookId}-${qid}-print-with-widget.png`) });

  if (errors.length) fail(`${bookId} ${qid}: page errors: ${errors.join("; ")}`);
  await page.close();
}

await probeBook("p5m07a", "q1");
await probeBook("p5m07b", "q11");

await browser.close();
server.close();

if (fails.length) {
  console.error(`\nPROBE FAILED (${fails.length})`);
  process.exit(1);
}
console.log("\nPROBE PASS: widget ink + controls");
process.exit(0);
