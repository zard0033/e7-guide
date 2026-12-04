# 現況、決定與待辦

## 建置鏈（現況）

```
content/（JSON，正本）
   └─→ web/（Vite＋React＋TypeScript）：npm run build 時用 web/src/content/validate.ts 檢查，有問題就失敗
         └─→ web/dist/ ── GitHub Actions（.github/workflows/pages.yml）發布到 Pages
```

改內容：直接改 `content/` 的 JSON（格式見 `content/README.md`），`npm test` 跑規則檢查，`npm run dev` 看畫面。改了什麼看 `content/` 的 git diff。

`build/`、根目錄 `index.html`、`tools/convert.py`、`tools/roundtrip.py`、`tools/record-baseline.mjs` 是舊流程，凍結不改，階段 6 刪。**不要跑 `tools/convert.py`**：它會用 `build/` 蓋掉 `content/` 的修改。

## 技術棧（2026-12-03 決定）

- 畫面：React + Vite + TypeScript + Tailwind CSS + shadcn/ui（Base UI 版）+ Motion，讓互動和動畫效果更精緻。shadcn/ui 只用互動骨架，外觀依遊戲攻略調性重畫，不沿用其他專案。
- 調性：貼近遊戲本身＋精緻攻略站，屬性色必備；素材自己畫，不照抄遊戲介面。
- 樣張選 C（重想版，`design/demos/` 的 `?d=c`）：照「我有誰 → 能配什麼 → 怎麼穿」排，攻略頁依「我的角色」把沒有的角色標出來，並列出這章用到誰、上場幾關。A（遊戲感重、每張卡都有金框）和 B（像文件網站、角色清單沒串進攻略）沒選。C 再加四點：沒有的角色只灰頭像、名字照常顯示；章節標題借 A 的金色，其他地方不加框；攻略頁加章節選單；手機記住上次停的分頁。
- 資料：用 Python 把現有內容**一次**轉成 JSON，之後直接改 JSON；建置只用 Node。抓官方資料、切字型的小工具仍可用 Python，只在本機跑。
- 「我的角色」勾選存在瀏覽器 localStorage，不做跨裝置同步；不做離線（service worker）。
- 部署：GitHub Pages。不再做成單一離線檔，圖片和字型改成獨立檔案。
- 原始資料（含作者原文）放在這個公開 repo。

## 待辦

遷移照 [`docs/plan-react-migration.md`](plan-react-migration.md) 做。階段 0–3 完成；階段 4 已核准（2026-12-03），做在分支 `deploy-vite`。

目前進度：

- 新網站在 `web/`。`pages.yml` 改成 setup-node 讀 `.nvmrc` → `npm ci` → `npm run typecheck` → `npm test` → `npm run build` → 發布 `web/dist`。分支還沒合併，線上仍是舊頁；合併到 main 就換成新站上線。
- 等價里程碑（新站和舊頁一字不差、搜尋 90 個查詢結果相同、衍生表格和舊流程相同、轉換可逆）最後一次全部通過在 `1e40ac3`。之後這些拿舊頁當標準的檢查都退役了（2026-12-03 你決定「最快最一勞永逸」）：改 `content/` 不會再讓測試失敗，也不用重錄基準。
- 留下的檢查：`npm test`（`content/` 規則檢查、建置、深連結對應、剩下的基準格式）、`npm run typecheck`、`npm run accept`（A1 深連結、A3 儲存、A4 複製文字、A5 鍵盤、A6 版面、A7 減少動態、A8 noindex 與頁尾、A9、A10–A14；A1 的 id 與 A12 的資料都從 `content/` 推出來）。
- 合併前若因手機檢視要改程式，先在 `1e40ac3` 上確認等價測試仍過，再搬到分支最新的 commit（退役後已經沒有逐字比對可以抓）。

**介面重做（方向 F）已全站套上，`deploy-vite` 還沒合併。** 背景：2026-12-03 你看過原本的新站，判定結構不順、太像工具、太擠、配色字型都不對；你最常做的是「看現在該做什麼」「查關卡或模式」「排陣容」，主要在電腦看（寫在根目錄 `PRODUCT.md`）。從樣張 D（型錄延續）、E（星圖延續）定案 F：D 的大膽（金色英文大頁標、2px 金線分段、大號數字、圓形屬性色頭像環、金底表頭）＋E 的配色（深藍星空、金、星軌）；按鈕與目前項用淡金底細框，不用實心色塊。方向合約在 `.impeccable/surfaces/web-src-app-tsx.md`，樣張在 `design/demos`（`?d=f`）。

