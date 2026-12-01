<!-- canon: ebook-starter-v2/docs/tech-debt.md · 由 CTO 於 2026-11-27 三路合併 · 改這份，唔好改副本 -->

# 技術債台帳

一個決策：「發現了但今次唔修」的東西要有家，否則只會留在人的腦裡。方法與優先級見 skill `tech-debt-register`；本檔是資料。

**優先級次序**：錯 ＞ 誤導 ＞ 可讀性 ＞ 美觀。同一級才比成本與重犯機會。
**狀態**：`open`（未做）、`doing`、`done <commit>`、`accepted`（判為接受，寫理由）、`blocked`（等決定）。

| ID | 位置 | 症狀（可觀察） | 影響 | 修法 | 成本 | 狀態 |
|---|---|---|---|---|---|---|
| TD-001 | `books/jpfm08/widgets.js` `f.side` | 只寫不讀的死欄位，旁邊註解已過時 | 誤導下一個寫手 | 刪欄位與註解 | 10 分鐘 | open |
| TD-002 | 同上，`d ≤ 3 px` | 畫布印 `d₁ = 0 (line through P)`，右欄印 0.020 m | 同一圖兩個數 | 門檻改 `d < 0.5 px`，其餘印實數 | 20 分鐘 | open |
| TD-003 | 同上，三支力 sandbox | 1 個 `text×dot`（`F₂ 30 N` 壓 knob） | 可讀性 | 標籤避讓 | 1 小時 | open |
| TD-004 | 同上，q30 | x ≈ 0 時 500 N 箭咀整支在地面線下 | 幾何必然，已在註解寫明 | 保留 | — | accepted（與印刷對應的必然結果） |
| TD-005 | `books/p5m07a/book.json` | code 寫 `P5 Maths 07`，官方表為 `P508 Circles` | topics 對帳 | 待用戶決定改名 | — | blocked |
| TD-006 | `books/catalog.json` | 21 本中 17 本 code／title 對不上 topics list | 對帳、搜尋、分冊 | 分批重整 | 數日 | open |
| TD-007 | `tools/build_deploy.ps1:74` | explainers 由 `workspace\explainers` 抄，不是由 repo 抄；repo 內副本可以過時而無人知 | 部署出錯版本 | 改成由 repo 的 `explainers/` 抄，或加 md5 對照閘 | 半天 | open |
| TD-008 | 部署 worktree | `tools/qa/node_modules` 不入版控，乾淨 worktree 跑 `check_book` 會 `ERR_MODULE_NOT_FOUND` | 每次部署都要手動做 junction | 在 worktree 建 junction 並寫進 release-runbook | 10 分鐘（文件） | open |
| TD-009 | 共用 skill registry | 34 個 skill 只在 `state.json` 的 `capabilities.items`，其中 8 個技術 skill 冇 on-disk SKILL.md | 改不到、diff 不到、review 不到 | 匯出成 `skills/` 下的檔並版控 | 半天 | open |
| TD-010 | `workspace\skills\{ours,registry-export,registry}` | 三份源冇 sync 標記，同一 skill 可以三個版本 | drift | 每份加 `source:` 與 `synced-at:` 標頭 | 1 小時 | open |
| TD-013 | `books/jpfm08/widgets.js` q2 caption | 臂收起時 caption 仍寫「watch every arm change」，而畫布上已經冇臂 | 措辭與畫面不符（學生會找不存在的臂） | 收臂時把 caption 改成「watch d and τ in the column」或中性句 | 20 分鐘 | open（physics-lead 判為下次順手改） |
| TD-014 | `ebook-starter-v2/docs/01-workflow.md` | canon 有 49 段 `Physics only／Maths only` 附錄未精修（兩份平行重寫，唔係純增量） | 同一流程兩份寫法，維護要改兩處 | 人工逐段合併 | 半天 | open |
| TD-015 | `books/jpfm08/book.json` p7 `embeds` | p7 曾有 4 個 tab：`couple` 與 `centroid-hang` 各兩個，同一份檔開兩處，學生會當成兩個示範；其中 `couple` 右邊那個壓住印刷墨 66 px | 與其他頁不一致（其他頁由題目琥珀圖示開）＋重複＋壓墨 | 每個 explainer 留一個 tab，位置量過空白再定 | 1 小時 | **done 5dd0cd6（v180）**——保留 `[1.5,76]`、`[1.5,352]`（tab 內與 4 pt 環皆 0 墨），刪 `[563.7,107]`（壓墨 66 px）與 `[544.7,522.3]`；線上 p7 實測 2 個 tab、各開對檔 |
| TD-016 | `workspace\.tmp-anatomy\kit\iso-kit.mjs` | anatomy kit 只存在於 `.tmp-anatomy\`（`.tmp-` 前綴的資料夾隨時會被清理），而 `3Dwork` 的 prompt 直接引用 `../.tmp-anatomy/kit/iso-kit.mjs` | 一清檔，3Dwork 的解剖副線即刻斷，之前用它做的成品無法重建 | 搬去 `explainers\vendor\iso-kit\`，改 3Dwork prompt 的引用路徑，並在 `explainers\README.md` 記來源與授權 | 30 分鐘（搬檔＋改一行 prompt） | open（未搬完之前，3Dwork 的解剖副線視為不可用） |
| TD-017 | `Chief` 的 role prompt（`bot\state.json` 的 `instructions` 是空字串） | Chief 的行為邊界只散落在 12 個 capability、ADR-0002／0003／0004 與 `docs/04` §5，冇一份可以 review 的權責文件 | 下一個接手的人或新 Bot 無法一次看清誰簽核、誰 push、誰 bump；改一條規則要改幾處 | 開 `canon\docs\chief-authority.md`（一頁：角色、兩站、出貨權責、唔碰什麼） | 30 分鐘 | **done 2026-11-29**（`canon\docs\chief-authority.md` 已寫；決定唔放進 prompt，避免第二份真相） |
| TD-018 | `ebook-starter-v2\tools\sync_docs.ps1` | 預設 target 仍指向已凍結的 `ebook-engine\docs` 與 `ebook-maths\docs`；改成真 worktree 乾跑時 physics 15 個 conflict、maths 4 個，而 `-Force` 會直接用 canon 覆蓋 physics 副本獨有內容 | 照 skill「改 canon 然後 sync」會寫錯樹；手一滑用 `-Force` 就靜靜刪走 repo 獨有的內容，而且 git diff 會以「canon 版」合理化 | 預設 target 改為 `deploy-phy11\docs`／`deploy-primarymaths\docs`；冇 `-Force` 時逐檔列「將新增／將覆蓋 ＋ 兩邊 bytes／md5 ＋ 首個差異行」而唔寫檔；`-Force` 另需 `-PreflightOk` 才覆蓋 | 1 小時 | **done 2026-11-29**（腳本已改：預設 target 指 `deploy-phy11\docs`／`deploy-primarymaths\docs`；乾跑逐檔列將變更與首個差異行；`-Apply -Force` 冇 `-PreflightOk` 會 REFUSED、exit 1。未對真 target 用過 `-Force`） |
| TD-019 | 兩個 repo 的 `docs/*.md` 工作檔 | repo 副本是 CRLF、canon 是 LF；同一個檔兩邊 bytes 差＝行數（`00-agent-team.md` 兩邊都 387 行，target 多 387 B）；sync 乾跑把 13 個檔報成 conflict，實際內容相同 | 每次 sync 都有大量假衝突，會掩蓋真實差異；用 raw md5 比對其實失效 | 加 `.gitattributes` 對 `docs/**` 強制 `text eol=lf`；sync 已改為正規化比對（只治症狀） | 30 分鐘 | open（正規化已減低症狀，bytes 差異仍在；強制 LF 會令 15 個檔一次大 diff，要另開一次做） |
| TD-029 | `ebook-starter-v2\tools\`、`workspace\session-repair\`、`workspace\ops\` | 這些工具（`sync_docs.ps1`、session 修復 kit、掃描器、事故覆盤）只存在磁碟，冇 git、冇版本、冇 tag | 改壞無法回滾；其他 Bot 無法 review；換機即失去；同一個工具會出現多個手改版本 | 把 canon 的 `tools/` 與 `ops/` 納入版控（或收進 `ebook-starter-v2` 成一個 repo），每個工具附 README 與版本號 | 半天 | open |
| TD-030 | DSH session log 格式（`session.v4.jsonl.zstd`） | 之前冇任何文件記錄「多個 zstd frame、frame 1 只裝 header 一行、frame header descriptor 0x04、seq 必須 dense」；修復時要靠讀 asar 才拼出來，結果連撞兩次牆 | 任何重寫 session 檔的人會重複同一個錯 | 已寫入 `workspace\session-repair\README.md`（實測數字＋造檔三條硬規矩） | 30 分鐘 | done 2026-12-01（檔案：`session-repair\README.md`） |

## 已修（保留紀錄，唔要刪）

| ID | 內容 | 何時 | 證據 |
|---|---|---|---|
| TD-011 | `ebook-qa` 把 `--shots` 當主閘，但真正印 FAIL／WARN 的是 `--verbose` | 2026-11-27 | skill 已改：`--verbose` 為閘、`--shots` 為證據 |
| TD-012 | `physics-lead` 一個 skill 都冇（`maths-lead` 有 `maths-content-review`） | 2026-11-27 | 已掛 `doc-review` ＋新 `physics-content-review` |

## 規矩

- 每項要有**可驗證的完成定義**（量到哪個數、哪張截圖、哪個閘 PASS），唔好寫「改善可讀性」。
- 已判 `accepted` 的一定要寫理由，否則三個月後有人重開。
- 修好標 `done <commit>`，唔要即刻刪——下次有人問「這個修過嗎」有得查。
- 排了優先級不等於有批准動手：上線、改 docs、改設定一樣要用戶批。

## 2026-11-30 p5m07b W1 一批的錯漏（新開，全部已實測）

| ID | 位置 | 錯在哪 | 根因 | 今後怎防 | 狀態 |
|---|---|---|---|---|---|
| TD-020 | 上線流程 | v210／v211／v212 三次未請 maths-lead 簽收就 bump 上線，結果 iPad 一開就見到「答案一直顯示、部分答案漏」 | 把「layout 量好＋自己看過截圖」當成簽收 | **簽收後才 bump**：冇科主任書面簽（含 md5）不得 push | open |
| TD-021 | answers.js blank 模式 | 答案預設已顯示（應該隱藏，按 ▸ 才出） | 建 `.ln` 時冇加 `hid`；`.ln.hid > *` 對純文字節點無效 | 交付前必測三態：載入 hidden → 按 ▸ visible → 再按 hidden | open |
| TD-022 | answers.js blank 模式 | 一題多行答案全部疊在同一 x（q17 (a) 左移 100.7 pt 壓住「The」） | 逐 part 只設 `top`，冇設 `left` | 幾何 dump：每個答案行的 page pt 座標要逐行對 | open |
| TD-023 | widget 入口 | q18–q28 的琥珀圖示掣藏在答案控制欄底部（y≈7400 px），學生開不到 | 只驗「有按鈕」，冇驗「在畫面可達」 | 每粒掣用 elementFromPoint（中心）測命中，並確認在視窗內 | open |
| TD-024 | .ctl.printed | q28 的圖示掣被答案區（DIV.qa fresh）蓋住，按不到 | chip 冇 z-index，DOM 次序上答案區後畫 | `.ctl.printed { z-index: 12 }`；每粒掣 click-test | done 2026-11-30 |
| TD-025 | 印刷量測 | 同一頁數字反覆出錯：q25 大圓半徑先報 45.3 再報 64；q24 X 圓用舊值 66／91（應 50.7／85.3） | 沿用上一輪量測值，冇在改動後重量 | 每次改圖前**重新量**並貼方法與原始數據；同一頁兩次量測不一致時，用兩種方法（填充 bbox ＋逐行掃描）交叉核 | open |
| TD-026 | books/p5m07b/widgets.js | 兩個 session（W114 q28、W120 q24）同時寫同一檔，互相覆蓋風險 | 同一個 Bot 被派兩個並行 work 改同一檔 | **單一寫手**：同一檔案同一時間只有一個 session；後續 work 用 queue，不並行 | open |
| TD-027 | check_book --shots | 8 張截圖有 5 張檔名與內容不符（用 viewport 座標當文件座標＋pan 過渡未完成） | 證據工具本身有 bug，未修就當「已逐張看過」 | 修工具前改用 element screenshot；任何「已看過」都要貼得出對應檔名與內容 | open |
| TD-028 | 疊圖驗收 | 疊圖報「平均 0.19 px」，但肉眼見到兩套圓明顯分離 | 只量徑向命中樣本，冇驗 widget 實際繪出的 page pt 幾何 | 收貨要三件：widget 幾何 dump（page pt）＋印刷量值＋side-by-side 同比例圖；疊圖只作輔助 | open |
| TD-031 | 圖形對版（p5m07b q24／q25，v218–v230） | 同一張圖九版仍不準：顏色遮罩取極值（q24 得 115.9×109.6 pt，實際 33×34）、顏色遮罩＋腐蝕（偏小）、凸包轉角（被線切碎）、Hough 邊緣（擬合到線網）、幾何推算（q25 一度把正方形邊當大圓，r 64 vs 46.30）；又憑低解析截圖判「灰蓋住弧」「大圓太大」；每次改多項，新錯掩蓋舊修 | 用推論代替實測；冇規格、冇逐項殘差，改幾版都無法收斂 | 每圖先落 `books/<id>/specs/fig-<qid>.json`（墨跡清單＋每項兩法量測），程式只從規格取數，逐項殘差 ≤0.3 pt；禁用顏色遮罩取極值、腐蝕取極值、截圖縮放、幾何推算代替量測；一次只改一項。規則在 docs/01 Stage 5 | **done 2026-12-01**（規則已寫入 docs/01 Stage 5；p5m07a q46 為首個全程實例，v234） |
| TD-032 | widget 改圖回報 | 多版只講「已改好」，冇同時貼該版量測值與與印刷的差，用戶只能逐版肉眼比 | 無法核對、無法比較版本 | 每次改圖 commit 前附「元素｜印刷實測｜本版實測（live DOM→page pt）｜差」表，並在回報貼出；數據為準、肉眼為輔 | open |

**共通教訓（一句）**：這批錯誤全部是「用推論代替實測」——簽收、答案顯示、按鈕可達、印刷量值、檔案擁有權，每一項都可以用一兩個數字證實，但當時冇做。
