/**
 * Does the stepped teaching panel still say what the print says, for q11 / q12 / q34?
 *
 *   node tools/qa/probe_q11_12_34_steps.mjs
 *
 * Ported from the test site (PrimaryMathsTestsite 2998e2b, tools/qa/probe_q11_12_34_steps.mjs).
 * Only the three paths changed, so it runs on this machine: ROOT is this repo, OUT is a
 * temp folder inside it, CHROME comes from the environment. The measurement logic is
 * byte-for-byte the test site's.
 *
 * Opens the p5m07a reader, drives each stepped widget to its last step, prints the
 * visible text of every step, checks the in-widget full-page button still sits left of
 * Close, and re-checks q10 has not been turned into a stepped widget.
 * Writes one screenshot per question to _qa-out/ and exits 1 on any failure.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CHROME = process.env.CHROME || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT = path.resolve(process.env.PROBE_OUT || path.join(ROOT, "_qa-out"));
fs.mkdirSync(OUT, { recursive: true });
const TYPES = {
  ".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",
  ".css":"text/css",".jpg":"image/jpeg",".png":"image/png",".woff2":"font/woff2",".woff":"font/woff",
};
const server = http.createServer((req,res)=>{
  const url=decodeURIComponent(new URL(req.url,"http://x").pathname);
  const file=path.join(ROOT, url.endsWith("/")?`${url}index.html`:url);
  if(!file.startsWith(ROOT)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404).end();return;}
  res.writeHead(200,{"Content-Type":TYPES[path.extname(file)]||"application/octet-stream"});
  fs.createReadStream(file).pipe(res);
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const base=`http://127.0.0.1:${server.address().port}/`;
const browser=await puppeteer.launch({executablePath:CHROME,headless:"new",args:["--no-sandbox","--disable-dev-shm-usage"],defaultViewport:{width:1100,height:860,deviceScaleFactor:1}});
const page=await browser.newPage();
const fails=[];
page.on("pageerror", e=>fails.push(String(e)));
await page.goto(`${base}reader.html?book=p5m07a`,{waitUntil:"networkidle0",timeout:60000});
await new Promise(r=>setTimeout(r,400));

async function probe(qid, maxStep) {
  const log = await page.evaluate(async (qid, maxStep) => {
    const { openGraphicPanel } = await import("/engine/viewer/panel.js");
    document.getElementById("graphic-close")?.click();
    await new Promise(r=>setTimeout(r,80));
    openGraphicPanel(qid, `${qid}`, "ans");
    await new Promise(r=>setTimeout(r,200));
    const title = document.getElementById("graphic-title")?.textContent || "";
    const card = document.querySelector("#graphic-body .g-q, #graphic-body [class*='g-']")?.closest("#graphic-body")?.querySelector("div")?.textContent?.slice(0,120)
      || document.querySelector("#graphic-body")?.innerText?.slice(0,160) || "";
    const rows=[];
    const nextBtn=[...document.querySelectorAll("#graphic-body button")].find(b=>b.textContent.includes("下一步"));
    for (let s=0;s<=maxStep;s++){
      const note=[...document.querySelectorAll("#graphic-body *")].map(el=>el.textContent).find(t=>t&&t.includes("✓")||t&&t.includes("radius")||t&&t.length>10);
      const stepLabel=[...document.querySelectorAll("#graphic-body span")].map(el=>el.textContent).find(t=>/第 \d+ /.test(t||""))||"";
      const bodyText=document.getElementById("graphic-body")?.innerText||"";
      rows.push({s, stepLabel, snippet: bodyText.replace(/\s+/g," ").slice(0,220)});
      if (s<maxStep) {
        nextBtn?.click();
        await new Promise(r=>setTimeout(r,120));
      }
    }
    // fullscreen still present before Close
    const head=document.querySelector("#graphic > header");
    const fp=head?.querySelector("[data-act='fullpage-drawer']");
    const close=document.getElementById("graphic-close");
    const order = fp && close && fp.nextElementSibling===close;
    return { title, card: card.slice(0,180), rows, order, open: document.getElementById("graphic")?.classList.contains("open") };
  }, qid, maxStep);
  console.log(`\n=== ${qid} ===`);
  console.log(JSON.stringify(log,null,2));
  await page.screenshot({path:path.join(OUT, `${qid}-steps.png`)});
  if (!log.open) fails.push(`${qid} not open`);
  if (!log.order) fails.push(`${qid} fullscreen not before Close`);
  return log;
}

await probe("q11", 3);
await probe("q12", 4);
await probe("q34", 3);

// q10 still radiusDiameter
const q10 = await page.evaluate(async () => {
  const { openGraphicPanel } = await import("/engine/viewer/panel.js");
  document.getElementById("graphic-close")?.click();
  await new Promise(r=>setTimeout(r,80));
  openGraphicPanel("q10","q10","ans");
  await new Promise(r=>setTimeout(r,200));
  const t=document.getElementById("graphic-body")?.innerText||"";
  return { hasSlider: /半徑/.test(t), hasStep: /下一步/.test(t), snip:t.replace(/\s+/g," ").slice(0,160)};
});
console.log("\n=== q10 regression ===", q10);
if (q10.hasStep) fails.push("q10 should not use stepBar");
if (!q10.hasSlider) fails.push("q10 lost slider");

await browser.close(); server.close();
if (fails.length) { console.error("FAILS", fails); process.exit(1); }
console.log("PROBE_OK");
process.exit(0);