- 外框：≥1100 左側導覽（現在、我的、推進、日常與資源、對戰、入門；目前這章底下列本章條目）＋黏頂搜尋列；<1100 黏頂精簡列（品牌回首頁、搜尋、目錄抽屜）。第一次開到首頁「現在」。
- 三步改成每步一頁單欄；章節頁「這章用到誰」≥1280 在右欄。
- 你在這：深淵頁首「你在 70 層」、分段總表「你在這」、67–120 層速查星軌；主線頁首「你在 EP3 第 8 章」、EP3–6 速查星軌（打過實心、整章只有一個下一關發光；挑戰深淵、外傳不標）。進度取自 `content/mine/plan.json` 的 progress，改進度就改那裡；寫法改到讀不懂時 `npm test` 會失敗（`tests/floor-mark.test.mjs`）。哪章對哪個模式在 `web/src/guide/floorMark.ts` 的 `TRACK_DEFS`。
- 外框手寫的章節表（導覽分組、英文頁標）在 `web/src/shell/pageWords.ts`；新增章節要一起補，漏了 `npm test` 會失敗（`tests/page-tables.test.mjs`）。
- 全站只有 F 深色（2026-12-04 你決定不做淺色）：沒有深淺色選單，舊頁的 `e7-guide-theme` 不讀不寫，A3 只比對步驟與角色兩個 key。
- 搜尋結果的「我的」標籤改用章名（我的陣容、我的角色、角色配裝）。

**續點（2026-12-04）：** 只留深色（`aa50502`）。設計審查判「修完再上線」、架構審查判可合併，兩份的修正已做（`ec7a129`）：主線也標你在這、養成順序改星軌、手機三欄表格改兩行、手機首頁模式卡精簡、陣容卡等高、搜尋選取改淡金、導覽捲到目前頁、色票收斂、三欄死碼清掉。還沒做完的，照順序：
1. ~~設計審查~~、~~架構審查~~ 已做；程式碼審查（範圍 `git diff 38569ca..HEAD`）的修正見下一個 commit。
2. （同上）
3. ~~改寫 `DESIGN.md` 與 `.impeccable/design.json`~~ 已改成方向 F（只寫深色）；推導時發現的小不一致（金框粗細、hover 底色、頭像圓角混用等）列在 DESIGN.md「已知不一致」，不擋上線。
4. 你在電腦（和手機）看一次，沒問題就合併 `deploy-vite` 上線。看法：`npm run build` 再 `npm run preview -- --host`，開 `http://localhost:4179/e7-guide/`。

5.3「從複製文字還原勾選」照原計畫放階段 5，不提前（你 2026-12-03 決定）。Safari 的 7 天清除已查證屬實（計畫第 8 節）：iPhone Safari 裡連續 7 個有開 Safari 的日子沒點過這個網站，勾的角色會被清掉；加到主畫面的不受影響。

上線前補審（2026-12-04，`origin/main..38569ca`）留下的，排進下一輪：
- 搜尋結果對不對已經沒有自動檢查（舊基準退役後 A5 只測鍵盤）：補三類 vitest，期望值從 content 推——每個速查列的 key 搜尋第一筆是它自己、同義詞每個名字第一筆相同、結果數 ≤ 攻略 8／原文 5。
- 內容檢查讀的圖示還是凍結的 `build/assets/icons`（`tests/content-load.mjs:8`），`tests/web-build.test.mjs:45` 還要求和 `web/public` 一模一樣：新角色要用時得改 `build/`。改成讀 `web/public/assets/icons`、拿掉相同性測試。
- `derived.ts`（modeMatrix、farm、asia、teamStats）沒有單元測試，A12 的期望值和網站同一支程式算；A4 複製文字還比舊頁錄的基準，改角色名會永久失敗。
- 首頁「下一步」和模式卡沒有出處連結（養成順序頁有）。
- pages.yml：可拆成 build／deploy 兩個 job 並 `persist-credentials: false`；actions 升到新大版本。

之後的小問題（不擋上線）：瀏覽器封鎖儲存時步驟勾選不提示（`web/src/shell/progress.ts:15-19`，角色勾選會提示）；每隻有＊的配裝段落重複的＊說明被包在 data-chrome 裡（`web/src/steps/gear/index.tsx:209`）；`ch-wardrobe` 開頭說明不在 A12 檢查範圍；打法展開動畫與重排彈簧屬於 5.1，提前做了，要在 DESIGN.md 記成刻意；`theme.ts:32` 每次 render 重新訂閱；render 中寫 ref（`nav.tsx:125`、`SearchPanel.tsx:139`）；勾選框都叫「標記完成」（舊頁相同）。

- 樣張選 C，四點修改已套上，設計規格在根目錄 `DESIGN.md`。樣張開法：`npm --prefix design/demos ci` 後 `npm --prefix design/demos run demo`（port 5178，網址加 `?d=c`）。
- 手機設計寬度：440px（你的手機實測）。驗收 A6 用 440px，另跑 375px 當較窄手機的保險。
- 驗收可以分開埠同時跑：設 `E7_ACCEPT_PORT`（建置輸出、埠、結果資料夾都分開）。注意 WebKit 禁用某些埠（例如 4190），截圖會整片空白。
- 新電腦（例如家裡那台）第一次：`npm ci`，再 `npx playwright install chromium webkit`。Node 版本鎖 26（`.nvmrc`、`package.json` engines、CI 的 setup-node 讀 `.nvmrc`）。
- 階段 3 留下的事：
  - 數字字型改成靜態字重，是因為 Playwright 的 Windows WebKit 畫可變字型會變細線；真的 iPhone Safari 在階段 4 你看的時候順便確認。
  - 單一 JS 檔 1.27 MB（gzip 370 KB），其中約 580 KB 是內嵌的 `content/`。要瘦身就把內容改成另外載入的 JSON（不算拆程式塊），另外把 cmdk 帶進來但沒用到的 Radix dialog 換掉約省 34 KB。都留到階段 5 之後。
