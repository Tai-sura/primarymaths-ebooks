/**
 * Emulated-iPad checks for one book, plus screenshots for a visual pass.
 *
 *   cd tools/qa && npm install        (once)
 *   node check_book.mjs <book-id> [--shots]
 *
 * Serves the site itself, opens reader.html?book=<id> as an iPad (1180×820,
 * touch, Retina) in Chrome, and reports:
 *   - questions in book.json with no solution, no layout entry or no anchor
 *   - review-link phrases that do not match the page text, or that have no
 *     marked answer part
 *   - side reasons containing TeX ($…$ or \command), which they show raw
 *   - answers that scroll inside their region (and how much room would show
 *     them whole), and wide lines set below 75 % to fit a column
 *   - graphics that throw or draw nothing
 *   - Pencil writing (and a Pencil tap leaving a dot), finger tap-to-reveal and page errors
 *   - end pages (book.json "endPages"): the picture loads; a deck passes checkDeck()
 *     and every card answers a finger tap, up to the score
 * With --shots, every sheet (all answers shown), every graphic and every deck card
 * (before and after answering) is saved to books/<id>/reference/qa/ (not published).
 * Exit code 1 when something must be fixed; warnings do not fail.
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const id = process.argv[2];
const shots = process.argv.includes("--shots");
if (!id) {
  console.log("Usage: node check_book.mjs <book-id> [--shots]");
  process.exit(2);
}
const CHROME = process.env.CHROME || [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((p) => fs.existsSync(p));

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

const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const bookDir = path.join(ROOT, "books", id);
for (const f of ["book.json", "layout.json"]) {
  if (!fs.existsSync(path.join(bookDir, f))) {
    console.error(`No books/${id}/${f}.`);
    console.error(`Run tools\\new_book.py and tools\\extract_pages.py first, or check the book id.`);
    console.error(`Books present: ${fs.existsSync(path.join(ROOT, "books")) ? fs.readdirSync(path.join(ROOT, "books")).filter((d) => !d.startsWith("_") && fs.existsSync(path.join(ROOT, "books", d, "book.json"))).join(", ") || "(none yet)" : "(no books folder)"}`);
    process.exit(1);
  }
}
const book = JSON.parse(fs.readFileSync(path.join(bookDir, "book.json"), "utf8"));
const layout = JSON.parse(fs.readFileSync(path.join(bookDir, "layout.json"), "utf8"));
const outDir = path.join(ROOT, "books", id, "reference", "qa");
if (shots) fs.mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new" });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => fail(`page error: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") fail(`console error: ${m.text()}`);
  });
  page.on("requestfailed", (r) => fail(`failed to load ${r.url()}`));
  page.on("response", (r) => {
    if (r.status() >= 400) fail(`HTTP ${r.status()} ${r.url()}`);
  });
  await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(`${base}reader.html?book=${id}`, { waitUntil: "networkidle0" });
  await page.evaluate((key) => {
    indexedDB.deleteDatabase(`${key}-ebook`);
    localStorage.removeItem(`${key}-ui`);
    for (const k of Object.keys(localStorage)) if (k.startsWith(`${key}-deck-`)) localStorage.removeItem(k);
  }, book.storage || id);
  await page.reload({ waitUntil: "networkidle0" });
  await sleep(1200);

  /* ---------- data consistency ---------- */
  const solved = await page.evaluate(async () => {
    const m = await import("/engine/book.js");
    return Object.fromEntries(Object.entries(m.SOLUTION_BY_ID).map(([k, s]) => [k, { printed: !!s.printed, graphic: m.hasGraphic(k) }]));
  });
  const laidOut = new Set(layout.pages.flatMap((p) => p.questions.map((q) => q.id)));
  for (const q of book.extract.questions) {
    if (!laidOut.has(q.id)) fail(`${q.id}: no anchor found on page ${q.page} (re-run extract_pages.py, check book.json anchors)`);
    if (!solved[q.id]) fail(`${q.id}: listed in book.json but has no entry in solutions.js`);
  }
  for (const sid of Object.keys(solved)) {
    if (!laidOut.has(sid)) fail(`${sid}: in solutions.js but not in layout.json`);
  }

  /* ---------- answer regions the reader cannot cut at ----------
     An inverted region (bottom above top) makes growSheet cut the page above the
     answer, so the card lands on the next question's printed text. It comes from
     a dense page whose band the extractor could not place; see layout_triage.py. */
  const seenIds = new Map();
  // A stamp or a card never cuts the page, so its old `space` value is ignored and
  // two of them may share a band without overlapping anything.
  const noCut = new Set(book.answerCards || []);
  for (const qid of book.answerStamps || []) noCut.add(qid);
  if (book.answers === "cards") for (const qid of laidOut) noCut.add(qid);
  for (const [pi, pg] of layout.pages.entries()) {
    const sheetH = pg.height || 841.92;
    const sheetW = pg.width || 595.32;
    const regions = [];
    for (const q of pg.questions) {
      seenIds.set(q.id, (seenIds.get(q.id) || 0) + 1);
      const [x0, y0, x1, y1] = q.region || [];
      if (!(x1 > x0)) fail(`${q.id}: answer region has no width (${(q.region || []).join(", ")})`);
      else if (y1 < y0) fail(`${q.id}: answer region is inverted (bottom ${y1} above top ${y0}) - re-run extract_pages.py; a worksheet page needs "answers": "cards"`);
      else {
        if (x0 < 0 || y0 < 0 || x1 > sheetW + 2 || y1 > sheetH) {
          fail(`${q.id}: answer region falls outside the page (${q.region.join(", ")} in ${Math.round(sheetW)} x ${Math.round(sheetH)})`);
        } else if (y1 > sheetH - 8) {
          warn(`${q.id}: answer region runs past the page (bottom ${y1} of ${Math.round(sheetH)})`);
        }
        if (q.space && !noCut.has(q.id)) regions.push({ q, x0, y0, x1, y1: y1 + q.space });
      }
    }
    // Two answers side by side are fine; two answers over the same paper are not.
    regions.sort((a, b) => a.y0 - b.y0);
    for (let i = 1; i < regions.length; i++) {
      const a = regions[i - 1];
      const b = regions[i];
      if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 2 && b.y0 < a.y1 - 2) {
        fail(`${a.q.id} and ${b.q.id} on page ${pg.page}: answer regions overlap (${a.q.id} ends at ${Math.round(a.y1)}, ${b.q.id} starts at ${Math.round(b.y0)}) - re-run extract_pages.py or fix their overrides`);
      }
    }
  }
  for (const [qid, n] of seenIds) {
    if (n > 1) fail(`${qid}: appears ${n} times in layout.json - a question must have exactly one anchor`);
  }

  /* ---------- answers cut from the ANS page ---------- */
  for (const pg of layout.pages) {
    const sheetH = pg.height || 841.92;
    for (const q of pg.questions) {
      for (const s of q.stamps || []) {
        const [x0, y0, x1, y1] = s.rect || [];
        if (!s.img) fail(`${q.id}: answer stamp has no image`);
        else if (!(x1 > x0 && y1 > y0) || x0 < 0 || y0 < 0 || x1 > pg.width || y1 > sheetH) {
          fail(`${q.id}: answer stamp falls outside the page (${(s.rect || []).join(", ")})`);
        }
      }
    }
  }

  /* ---------- review links ---------- */
  const linkReport = await page.evaluate(async () => {
    const { SOLUTION_BY_ID, BOOK_DIR } = await import("/engine/book.js");
    const { questionRects } = await import("/engine/viewer/links.js");
    const lay = await fetch(`${BOOK_DIR}layout.json`).then((r) => r.json());
    const out = [];
    for (const pg of lay.pages) {
      for (const q of pg.questions) {
        for (const link of SOLUTION_BY_ID[q.id]?.links || []) {
          for (const phrase of link.q || []) {
            if (!questionRects(pg, q, phrase).length) out.push(`${q.id}: link "${link.key}" phrase not found on the page: "${phrase}"`);
          }
          if (!document.querySelector(`.qa[data-q="${q.id}"] .lk-${link.key}`)) {
            out.push(`${q.id}: link "${link.key}" has no marked answer part (L() or lk())`);
          }
        }
      }
    }
    return out;
  });
  linkReport.forEach(fail);

  /* ---------- layout fit ---------- */
  await page.tap("#show-all");
  await sleep(500);

  /* Answer underlines only appear once the marked steps are revealed, and on an
     answer that scrolls only for the lines in its window, so each scrolling
     answer is stepped through its whole height. Each marked maths piece needs an
     underline as wide as its glyphs and below them (fractions, powers, roots). */
  const underlineReport = await page.evaluate(async () => {
    const { SOLUTION_BY_ID } = await import("/engine/book.js");
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    const range = document.createRange();
    const unseen = new Set();
    for (const qa of document.querySelectorAll(".qa[data-q]")) {
      for (const link of SOLUTION_BY_ID[qa.dataset.q]?.links || []) {
        if (qa.querySelector(`.lk-${link.key}`)) unseen.add(`${qa.dataset.q}|${link.key}`);
      }
    }
    const soft = new Set();
    const inWindow = (n) => {
      const inner = n.closest(".qa.scroll")?.querySelector(".qa-in");
      if (!inner) return true;
      const v = inner.getBoundingClientRect();
      const r = n.getBoundingClientRect();
      return r.top >= v.top - 1 && r.bottom <= v.bottom + 1;
    };
    const check = () => {
      for (const key of [...unseen]) {
        const [q, k] = key.split("|");
        if (document.querySelector(`.rev[data-q="${q}"] .lk-u-g[data-link="${k}"]`)) unseen.delete(key);
      }
      for (const n of document.querySelectorAll('.qa[data-q] .katex [class*="lk-"]')) {
        if (n.closest(".ln.hid") || !inWindow(n)) continue;
        const qa = n.closest(".qa");
        const sheet = qa.closest(".sheet");
        for (const key of [...n.classList].filter((c) => /^lk-[\w-]+$/.test(c)).map((c) => c.slice(3))) {
          let lo = Infinity, hi = -Infinity, l = Infinity, r = -Infinity;
          const walker = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
          for (let t = walker.nextNode(); t; t = walker.nextNode()) {
            if (!t.data.trim() || t.parentElement.closest(".katex-mathml")) continue;
            range.selectNodeContents(t);
            for (const g of range.getClientRects()) {
              lo = Math.min(lo, g.top); hi = Math.max(hi, g.bottom); l = Math.min(l, g.left); r = Math.max(r, g.right);
            }
          }
          if (!isFinite(lo) || (n.getClientRects().length > 1 && hi - lo > 40)) continue;
          // Full-size answers sit closer line-to-line; a tight underlineLimit can
          // tuck the stroke a little high. Warn when the stroke misses the glyphs.
          const own = [...sheet.querySelectorAll(`.lk-u-g[data-q="${qa.dataset.q}"][data-link="${key}"] .lk-u`)]
            .map((ln) => ln.getBoundingClientRect())
            .some((b) => b.left <= l + 3 && b.right >= r - 3 && b.top >= hi - 4 && b.top < hi + 18);
          if (!own) soft.add(`${qa.dataset.q}: link "${key}" underline does not sit under all of "${n.textContent.slice(0, 30)}"`);
        }
      }
    };
    check();
    for (const inner of document.querySelectorAll(".qa.scroll .qa-in")) {
      const max = inner.scrollHeight - inner.clientHeight;
      const step = Math.max(20, inner.clientHeight * 0.4);
      for (let top = 0; ; top = Math.min(max, top + step)) {
        inner.scrollTop = top;
        await frames();
        check();
        if (top >= max) break;
      }
      inner.scrollTop = 0;
    }
    await frames();
    return {
      missing: [...unseen].map((key) => {
        const [q, k] = key.split("|");
        return `${q}: link "${k}" has no answer-side underline`;
      }),
      soft: [...soft],
    };
  });
  underlineReport.missing.forEach(fail);
  underlineReport.soft.forEach(warn);
  /* Side reasons are plain text, so TeX in them shows up raw. */
  const rawTex = await page.evaluate(() => [...document.querySelectorAll(".qa[data-q] .rs")]
    .filter((el) => /\\[a-zA-Z]+|\$[^$]+\$/.test(el.textContent))
    .map((el) => `${el.closest(".qa").dataset.q}: side reason shows raw TeX "${el.textContent}" (use ∠ △ ≅ // instead)`));
  [...new Set(rawTex)].forEach(fail);
  const fit = await page.evaluate(() => ({
    scrolling: [...document.querySelectorAll(".qa.scroll")].map((qa) => {
      const inner = qa.querySelector(".qa-in");
      return [qa.dataset.q, Math.ceil(parseFloat(inner.style.getPropertyValue("--used")) - inner.clientHeight)];
    }),
    dropped: [...new Set([...document.querySelectorAll(".qa[data-q] .ln > .rs")].filter((rs) => {
      const lx = rs.parentElement.querySelector(".lx");
      return lx && rs.offsetTop >= lx.offsetTop + lx.offsetHeight - 2;
    }).map((rs) => rs.closest(".qa").dataset.q))],
    small: [...document.querySelectorAll(".qa")].map((qa) => {
      const ks = [...qa.querySelectorAll(".abox")].map((el) => Number(el.style.getPropertyValue("--k"))).filter((k) => k > 0);
      return [qa.dataset.q, ks.length ? Math.min(...ks) : 1];
    }).filter(([, k]) => k > 0 && k < 0.75),
  }));
  for (const [q, more] of fit.scrolling) warn(`${q}: answer scrolls inside its region (${more} pt more would show it all; "space" in extract.overrides opens the page)`);
  for (const [q, k] of fit.small) warn(`${q}: a wide line is set at ${Math.round(k * 100)} % to fit its column`);
  for (const q of fit.dropped) warn(`${q}: a reason sits under its step instead of beside it`);

  /* ---------- answers in a card (book.json "answers": "cards") ----------
     A worksheet book keeps every answer in a card over the page: open each one,
     measure how much of it does not fit, and close it again. */
  const cardReport = await page.evaluate(async () => {
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const chips = [...document.querySelectorAll(".ans-chip")];
    const out = [];
    for (const chip of chips) {
      chip.click();
      await frames();
      const qa = document.querySelector(`.qa.card[data-q="${chip.dataset.q}"]`);
      const inner = qa?.querySelector(".qa-in");
      if (!qa || !inner) { out.push({ q: chip.dataset.q, missing: true }); continue; }
      const used = parseFloat(inner.style.getPropertyValue("--used")) || 0;
      const over = qa.classList.contains("scroll") ? Math.ceil(used - inner.clientHeight) : 0;
      out.push({ q: chip.dataset.q, over: Math.max(0, over), open: !qa.hidden });
      qa.querySelector(".card-close").click();
      await frames();
    }
    return { count: chips.length, out };
  });
  if (cardReport.count) {
    for (const c of cardReport.out) {
      if (c.missing || !c.open) fail(`${c.q}: the answer chip did not open a card`);
      else if (c.over > 0) warn(`${c.q}: the answer card scrolls (${c.over} pt more would show it all)`);
    }
  }

  if (shots) {
    // Opened-up pages (region.space) can exceed 1800 CSS px. Grow the viewport
    // BEFORE re-laying out answers; changing height after show-all without a
    // relayout left Q40/Q21 last lines half-clipped in the sheet bitmap even
    // though the DOM nodes existed. captureBeyondViewport alone is not enough
    // when the world is CSS-transformed and the sheet straddles the old viewport.
    await page.setViewport({ width: 1180, height: 2800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await sleep(500);
    await page.tap("#show-all");
    await sleep(800);
    const keys = await page.evaluate(() => [...document.querySelectorAll("#world .sheet")].map((s) => s.dataset.key));
    for (const [i, key] of keys.entries()) {
      await page.evaluate((k) => { location.hash = k; }, key);
      let top = null;
      for (let tries = 0; tries < 20; tries++) {
        await sleep(120);
        const y = await page.evaluate((k) => document.querySelector(`#world .sheet[data-key="${k}"]`)?.getBoundingClientRect().top ?? null, key);
        if (top != null && Math.abs(y - top) < 0.5) break;
        top = y;
      }
      const el = await page.$(`#world .sheet[data-key="${key}"]`);
      if (!el) throw new Error(`sheet ${key} missing for screenshot`);
      await el.screenshot({
        path: path.join(outDir, `sheet-${String(i + 1).padStart(2, "0")}-${key}.png`),
        captureBeyondViewport: true,
      });
    }
    await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await sleep(400);
  }

  /* ---------- graphics ---------- */
  // Open via panel.js so engine chrome (「全頁顯示」 before Close) is present in shots.
  for (const [qid, info] of Object.entries(solved)) {
    if (!info.graphic) continue;
    const before = errors.length;
    const drawn = await page.evaluate(async (q) => {
      const { openGraphicPanel } = await import("/engine/viewer/panel.js");
      try {
        openGraphicPanel(q, `${q}: interactive graphic`);
      } catch (err) {
        return `threw ${err.message}`;
      }
      await new Promise((r) => setTimeout(r, 80));
      const host = document.getElementById("graphic-body");
      const n = host.querySelectorAll("svg *").length;
      if (n <= 3) return "drew nothing";
      const head = document.querySelector("#graphic > header");
      const fp = head?.querySelector("button[data-act='fullpage-drawer']");
      const close = document.getElementById("graphic-close");
      if (!fp) return "missing 全頁顯示 button";
      if (fp.disabled) return "全頁顯示 button permanently disabled";
      if (fp.getAttribute("aria-label") !== "全頁顯示") return "全頁顯示 aria-label wrong";
      if (!fp.querySelector("svg.widget-fp-icon")) return "全頁顯示 icon missing";
      if (!close) return "graphic-close missing";
      if (fp.nextElementSibling !== close) return "全頁顯示 not immediately before Close";
      if (fp.getBoundingClientRect().right > close.getBoundingClientRect().left + 1) return "全頁顯示 visually after Close (flex order?)";
      return "";
    }, qid);
    if (drawn) fail(`${qid}: graphic ${drawn}`);
    else if (errors.length > before) fail(`${qid}: graphic logged errors`);
    if (shots) { await sleep(320); await (await page.$("#graphic")).screenshot({ path: path.join(outDir, `graphic-${qid}.png`) }); }
  }
  await page.evaluate(async () => {
    const { closeAllPaneFullpage } = await import("/engine/viewer/widget-fullpage.js");
    closeAllPaneFullpage();
    const drawer = document.getElementById("graphic");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
    document.getElementById("graphic-body")?.replaceChildren();
  });

  /* ---------- input ---------- */
  // Back to a printed page: the screenshots end on the last sheet, which may be a deck (no ink).
  await page.evaluate(() => { location.hash = document.querySelector("#world .sheet:not([data-no-ink])").dataset.key; });
  await sleep(400);
  await page.tap("#hide-all");
  const cdp = await page.createCDPSession();
  await page.tap('[data-tool="pen"]');
  await sleep(150);
  const pen = (type, x, y) => cdp.send("Input.dispatchMouseEvent", {
    type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "pen", force: 0.5,
  });
  await pen("mousePressed", 300, 300);
  for (let i = 1; i <= 20; i++) await pen("mouseMoved", 300 + i * 10, 300 + (i % 3));
  await pen("mouseReleased", 500, 300);
  await sleep(100);
  const inked = await page.evaluate(() => [...document.querySelectorAll("canvas[data-layer='ink']")].some((c) => c.width > 1));
  if (!inked) fail("Pencil stroke did not reach the ink layer");

  // A Pencil tap jitters by a fraction of a point; it must still leave a dot.
  await pen("mousePressed", 320, 360);
  await pen("mouseMoved", 320.6, 360.4);
  await pen("mouseMoved", 320.3, 360.9);
  await pen("mouseReleased", 320.3, 360.9);
  await sleep(100);
  const dotPixels = await page.evaluate((x, y) => {
    let n = 0;
    for (const c of document.querySelectorAll("canvas[data-layer='ink']")) {
      const r = c.getBoundingClientRect();
      if (c.width < 2 || x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const px = Math.round(((x - r.left) / r.width) * c.width);
      const py = Math.round(((y - r.top) / r.height) * c.height);
      const data = c.getContext("2d").getImageData(px - 6, py - 6, 13, 13).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) n += 1;
    }
    return n;
  }, 320.4, 360.4);
  if (dotPixels < 6) fail(`a Pencil tap left no visible dot (${dotPixels} inked pixels)`);

  await page.tap('[data-tool="read"]');
  // A book whose solutions.js has no entry yet has no .abox at all: report that instead of
  // crashing on a null element, so a half-written book still gets a QA report.
  const target = await page.evaluate(async () => {
    // A card book keeps its working inside a closed card: open the first one.
    const shown = () => document.querySelector(".qa:not([hidden]) .abox");
    if (!shown() && document.querySelector(".ans-chip")) {
      document.querySelector(".ans-chip").click();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    const el = shown();
    if (!el) return null;
    const q = el.closest(".qa").dataset.q;
    // A card already scrolled itself into view when it opened; a hash jump would
    // take the page away from it.
    if (!el.closest(".qa").classList.contains("card")) location.hash = q;
    return q;
  });
  if (!target) {
    warn("solutions.js has no entry yet - the finger-tap and step-reveal tests were skipped");
  } else {
    await sleep(500);
    const shownBefore = await page.evaluate((q) => document.querySelectorAll(`.ln[data-q="${q}"]:not(.hid)`).length, target);
    const at = await page.evaluate((q) => {
      const el = document.querySelector(`.qa[data-q="${q}"] .abox`);
      if (!el) return null;
      // Make sure the answer is on screen before taking its centre: a card book
      // leaves the viewport wherever the last card was, and the hash jump only
      // moves it when the question is on another page.
      el.scrollIntoView({ block: "center", inline: "nearest" });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + Math.min(18, r.height / 2) };
    }, target);
    if (at) {
      await page.touchscreen.tap(at.x, at.y);
      await sleep(300);
      const shownAfter = await page.evaluate((q) => document.querySelectorAll(`.ln[data-q="${q}"]:not(.hid)`).length, target);
      if (shownAfter !== shownBefore + 1) fail(`finger tap on ${target} did not reveal one step (${shownBefore} → ${shownAfter})`);
    }
  }

  /* ---------- end pages (book.json "endPages") ---------- */
  for (const item of book.endPages || []) {
    const key = `end-${item.key}`;
    const img = await page.evaluate((k) => {
      const sheet = document.querySelector(`#world .sheet[data-key="${k}"]`);
      return sheet ? sheet.querySelector("img.bg")?.naturalWidth ?? -1 : null;
    }, key);
    if (img === null) {
      fail(`end page ${item.key}: no sheet in the reader`);
      continue;
    }
    if (item.image && img < 1) fail(`end page ${item.key}: ${item.image} did not load`);
    if (!item.deck) continue;
    const deck = await page.evaluate(async (file) => {
      const { checkDeck } = await import("/engine/deck/deck.js");
      const { DECK } = await import(file);
      return { problems: checkDeck(DECK), cards: DECK.cards?.length || 0 };
    }, `/books/${id}/${item.deck}`);
    deck.problems.forEach((p) => fail(`end page ${item.key}: ${p}`));
    // A whole fit-width sheet on screen, so every button can take a finger tap.
    await page.setViewport({ width: 1180, height: 1800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.evaluate((k) => { location.hash = k; }, key);
    await sleep(700);
    const centre = (sel) => page.evaluate((s) => {
      const r = document.querySelector(s)?.getBoundingClientRect();
      return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
    }, sel);
    const snap = async (name) => {
      if (!shots) return;
      const clip = await page.evaluate((k) => {
        const r = document.querySelector(`#world .sheet[data-key="${k}"]`).getBoundingClientRect();
        return { x: Math.max(0, r.left), y: Math.max(0, r.top), width: r.width, height: Math.min(r.height, innerHeight - Math.max(0, r.top)) };
      }, key);
      await page.screenshot({ path: path.join(outDir, `${key}-${name}.png`), clip });
    };
    for (let i = 1; i <= deck.cards; i++) {
      const choiceAt = await centre(".dk-choice:not(:disabled)");
      if (!choiceAt) {
        fail(`end page ${item.key}: card ${i} has no choice to tap`);
        break;
      }
      await snap(`${String(i).padStart(2, "0")}a`);
      await page.touchscreen.tap(choiceAt.x, choiceAt.y);
      await sleep(200);
      const answered = await page.evaluate(() => /\b(right|wrong)\b/.test(document.querySelector(".dk-feedback")?.className || ""));
      if (!answered) {
        fail(`end page ${item.key}: a finger tap on card ${i} gave no feedback`);
        break;
      }
      await snap(`${String(i).padStart(2, "0")}b`);
      const nextAt = await centre(".dk-next");
      if (!nextAt) {
        fail(`end page ${item.key}: card ${i} has no Next button`);
        break;
      }
      await page.touchscreen.tap(nextAt.x, nextAt.y);
      await sleep(200);
    }
    if (!(await page.evaluate(() => Boolean(document.querySelector(".dk-card.end .dk-big"))))) {
      fail(`end page ${item.key}: the score did not show after the last card`);
    }
    await snap("score");
    await page.evaluate((k) => localStorage.removeItem(k), `${book.storage || id}-deck-${item.key}`);
    await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await sleep(300);
  }

  /* ---------- library ---------- */
  await page.goto(base, { waitUntil: "networkidle0" });
  const listed = await page.evaluate((bid) => Boolean(document.querySelector(`a.card[href*="book=${bid}"]`)), id);
  if (!listed) fail(`library does not list ${id} (add it to books/catalog.json)`);
} finally {
  await browser.close();
  server.close();
}

// Summary by default: the full list can run to dozens of lines and every line costs an agent's
// context. `--verbose` prints every WARN/FAIL string when a person needs to dig in.
const verbose = process.argv.includes("--verbose");
const qids = (list) => [...new Set(list.map((s) => (s.match(/\bq\d+\b/) || [])[0]).filter(Boolean))];
console.log(`\n${book.code} ${book.title} (${id})`);
if (verbose) {
  for (const w of warnings) console.log(`  WARN  ${w}`);
  for (const e of errors) console.log(`  FAIL  ${e}`);
  if (!errors.length) console.log(`  OK    no blocking problems${warnings.length ? `, ${warnings.length} warning(s)` : ""}`);
} else {
  if (errors.length) console.log(`  FAIL  ${errors.length}  ${qids(errors).join(" ") || "-"}`);
  if (warnings.length) console.log(`  WARN  ${warnings.length}  ${qids(warnings).join(" ") || "-"}`);
  if (!errors.length && !warnings.length) console.log(`  OK    no blocking problems`);
  else if (!errors.length) console.log(`  OK    no blocking problems, ${warnings.length} warning(s)`);
}
if (shots) console.log(`  shots in ${path.relative(ROOT, outDir)}`);
process.exit(errors.length ? 1 : 0);
