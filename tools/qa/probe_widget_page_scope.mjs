/**
 * EBO-8: widget drawer opened from a left/right page button stays inside that
 * page's study-pane rectangle (≤0.3 px). Fullpage maximize may still fill the pane.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.resolve(process.env.PROBE_OUT || "/workspace/p5m07-widget-page-scope-2026-12-05");
const CHROME = process.env.CHROME || "/usr/bin/google-chrome";
const TOL = 0.3;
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

console.log("ROOT", ROOT);
console.log("OUT", OUT);

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
  defaultViewport: { width: 1280, height: 860, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
});

const fails = [];
const fail = (m) => { fails.push(m); console.error("FAIL:", m); };
const pass = (m) => console.log("PASS:", m);

function contained(inner, outer, tol = TOL) {
  return {
    ok:
      inner.left >= outer.left - tol &&
      inner.top >= outer.top - tol &&
      inner.right <= outer.right + tol &&
      inner.bottom <= outer.bottom + tol,
    dxL: inner.left - outer.left,
    dyT: inner.top - outer.top,
    dxR: outer.right - inner.right,
    dyB: outer.bottom - inner.bottom,
  };
}

async function prep(page, bookId) {
  await page.goto(`${base}reader.html?book=${bookId}`, { waitUntil: "networkidle0", timeout: 60000 });
  await sleep(400);
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      if (k.endsWith("-ui") || k.includes("ebook") || k.includes("split")) localStorage.removeItem(k);
    }
  });
  await page.reload({ waitUntil: "networkidle0" });
  await sleep(500);
  // Force dual-pane "both"
  await page.evaluate(() => {
    document.querySelector('[data-split="both"]')?.click();
  });
  await sleep(300);
  // Jump toward page with Q10 (Circles A layout page 3).
  await page.evaluate(() => {
    const jump = document.getElementById("jump");
    if (jump) {
      jump.value = "3";
      jump.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  await sleep(500);
}

async function measureOpen(page, pane, qid) {
  return page.evaluate(async ({ pane, qid }) => {
    const hostSel = pane === "que" ? "#viewport-que" : "#viewport";
    const host = document.querySelector(hostSel);
    if (!host) return { error: "no host" };
    // Prefer a real button in that pane
    let btn = host.querySelector(`[data-act="graphic"][data-q="${qid}"]`);
    if (!btn) btn = host.querySelector(`[data-act="graphic"]`);
    const usedQ = btn?.dataset?.q || qid;

    // Close any open drawer / pane-fp first
    document.getElementById("graphic-close")?.click();
    document.querySelectorAll(".pane-fp-exit").forEach((b) => b.click());
    await new Promise((r) => setTimeout(r, 80));

    if (btn) {
      btn.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    } else {
      // Fallback: open via API with explicit pane (still exercises placement)
      const { openGraphicPanel } = await import("/engine/viewer/panel.js");
      openGraphicPanel(usedQ, `${usedQ}: interactive graphic`, pane);
    }
    await new Promise((r) => setTimeout(r, 450));

    const drawer = document.getElementById("graphic");
    const paneEl = document.getElementById(pane === "que" ? "viewport-que" : "viewport");
    const dr = drawer.getBoundingClientRect();
    const pr = paneEl.getBoundingClientRect();
    const header = drawer.querySelector("header");
    const close = document.getElementById("graphic-close");
    const fp = drawer.querySelector("[data-act='fullpage-drawer']");
    const slider = drawer.querySelector(".g-slider, input[type=range]");
    const title = document.getElementById("graphic-title");
    const br = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height };
    };
    return {
      usedQ,
      clickedBtn: Boolean(btn),
      open: drawer.classList.contains("open"),
      drawerPane: drawer.dataset.pane || null,
      inPaneClass: drawer.classList.contains("drawer-in-pane"),
      parentIsHost: drawer.parentElement === paneEl,
      drawer: { left: dr.left, top: dr.top, right: dr.right, bottom: dr.bottom, w: dr.width, h: dr.height },
      pane: { left: pr.left, top: pr.top, right: pr.right, bottom: pr.bottom, w: pr.width, h: pr.height },
      controls: {
        header: br(header),
        title: br(title),
        fullpage: br(fp),
        close: br(close),
        slider: br(slider),
      },
      bodyHasSheet: Boolean(document.querySelector("#graphic-body .sheet-widget")),
    };
  }, { pane, qid });
}

const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

await prep(page, "p5m07a");

const bothMode = await page.evaluate(() => document.getElementById("workspace")?.dataset.mode);
console.log("split mode", bothMode);
if (bothMode !== "both") fail(`expected workspace both, got ${bothMode}`);

const paneRects = await page.evaluate(() => {
  const br = (id) => {
    const r = document.getElementById(id).getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height };
  };
  return { que: br("viewport-que"), ans: br("viewport") };
});
console.log("paneRects", JSON.stringify(paneRects));
if (paneRects.que.w < 100 || paneRects.ans.w < 100) fail("panes too narrow for dual-page probe");
if (paneRects.que.right > paneRects.ans.left + 20) {
  // allow splitter overlap band
  console.log("note: panes may share a splitter band");
}

// --- Left (QUE) origin ---
const left = await measureOpen(page, "que", "q10");
console.log("LEFT open", JSON.stringify(left, null, 2));
if (left.error) fail(`left: ${left.error}`);
if (!left.open) fail("left: drawer not open");
if (left.drawerPane !== "que") fail(`left: dataset.pane want que got ${left.drawerPane}`);
if (!left.inPaneClass) fail("left: missing drawer-in-pane");
if (!left.parentIsHost) fail("left: drawer not parented under #viewport-que");
const leftC = contained(left.drawer, left.pane);
console.log("LEFT containment", leftC);
if (!leftC.ok) fail(`left: drawer not inside que pane (dxL=${leftC.dxL} dyT=${leftC.dyT} dxR=${leftC.dxR} dyB=${leftC.dyB})`);
else pass(`left drawer inside que pane (margins L=${leftC.dxL.toFixed(3)} T=${leftC.dyT.toFixed(3)} R=${leftC.dxR.toFixed(3)} B=${leftC.dyB.toFixed(3)})`);
for (const [name, box] of Object.entries(left.controls)) {
  if (!box) {
    if (name === "slider") continue; // some widgets may lack a range
    fail(`left: missing control ${name}`);
    continue;
  }
  const c = contained(box, left.pane);
  if (!c.ok) fail(`left: control ${name} outside pane`);
}
await page.screenshot({ path: path.join(OUT, "left-origin-open.png"), fullPage: false });

// --- Right (ANS) origin ---
const right = await measureOpen(page, "ans", "q10");
console.log("RIGHT open", JSON.stringify(right, null, 2));
if (!right.open) fail("right: drawer not open");
if (right.drawerPane !== "ans") fail(`right: dataset.pane want ans got ${right.drawerPane}`);
if (!right.inPaneClass) fail("right: missing drawer-in-pane");
if (!right.parentIsHost) fail("right: drawer not parented under #viewport");
const rightC = contained(right.drawer, right.pane);
console.log("RIGHT containment", rightC);
if (!rightC.ok) fail(`right: drawer not inside ans pane (dxL=${rightC.dxL} dyT=${rightC.dyT} dxR=${rightC.dxR} dyB=${rightC.dyB})`);
else pass(`right drawer inside ans pane (margins L=${rightC.dxL.toFixed(3)} T=${rightC.dyT.toFixed(3)} R=${rightC.dxR.toFixed(3)} B=${rightC.dyB.toFixed(3)})`);
// Must not cover the left pane: drawer.right should be <= left.pane.right + tol is wrong;
// drawer should not extend into que pane: drawer.left >= ans.pane.left - tol (already) and
// drawer should not overlap que: drawer.left >= que.right - tol (approx, splitter)
const overlapQue = right.drawer.left < paneRects.que.right - TOL && right.drawer.right > paneRects.que.left + TOL;
if (overlapQue) {
  // Allow only if the drawer is entirely in ans — check intersection with que
  const interW = Math.min(right.drawer.right, paneRects.que.right) - Math.max(right.drawer.left, paneRects.que.left);
  const interH = Math.min(right.drawer.bottom, paneRects.que.bottom) - Math.max(right.drawer.top, paneRects.que.top);
  if (interW > TOL && interH > TOL) {
    fail(`right: drawer overlaps que pane by ${interW.toFixed(2)}×${interH.toFixed(2)} px`);
  }
} else {
  pass("right drawer does not overlap que pane");
}
for (const [name, box] of Object.entries(right.controls)) {
  if (!box) {
    if (name === "slider") continue;
    fail(`right: missing control ${name}`);
    continue;
  }
  const c = contained(box, right.pane);
  if (!c.ok) fail(`right: control ${name} outside pane`);
}
await page.screenshot({ path: path.join(OUT, "right-origin-open.png"), fullPage: false });

// --- Resize / splitter: containment must hold after layout change ---
await page.evaluate(() => {
  const ws = document.getElementById("workspace");
  ws.style.setProperty("--que-share", "35fr");
  ws.style.setProperty("--ans-share", "65fr");
});
await sleep(200);
const afterResize = await page.evaluate(() => {
  const drawer = document.getElementById("graphic");
  const pane = document.getElementById("viewport");
  const dr = drawer.getBoundingClientRect();
  const pr = pane.getBoundingClientRect();
  return {
    open: drawer.classList.contains("open"),
    drawer: { left: dr.left, top: dr.top, right: dr.right, bottom: dr.bottom },
    pane: { left: pr.left, top: pr.top, right: pr.right, bottom: pr.bottom },
  };
});
const resizeC = contained(afterResize.drawer, afterResize.pane);
console.log("AFTER RESIZE", afterResize, resizeC);
if (!resizeC.ok) fail(`after resize: drawer not inside ans pane`);
else pass(`after resize still inside ans (R margin ${resizeC.dxR.toFixed(3)})`);
await page.screenshot({ path: path.join(OUT, "right-origin-after-resize.png"), fullPage: false });

// --- Maximize still works (fills originating pane; may equal pane box) ---
await page.evaluate(() => {
  document.querySelector("#graphic [data-act='fullpage-drawer']")?.click();
});
await sleep(250);
const fp = await page.evaluate(() => {
  const el = document.getElementById("pane-fp-ans");
  const pane = document.getElementById("viewport");
  if (!el || el.hidden) return { open: false };
  const er = el.getBoundingClientRect();
  const pr = pane.getBoundingClientRect();
  return {
    open: true,
    drawerClosed: !document.getElementById("graphic")?.classList.contains("open"),
    fp: { left: er.left, top: er.top, right: er.right, bottom: er.bottom },
    pane: { left: pr.left, top: pr.top, right: pr.right, bottom: pr.bottom },
  };
});
console.log("FULLPAGE", fp);
if (!fp.open) fail("fullpage did not open from drawer promote");
else {
  const fc = contained(fp.fp, fp.pane);
  if (!fc.ok) fail("fullpage layer outside ans pane");
  else pass(`fullpage inside ans pane (margins L=${fc.dxL.toFixed(3)} R=${fc.dxR.toFixed(3)})`);
  if (!fp.drawerClosed) fail("drawer still open after promote");
}
await page.screenshot({ path: path.join(OUT, "right-origin-fullpage.png"), fullPage: false });

if (errors.length) {
  console.log("pageerrors", errors.slice(0, 5));
  fail(`pageerrors: ${errors.length}`);
}

await browser.close();
server.close();

const summary = {
  root: ROOT,
  tol: TOL,
  left: leftC,
  right: rightC,
  resize: resizeC,
  fails,
};
fs.writeFileSync(path.join(OUT, "probe-summary.json"), JSON.stringify(summary, null, 2));
console.log("\nSUMMARY fails=", fails.length);
if (fails.length) {
  console.error(fails.join("\n"));
  process.exit(1);
}
console.log("ALL PASS");
process.exit(0);