- 在家裡那台查：巴哈兩篇（`snA=14583` 旁觀者和英的鞋子與註記、`snA=12870` 灰光森林的伊賽麗亞的項鍊與戒指）這台連不上，主屬性先標＊（頁面寫「＊原文沒寫是 % 還是固定值」，對這 4 格其實是「沒查到」）。查到原文後直接改 `content/mine/gear.json`。
- Python 註解（`c2013`、反擊套裝的理由，`gear_data.py`、`plan_data.py` 的出處說明）沒有轉進 `content/`；要查原因看 `build/` 的原檔（階段 6 刪之前）。
- Node 26.3.0 的 `localStorage`：node 環境的測試不需要 shim（實測有 setter、直接賦值會生效）。

## 引用比對規則（階段 0 查證）

5 段曾對不上原文的關卡引用（`stage-A2-29`、`stage-A4-48`、`stage-A4-53`、`stage-A4-60`、`stage-A4-64`）都只是開頭多一行關卡標籤（`6-4-6`、`挑戰1` 這類），原文庫沒收那一行；推測是擷取原文時漏掉了 6 字以下的段落。頁面顯示前，`build/content/build.py:80` 的 `STAGE_DUP` 已把標籤去掉，讀者看到的作者文字都是原文。

比對規則：先去掉開頭的關卡標籤（同 `STAGE_DUP`），再去除空白、把同一網址的段落接起來做子字串比對。這樣 343 段全部對得上，不需要例外清單。

待修（內容修正：上線後直接改 `content/`）：

- 關卡表顯示「＊水城主：後二人是為了解成就」，原文是 `暗槍+拉斯+暗水奶+水城主(後二人是為了解成就)auto`（`raw-A4-45`）：「後二人」指暗水奶和水城主，頁面只掛在水城主一隻。原因：`split_member`（`build/content/build.py:98-101`）把每隻名字後面的括號當成那一隻的註記，再由 `:144-146` 組成「＊名字：註記」。

許願（2026-12-03）：

- **神器滑過顯示資訊**（手機改成點一下）：效果說明＋取得方式。官方 `build/data/official/artlist_zh-TW.json` 有 `info_text`（數值用 `@` 佔位，配 `level_list` 的 1 級／滿級數值）、星級、職業限制，效果可以做。取得方式官方資料沒有，要另找出處（例如 Game8 神器頁），查不到的不寫。預定放在階段 5.3（角色互動），資料可以先準備。
- **主屬性寫清楚 % 還是固定值**：已做（`5293d45`）。之後新增或改配裝照同一規則：攻擊力、生命力、防禦力逐格回原文，原文寫 % 標 `生命力%`、寫固定值標 `生命力（固定值）`、沒寫標 `生命力＊`，不自己補；速度、暴擊、效果命中／抵抗不標。原文存檔在本機（不在 repo）：社群來源在 `~/.claude/scratch/e7/mainstat/`，Game8 在 `~/.claude/scratch/e7/g8/`。

- **點角色頭像跳到該角色的配裝，並能返回原位**：跳過去後要有明顯的「返回」鈕回到剛才的捲動位置（手機不一定會用瀏覽器上一頁），也接上計畫刻意不同第 3 條（上一頁回到前一處）。目前有配裝區塊的只有 9 隻（`build/gear_data.py` 的 `GEAR`，執行時產生 `gear-<代碼>` 區塊）；沒有配裝的角色（例如殺手卡爾圖哈 `c2013`）頭像不做成可點，或改顯示簡短資訊，避免點了沒反應。預定放在階段 5.3，樣張先示範。**開工前先處理（架構審查 2026-12-04）：** 三步改成每步一頁後，從陣容跳配裝變成跨頁；上一頁回來時只還原捲動位置，隊伍卡「打法」的展開（`steps/teams/index.tsx` 的 useState）和速查群組的 `<details>` 都回到收起，頁高變了，捲動位置會落到別處；`nav.tsx` 的快照也沒記「從哪個元素出發」。要在 `nav.tsx` 一處解決，不要分散到各頁。

還沒確認：

- 騎士團戰進攻二的三隻（艾絲黛、寶劍伊賽麗亞、天秤之主）也都排在防守隊：艾絲黛和寶劍在防守二，天秤之主在防守一。遊戲如果不允許同一隻同時排防守和進攻，這隊要重拆。
- 中文標題字型子集要 pyftsubset 和 Noto Sans CJK TC Black；缺的話沿用 repo 裡已切好的字型，新標題用到沒切過的字會退回系統字型。遷移到 `web/` 時重新處理。
