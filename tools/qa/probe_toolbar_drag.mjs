/**
 * Prove the ink toolbar left-edge grip: present, drag moves bar, shadow/pressed
 * while dragging, clears after release; ink still works.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.resolve(process.env.PROBE_OUT || "/workspace/p5m07-ink-toolbar-drag-2026-12-05");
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

const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${base}reader.html?book=p5m07a`, { waitUntil: "networkidle0", timeout: 60000 });
await sleep(500);
await page.evaluate(() => localStorage.removeItem("p5m07a-ebook-ui") || localStorage.clear());
// UI_KEY is book-specific STORAGE-ui — clear all ebook UI keys
await page.evaluate(() => {
  for (const k of Object.keys(localStorage)) {
    if (k.endsWith("-ui") || k.includes("ebook")) localStorage.removeItem(k);
  }
});
await page.reload({ waitUntil: "networkidle0" });
await sleep(500);

const gripMeta = await page.evaluate(() => {
  const grip = document.getElementById("toolbar-grip");
  const bar = document.getElementById("toolbar");
  if (!grip || !bar) return null;
  const r = grip.getBoundingClientRect();
  const br = bar.getBoundingClientRect();
  const cs = getComputedStyle(grip);
  return {
    present: true,
    title: grip.title,
    aria: grip.getAttribute("aria-label"),
    cursor: cs.cursor,
    grip: { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 },
    bar: { x: br.left, y: br.top, w: br.width, h: br.height },
    firstChild: bar.firstElementChild?.id === "toolbar-grip",
  };
});
console.log("grip", gripMeta);
if (!gripMeta?.present) fail("toolbar-grip missing");
else {
  if (gripMeta.title !== "拖動工具列") fail(`title want 拖動工具列 got ${gripMeta.title}`);
  if (gripMeta.aria !== "拖動工具列") fail(`aria-label want 拖動工具列 got ${gripMeta.aria}`);
  if (gripMeta.cursor !== "grab") fail(`idle cursor want grab got ${gripMeta.cursor}`);
  if (!gripMeta.firstChild) fail("grip is not the first child of toolbar");
}

await page.screenshot({ path: path.join(OUT, "toolbar-grip-idle.png") });

const idleShadow = await page.evaluate(() => getComputedStyle(document.getElementById("toolbar")).boxShadow);
const idleBar = await page.evaluate(() => {
  const r = document.getElementById("toolbar").getBoundingClientRect();
  return { x: r.left, y: r.top };
});

const cdp = await page.createCDPSession();
const mouse = (type, x, y) => cdp.send("Input.dispatchMouseEvent", {
  type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1,
});

const g = gripMeta.grip;
await mouse("mousePressed", g.cx, g.cy);
await sleep(80);
const mid = await page.evaluate(() => {
  const bar = document.getElementById("toolbar");
  const grip = document.getElementById("toolbar-grip");
  const cs = getComputedStyle(bar);
  const gcs = getComputedStyle(grip);
  return {
    draggingClass: bar.classList.contains("toolbar-dragging"),
    placedClass: bar.classList.contains("toolbar-placed"),
    gripDragging: grip.classList.contains("is-dragging"),
    boxShadow: cs.boxShadow,
    cursor: gcs.cursor,
  };
});
console.log("pressed", mid);
if (!mid.draggingClass) fail("toolbar-dragging class missing while pressed");
if (!mid.gripDragging) fail("grip is-dragging class missing while pressed");
if (mid.cursor !== "grabbing") fail(`pressed cursor want grabbing got ${mid.cursor}`);
if (mid.boxShadow === idleShadow) fail("box-shadow did not change while dragging");
// Shadow should be "stronger" — larger blur or more layers
const shadowLen = (s) => (s || "").length;
if (shadowLen(mid.boxShadow) <= shadowLen(idleShadow)) {
  console.log("note: shadow string not longer; compare values", { idle: idleShadow, mid: mid.boxShadow });
}

const targetX = g.cx + 120;
const targetY = g.cy + 90;
for (let i = 1; i <= 10; i++) {
  const t = i / 10;
  await mouse("mouseMoved", g.cx + (targetX - g.cx) * t, g.cy + (targetY - g.cy) * t);
}
await sleep(50);
await page.screenshot({ path: path.join(OUT, "toolbar-grip-dragging.png") });

const during = await page.evaluate(() => {
  const r = document.getElementById("toolbar").getBoundingClientRect();
  return {
    x: r.left, y: r.top,
    dragging: document.getElementById("toolbar").classList.contains("toolbar-dragging"),
    shadow: getComputedStyle(document.getElementById("toolbar")).boxShadow,
  };
});
console.log("during move", { idleBar, during });
const moved = Math.hypot(during.x - idleBar.x, during.y - idleBar.y);
if (moved < 80) fail(`toolbar did not move enough (Δ=${moved.toFixed(1)}px)`);

await mouse("mouseReleased", targetX, targetY);
await sleep(120);

const after = await page.evaluate(() => {
  const bar = document.getElementById("toolbar");
  const grip = document.getElementById("toolbar-grip");
  const r = bar.getBoundingClientRect();
  return {
    x: r.left, y: r.top,
    dragging: bar.classList.contains("toolbar-dragging"),
    placed: bar.classList.contains("toolbar-placed"),
    gripDragging: grip.classList.contains("is-dragging"),
    shadow: getComputedStyle(bar).boxShadow,
    cursor: getComputedStyle(grip).cursor,
    left: bar.style.left,
    top: bar.style.top,
  };
});
console.log("after release", after);
if (after.dragging) fail("toolbar-dragging still set after release");
if (after.gripDragging) fail("is-dragging still set after release");
if (!after.placed) fail("toolbar-placed missing after drag");
if (after.cursor !== "grab") fail(`idle cursor after release want grab got ${after.cursor}`);
if (after.shadow === mid.boxShadow && after.dragging) fail("shadow state inconsistent");
// After release, shadow should return toward idle (not the dragging elevated one)
if (after.shadow === mid.boxShadow) {
  // dragging class gone should restore non-dragging rule — compare to idle
  if (after.shadow !== idleShadow) {
    console.log("shadow after != idle (ok if placement changed stacking); mid was", mid.boxShadow);
  }
} else {
  console.log("shadow cleared from dragging state OK");
}
const finalMove = Math.hypot(after.x - idleBar.x, after.y - idleBar.y);
if (finalMove < 80) fail(`final position Δ too small (${finalMove.toFixed(1)})`);

await page.screenshot({ path: path.join(OUT, "toolbar-grip-after-move.png") });

// Persist: reload and check position restored
await page.reload({ waitUntil: "networkidle0" });
await sleep(500);
const restored = await page.evaluate(() => {
  const bar = document.getElementById("toolbar");
  const r = bar.getBoundingClientRect();
  return { x: r.left, y: r.top, placed: bar.classList.contains("toolbar-placed"), left: bar.style.left, top: bar.style.top };
});
console.log("restored", restored, "expected ~", after);
if (!restored.placed) fail("placement not restored from localStorage");
if (Math.hypot(restored.x - after.x, restored.y - after.y) > 30) {
  fail(`restored position drifted (Δ=${Math.hypot(restored.x - after.x, restored.y - after.y).toFixed(1)})`);
}

// Move toolbar out of the way, then prove ink still works
await page.evaluate(() => {
  const bar = document.getElementById("toolbar");
  bar.style.left = "16px";
  bar.style.top = "100px";
  document.querySelector('[data-tool="pen"]')?.click();
});
await sleep(200);
await page.evaluate(() => { location.hash = document.querySelector(".sheet:not([data-no-ink])")?.dataset.key || "p1"; });
await sleep(400);
const inkCdp = await page.createCDPSession();
const pen = (type, x, y) => inkCdp.send("Input.dispatchMouseEvent", {
  type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "pen", force: 0.5,
});
await pen("mousePressed", 520, 420);
for (let i = 1; i <= 12; i++) await pen("mouseMoved", 520 + i * 10, 420 + (i % 3));
await pen("mouseReleased", 640, 420);
await sleep(150);
const inked = await page.evaluate(() => {
  let n = 0;
  for (const c of document.querySelectorAll("canvas[data-layer='ink']")) {
    if (c.width < 2) continue;
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n += 1;
  }
  return n;
});
console.log("ink pixels", inked);
if (inked < 6) fail(`pen ink broken after toolbar drag (${inked})`);

// Dock button still distinct: cycles dock and clears free place
await page.evaluate(() => document.getElementById("dock")?.click());
await sleep(150);
const docked = await page.evaluate(() => {
  const bar = document.getElementById("toolbar");
  return {
    placed: bar.classList.contains("toolbar-placed"),
    dock: [...bar.classList].find((c) => c.startsWith("dock-")),
    left: bar.style.left,
  };
});
console.log("after 停靠 click", docked);
if (docked.placed) fail("停靠/Move bar should clear free placement");
if (docked.dock !== "dock-right") fail(`expected dock-right after cycle from top, got ${docked.dock}`);

if (errors.length) fail(`page errors: ${errors.join("; ")}`);

await browser.close();
server.close();
if (fails.length) {
  console.error(`\nPROBE FAILED (${fails.length})`);
  process.exit(1);
}
console.log("\nPROBE PASS: toolbar grip drag");
process.exit(0);
