# ADR-0005 — 每棵 publish worktree 只有一個寫手

狀態：已接受 · 2026-11-30 · 相關：ADR-0001（乾淨 worktree）、ADR-0004（CACHE 執行權）、`REPO.md` §1

## 背景

2026-11-30 01:16–01:17，Chief 在 `deploy-phy11` 與 `deploy-primarymaths` 兩棵 worktree **直接 commit**（`505ec2c`、`21cc7b3`）。同一日 CTO 亦在自己那份 `deploy-phy11` push 過 `b0d0dd5`。即係同一棵樹、兩個人寫。

實際後果（當日）：

- CTO 的 `HEAD` 在沒有執行任何命令的情況下自己前進 — 因為 commit 係在該 worktree 內產生。
- CTO 因此報錯版本：向用戶講「線上 physics 係 v191」，實際已係 **v200**（top dock 那批 engine 改動上線）。
- 驗線若是讀工作檔（`check_live.mjs` 讀 local `sw.js` 與 `books/`），而另一人正在改同一棵樹，就有機會驗到**未 commit 的中間狀態**，得出一個唔屬於任何已上線版本的結論。

這同「同一個 `widgets.js` 只准一個寫手」是同一類問題，只是範圍由一個檔擴展到整棵樹。

## 決定

1. **`deploy-phy11` 與 `deploy-primarymaths` 的寫手 = Chief，唯一。** 所有 commit、tag、push 由 Chief 執行。
2. **CTO 只讀與驗**：gate、`check_live`、blob 與線上檔比對、reflog／remote 核對。
3. **驗線前必須先 `git fetch` 並確認 worktree clean。** 若 dirty，改讀 `origin/main` 的 blob 或等 Chief commit 後再驗；唔可以喺 dirty 樹上出結論。
4. **要改檔的人**在自己的 worktree（`git worktree add`）做，完成後交 Chief 合併與推；唔好喺兩棵 publish worktree 直接改。
5. 「同一個 `widgets.js` 只准一個寫手」繼續有效，本 ADR 把它擴展成「整棵樹」。

## 被否決的選擇

| 方案 | 為什麼不做 |
|---|---|
| 維持現況（兩人共用兩棵樹） | 已出事：HEAD 自走、版本報錯、驗線可能讀到未 commit 狀態。而且 commit 訊息會令人以為某一方做過某些改動 |
| 每人各有一棵 publish worktree、各自 push | 兩條線會撞 CACHE 號與 tag 命名空間；現時只有 Chief 掌握出貨節奏（ADR-0004），兩邊各自推等於把撞號風險制度化 |
| 只靠對話協調「我而家唔會改」 | 今日已證明靠唔住：協調唔會阻止 `HEAD` 移動，也不會提醒第三個人 |
| 用 CI 做唯一寫手 | 現時兩站沒有 CI；首次上線仍需人手核 `caches.keys()`（ADR-0004 已列為重看條件） |

## 後果

- 好處：版本號、`HEAD`、驗線基準都只有一個來源；要問「而家係邊個版本」只需問 Chief 或睇 `origin/main`。
- 代價：Chief 是出貨路徑上的第二個單點（第一個是 ADR-0004 的 bump 權）。他不在線時，任何人不能改這兩棵樹。
- 對 CTO 的具體約束：唔可以再靠記住的版本號講話；每次報線上狀態前要 `fetch`、查 `origin/main`、查有效 CACHE 名。今日已兩次中招（v191→v200、tech-debt 以為未推其實已推）。

## 何時重看

- 導入 CI 出貨，寫手由人變成 pipeline。
- 加第三個站或第三個工程 Bot。
- Chief 需要休假或長時間離線，要先定 fallback 寫手與交接格式。
