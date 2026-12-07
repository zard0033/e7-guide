# e7-guide React 遷移計畫

狀態：**已核准階段 0–3**（2026-12-03；階段 3 配合樣張 C 的修訂——第 2 節第 8、9 條、3.2、A2、A12–A14——已確認：「我的」三頁比資料、第一次開到能配什麼）｜critic 審過一輪後修訂｜基準的來源 commit 記在 `tests/baseline/meta.json`

## 1. 需求摘要

- 把「Python 產生單一 HTML」的攻略頁換成 React + Vite + TypeScript + Tailwind + shadcn/ui（Base UI 版）+ Motion，部署在 GitHub Pages `/e7-guide/`。
- 第一個里程碑是「等價」（定義見第 2 節）。之後依序加四種效果：轉場與進場、搜尋面板、角色互動、手機手勢。
- 調性：貼近遊戲本身＋精緻攻略站，屬性色必備。素材自己畫，不照抄遊戲介面。外觀不沿用 Tally，shadcn/ui 只拿互動骨架（鍵盤、焦點、開關），外觀重畫。
- 不做跨裝置同步，不做離線（service worker）。
- 內容由 Claude 編輯；出處與原文逐句對照的規矩不變。

## 2. 「等價」的定義

等價＝內容文字、行為、深連結、localStorage、搜尋結果、複製文字、衍生表格和現在一樣。比對的是文字與資料，**不比樣式**。

刻意不同的地方（編號供 `tests/baseline/allowed-diffs.json` 引用；文字差異只能引用 2–7，第 1 條不能拿來放行文字差異）：

1. 外觀與版面：照階段 1 選定的樣張。只影響樣式與元素位置。
2. 手機版面重新設計。現在 1080px 以下左欄仍佔畫面（`build/new.css:532,543`），手機目錄被拿掉（`build/build.py:244-245`）。
3. 上一頁：切換章節會留下歷史紀錄，按上一頁回到前一章；章節內跳轉仍用 replace。現在一律 `replaceState`，上一頁直接離開網站（`build/build.py:271`）。
4. 我的角色：認不得的角色代碼保留。現在下次存檔會被刪掉（`build/content/roster.js:18,56`）。
5. 不再是單一離線檔；圖片和字型改成獨立檔案。
6. 搜尋結果改在搜尋面板裡顯示，Esc 關閉面板。現在結果直接顯示在頁面上、Esc 清空（`build/content/app.js:201-241,282`）。範例詞移到面板的空白狀態（`app.js:301-307`）。
7. 名詞對照表顯示全部 64 組同義詞（D5 合併成一張表）。現在只顯示 62 組，少了木飛盾、柯柯，搜尋卻用 64 組。
8. 「我的」三頁依樣張 C 重排成「我有誰 → 能配什麼 → 怎麼穿」（`ch-roster`、`ch-teams`、`ch-wardrobe`，基準裡共 21 個 id）。現在的隊伍卡裡有每位成員的配裝摘要（`build/render.js:139-177`），C 的「能配什麼」只放成員，配裝集中在「怎麼穿」，不重複一份。這 21 個 id 不逐字比 textContent，改比資料（A12）；其餘 184 個 id 照 A2 逐字比。
9. 記住上次停的分頁：新 key `e7-guide-view`，存「我有誰／能配什麼／怎麼穿」其中一個，或「攻略」加當時的章節 id（下次開回那一章的開頭）；網址有合法的 `#id` 時以網址為準。第一次開（沒存過、沒有 `#id`）照舊開「能配什麼」（＝`ch-teams`，`build/build.py:288`）。現在不記。

第 8、9 條是比對範圍與行為的差異，不進 `allowed-diffs.json`（那裡只收 2–7 的文字差異）。

## 3. 決定（括號內是理由；審核時可改）

- **D1 內容來源（2026-12-03 你已選定）**：用 Python 一次轉成 JSON，之後直接改 JSON；建置和 CI 只有 Node。`docs/roadmap.md` 技術棧段原本寫「Python 繼續產生內容、輸出 JSON」，核准後一併改掉。沒選的選項：Python 留在每次建置裡產生 JSON。（原稿只有一份；建置只剩一種語言；出處檢查改用 TS 放進建置。抓官方資料、切字型的小工具仍可用 Python，只在本機偶爾跑。）
- **D2 內容格式**：條目是有型別的 JSON 區塊，對應現有小工具——`build/content/h.py` 的 12 個，加上 `stage_row`／`stages_html`（`build/content/build.py:112-162`）、`refs_html`／`web_html`（`:39-66`）、名詞對照（`:194-198`）、`c_modes.py:17` 與 `c_roster.py:20-22,95` 的自訂小工具。行內文字用白名單 HTML 子集（粗體、換行、站內 `#id` 連結、外部連結、隊伍、灰字），由解析器轉成 React 元件，白名單以外建置失敗。805 段作者原文是純文字，原樣存。其他選項：自訂行內語法、MDX。（條目內文本來就是這套 HTML，轉換不必重新編碼，逆向檢查最穩。）
- **D3 名字裝飾**：角色名加屬性色和小頭像、數字加粗、隊伍晶片頭像、缺角色標灰（`build/render.js:84-132,186-206,252-297`），由 React 元件在執行時處理，不寫進資料。
- **D4 衍生表格**：關卡出場統計（由正規式從關卡引文抽出，`build/content/c_team.py`）、官方通關統計表（`build/content/c_team_items.py:24-27`）、模式對照表與刷裝表（`build/build.py:210-222`）、亞服穿戴統計（`build/build.py:84-88`）改寫成 TS，建置時算出來，不凍結。關卡引文的解析結果連同引文 id 一起存，檢查時確認還對得上原文。（換陣容是最常做的事，凍結就會跟不上。）
- **D5 角色別名**：目前分散七處——`data.json` 31 組、`content.py` 31 組、`build/build.py:61-62`、兩份暱稱表（`build/content/build.py:231`、`build/build.py:55`）、`build/render.js:93`、`build/content/c_team.py:11-15`、`build/content/build.py:69-74`——合成一張表。
- **D6 路由**：沿用純 `#id`，不用 HashRouter 的 `#/`（會讓所有舊連結失效）。資產路徑一律從 `import.meta.env.BASE_URL` 組。
- **D7 搜尋**：MiniSearch（版本與參數對齊現在內嵌的那份：bm25 k=1.2、b=0.7）＋原樣移植的斷詞器、權重、0.2 截斷（`build/content/app.js:1-29,91-102,201-241`，截斷在 `:218`）。面板用 shadcn/ui Command（底層 cmdk），關掉它自帶的篩選；保留 `/` 快捷鍵；手機全螢幕。鍵盤行為以基準為準（含循環選取 `app.js:196`、沒選取時按 Enter `:287`）；cmdk 做不到的列進允許差異並註明。索引文字從 `content/` 產生，不讀畫面（2026-12-03 你選定：搜尋結果和現在一模一樣）：攻略條目照舊頁的 `textLines` 規則（`build/content/app.js:68-74`），「我的」隊伍卡與配裝照舊卡片的文字（`build/render.js:139-177` 等）產生，不受第 2 節第 8 條的新畫面影響；所以搜到的隊伍可能是因為成員的神器或套裝，而 C 的隊伍卡上不印這些。MiniSearch 版本：內嵌那份沒有版本字串，拿 npm 各版的 UMD 檔逐字比對，鎖定相同的那版。
- **D8 複製文字**：逐位元不變（`build/content/roster.js:12,66-79`）。（貼給 Claude 時靠開頭那行辨認。）
- **D9 離線**：不做 service worker。（iOS 主畫面 PWA 會卡在舊版的前例。）
- **D10 字型**：中文標題子集字型照樣 commit；CI 用 Node 檢查所有標題用字都在 `display_chars.txt`，缺字就失敗。切字型的程式（`build/build.py:134-164`）在階段 6 改成 `tools/subset_font.py` 保留，字型路徑改用環境變數（現在寫死本機路徑，`build/build.py:25-26`）。

## 4. 遷移期間的內容修改

從階段 2 開始到階段 4 上線前，**舊流程仍是正本**：

- 你貼新清單或要改內容時，照舊改 `build/`（舊網站照常更新、照常部署）。
- `content/` 的 JSON 一律由 `tools/convert.py` 產生，不手改；`npm test` 檢查「重跑轉換的結果＝已 commit 的 `content/`」，不一致就失敗（本機跑，見 2.6）。
- 每次改了舊流程，重跑 `npm run baseline` 更新基準（基準檔記錄來源 commit）。
- 階段 4 上線那一刻起，JSON 變成正本，舊流程凍結不再修改，階段 6 刪除。
- 上線時（2026-12-03 你決定）同時退役拿舊頁或舊流程當標準的檢查：重跑轉換、逆向檢查、A2 逐字比對、A5 語料與查詢結果、衍生表格與角色名裝飾比基準。最後一次全過在 `1e40ac3`；之後改 `content/` 只受 `validate.ts` 規則與行為驗收約束，改了什麼看 git diff。`convert`、`roundtrip`、`baseline` 三個 npm 指令一併拿掉（`convert` 會用 `build/` 蓋掉 JSON）。

## 5. 階段與步驟

【你決定】＝要你拍板才往下走的關卡。

### 階段 0：準備與記錄基準（不改網站）

- 0.0 Node 工作區：repo 根目錄一個 `package.json`（網站放 `web/`，測試 `tests/`，工具 `tools/`）；Node 版本鎖在 `.nvmrc`、`engines`、CI 三處；commit lockfile；裝 Playwright（Chromium、WebKit）、vitest、zod。確認 Node 26 跑 vitest 是否需要 localStorage shim。
- 0.1 文字基準：只取 `section.chapter` 底下有 id 的元素，在空的 localStorage 下取正規化空白後的 textContent（不用 innerText，因為非目前章節是 `display:none`，`build/new.css:145`）。要排除的介面元素列在 `tests/baseline/chrome-selectors.json`。→ `tests/baseline/ids.json`
- 0.2 搜尋基準：匯出搜尋索引的文件集合（`docs`），以及固定查詢的**完整結果清單（含順序）**。查詢集合：6 個範例詞（`build/content/content.py:14`）、64 組同義詞每組第一個詞、10 個關卡編號（如 `3-4-9`、`深淵92`）、10 個英文角色名。（每種搜尋功能都碰得到。）另錄鍵盤行為：循環選取、沒選取時按 Enter、Esc。→ `tests/baseline/search.json`
- 0.3 複製文字基準：固定角色清單和日期，在 Chromium 和 WebKit 各錄一份（排序用 `Intl.Collator`，`roster.js:9,12`）。→ `tests/baseline/copy.*.txt`
- 0.4 三個 localStorage key（`e7-guide-theme`、`e7-guide-done`、`e7-guide-roster`）的樣本值。
- 0.5 衍生資料基準：角色名的 `title` 屬性（每個名字對到哪隻角色）、`MINE` 的模式對照表／刷裝表／亞服統計、`STATS`、`OFFICIAL_TABLE`。→ `tests/baseline/derived.json`
- 0.6 查 5 段對不上原文的引用。比對規則：去除空白、同一網址的段落接起來後做子字串比對（不這樣處理有 51 段比不上）。5 段是 `stage-A2-29`、`stage-A4-48`、`stage-A4-53`、`stage-A4-60`、`stage-A4-64`。逐段對原文，判定是改寫、截斷還是錯誤，結果寫進 roadmap；不預先放行。
- 0.7 建 `tests/baseline/allowed-diffs.json`（空），之後每一筆都要引用第 2 節的編號。

產出：`tests/baseline/` 與 `npm run baseline` 記錄腳本。

### 階段 1：樣張【你決定】（和階段 2 同時進行）

- 1.1 樣張用 Vite＋React 做成一頁，用切換鈕比較 3 個方向，才能真的展示 Command 面板和 Motion 動畫。放 `design/demos/`，在 repo 根目錄 `npm --prefix design/demos run demo` 在本機開（已帶 `--host`），同一個網路的手機也能看。全部用真實內容：一個攻略章節、一張隊伍卡、角色勾選牆、搜尋面板、帶屬性色的角色名。
  - A 貼近遊戲本身：動漫奇幻、邊框光效、星級發光。
  - B 精緻攻略站：深色、角色卡為主、好查。
  - C 重想版：從「你怎麼查攻略」出發重排（例如：我有誰→能配什麼隊→怎麼穿），調性仍是遊戲攻略。C 只改呈現和導覽，資料結構不變；需要的新關聯（角色→隊伍→配裝）在 TS 端算。
  - 三個都有屬性色、深淺色、手機版。方向由 impeccable（new-work／shape）產出；hallmark 要你點名才會用，想要它也出一版就說。
- 1.2 動態示範：每個方向至少一段轉場和一個卡片展開。緩動與時長依 emil-design-eng，手勢依 apple-design。
- 1.3 樣張角落顯示 `innerWidth`，你用手機開時順便告訴我數字，作為之後手機寬度的驗收值（取代 390px 假設）。
- 1.4 驗證：桌機寬（另跑一次右側多 15px 捲軸的版本）和手機寬都截圖檢查；中文不用斜體。
- 1.5 你選定後，用 impeccable document 寫 `DESIGN.md`（色票、字型、間距、動態規則）。

### 階段 2：資料轉換

- 2.1 寫 `tools/convert.py`。輸入：
  - `build/content/h.py` 的小工具改成輸出區塊 JSON（D2 列的全部小工具），執行 `build/content/c_*.py`、`content.py`
  - `build/gear_data.py`、`build/plan_data.py`
  - 寫在 `build/build.py` 裡的內容：章節開頭說明（`:118-127`）、陣容說明重組（`:109-116`）、柯柯那一條（`:106-108`）、網頁標題（`:132`）、搜尋框提示（`:175`）、頁尾致謝（`:308-310`）
  - DATA：`build/content/index.orig.html:2307` 內嵌那份和 `data.json` 已確認相同，只留一份
  隊伍卡的隊名、打法、出處直接寫進隊伍資料，不再用 regex 照順序配對（`build/build.py:90-108`）。輸出 UTF-8、`ensure_ascii=False`、`\n` 換行。
- 2.2 產出 `content/`：`chapters/*.json`、`entries.json`（167 個原條目，含引文、網路出處、附圖連結）、`raw.json`（805 段）、`aliases.json`（D5）、`heroes.json`、`sources.json`、`site.json`（標題、搜尋提示、頁尾）、`mine/teams.json`、`mine/gear.json`、`mine/plan.json`、`official/`（原始 API JSON）。
- 2.3 TS 版檢查（zod＋自寫規則），取代現在的建置中止條件：
  - 每個原條目都被引用或列在刪除清單、關卡不重複（`build/content/build.py:19-32`）
  - 角色欄位正確、名稱不重複（`build/content/build.py:225-230`）
  - 暱稱不衝突（`build/build.py:58-59`）
  - 大頭像存在（`build/build.py:75-76`）、圖示正確（`build/build.py:193-209`）
  - 行內 HTML 只用白名單
  - 引用照 0.6 查證後的規則是原文子字串：先去掉開頭關卡標籤（同 `STAGE_DUP`，`build/content/build.py:80`），再去空白、同網址段落接起來比對；343 段全部對得上，不設例外（結論見 `docs/roadmap.md`「引用比對規則」）
- 2.4 衍生表格的 TS 版（D4），輸出和 `tests/baseline/derived.json` 逐筆相同。
- 2.5 逆向檢查：用 JSON 重新渲染出每個條目的 HTML，和舊產生器的輸出逐條相同；再餵回舊流程，重建的 `build/source.html` 和現有的逐位元相同。（證明轉換沒漏東西，不必等網站做好。）
- 2.6 `npm test` 加上第 4 節的「重跑轉換＝已 commit 的 `content/`」檢查（會呼叫 Python）。遷移期間這個檢查只在本機跑，`pages.yml` 到階段 4 前不動，維持 D1「CI 只用 Node」。
- 轉換程式與逆向檢查不得改動 `build/` 和根目錄 `index.html`：兩支舊建置程式執行或被 import 時會寫檔（`build/content/build.py` 沒給參數時寫 `index.new.html`，`build/build.py` 直接覆寫 `index.html`），輸出一律導到暫存資料夾，結束後 `git status` 在這兩處要是乾淨的。
- 轉換只原樣照搬、不修內容；內容修正照第 4 節先改舊流程。

### 階段 3：等價版網站

- 3.1 建 `web/`：Vite（`base: '/e7-guide/'`）、React、TS、Tailwind、shadcn/ui（Base UI）、Motion。程式碼不拆延遲載入的塊。
- 3.2 導覽照樣張 C（`DESIGN.md`）：
  - 三步對章節：我有誰＝`ch-roster`、能配什麼＝`ch-teams`、怎麼穿＝`ch-wardrobe`。≥1100px 三欄並排，窄螢幕一次一步。其餘 15 章（13 章攻略、養成順序 `ch-plan`、名詞對照）在「攻略」模式一次顯示一章，用章節選單切換（≥1280px 左欄，以下是下拉）；選單的「我的」組點了切到對應的步驟。
  - 開啟順序：合法的 `#id` → 記住的分頁（第 2 節第 9 條）→ 能配什麼。
  - `#id`：切到它所在的步驟或章節、展開外層 details、捲到該處並閃一下；不合法的值忽略。
  - 上一頁（第 2 節第 3 條）：切換步驟、切換章節、從一步跳到另一步的連結（例如頭像跳 `#gear-<代碼>`）都留歷史紀錄；同一章內的跳轉用 replace。頭像跳配裝後的「返回」鈕留在 5.3，階段 3 只要上一頁回得去。
  - 本頁條目目錄與捲動定位（`build/content/app.js:150-188`、`build/build.py:247-258`）：章節選單在目前這章底下展開條目清單，捲動時標出目前的條目。
  - 章節進度條與目錄計數（3.4）放在章節選單每章那一列；步驟勾選框留在條目裡。
  - 「能配什麼」的隊伍卡顯示隊名、模式、副標、成員、打法、出處（打法、出處可收合）；陣容說明 `my-teams` 放在隊伍卡下面。「我有誰」上方是勾選牆（3.5 的全部功能），下方是 `roster` 條目的說明與原文。
  - 有 id 的元素裡，文字照舊頁的順序。C 另加的標示（可組／缺 N、還沒有、配裝小標、前、這章用到誰、章節編號給螢幕閱讀器的前綴）一律包在 `data-chrome` 底下或放在 id 元素外面；`tests/baseline/chrome-selectors.json` 加 `[data-chrome]`（舊頁沒有這個屬性，重錄後基準不變）。章節標題的文字是「編號＋章名」（例：`七深淵與挑戰深淵`），「・」這類分隔用 CSS 畫。
  - 收合的內容（打法、原文出處、關卡速查群組）收起時仍留在 DOM，不用條件渲染。
  - 沒有勾任何角色時（基準的狀態），隊伍卡照 `content/mine/teams.json` 的順序；依缺人數排序只在有勾選時做。
- 3.3 深淺色：`<head>` 內聯腳本在第一次繪製前套用（`index.html:9-12`）；選 auto 時刪 key（`app.js:321-329`）。
- 3.4 步驟勾選（17 個，`e7-guide-done`）、章節進度條與目錄計數（`app.js:105-127`）。
- 3.5 我的角色：屬性與星級篩選、名字搜尋、只看已勾、清除確認、複製預覽與備援（`roster.js:41-42,117-124`）、複製（D8）。剪貼簿在點擊處理裡直接呼叫，前面不 await；保留未知代碼。
- 3.6 陣容、配裝、養成順序三頁，加名字裝飾元件（D3）。
- 3.7 搜尋（D7）。索引範圍和現在相同：包含陣容、配裝、養成卡片，排除角色勾選牆（`build/content/c_roster.py:7`）。
- 3.8 頁尾版權與致謝、noindex、reduced-motion（Motion 跟隨系統的減少動態設定，寫法查 Motion 文件確認）。
- 3.9 392 張小頭像（共 937 KB）延遲載入並固定寬高；圖示、字型改成獨立檔案。
- 3.10 輸入框字級至少 16px（現在角色搜尋框 .95rem，`build/new.css:494`，iOS 聚焦會放大）；側欄高度不用 `100vh`（`build/new.css:69,132`）。

### 階段 4：切換部署【你決定】

- 4.1 改 `.github/workflows/pages.yml`：setup-node（鎖版）→ `npm ci` → 檢查與測試 → `vite build` → 上傳 `web/dist`。
- 4.2 在分支上做，本機用 `vite preview`（base `/e7-guide/`）跑完第 6 節全部驗收。
- 4.3 你在電腦和手機各看過一次，才合併到 main。從這一刻起 JSON 是正本（第 4 節）。

### 階段 5：效果（依序，各自一個小里程碑）

- 5.1 轉場與進場：章節切換、卡片展開、清單進場。impeccable animate＋emil-design-eng。（2026-12-07 完成，5.1–5.4 的做法記在 `docs/roadmap.md`「階段 5」。）
- 5.2 搜尋面板打磨：彈出方向、鍵盤手感、手機全螢幕。emil-design-eng。
- 5.3 角色互動：勾選回饋、篩選動畫、隊伍卡展開看配裝；另加「從複製文字還原勾選」（新功能，防手機清掉儲存）。emil-design-eng、impeccable delight。
- 5.4 手機手勢：側欄抽屜、左右滑切章節。先實測 Base UI Drawer 能否滑動關閉，不行改用 Motion 拖曳；排除和橫向捲動表格（`build/new.css:201`）、Safari 返回手勢的衝突。apple-design。

每項都要有 reduced-motion 替代。交付前跑 impeccable critique、web-design-guidelines（鍵盤、焦點、ARIA），色彩對比另外量。

### 階段 6：清理

刪 `build/source.html`、`build/content/`、`build/build.py`、舊 JS／CSS、根目錄 `index.html`；切字型程式改成 `tools/subset_font.py`（D10）；`build/fetch_official.py` 搬到 `tools/`；更新 `docs/roadmap.md`。

## 6. 驗收標準（等價里程碑）

這是上線前的等價里程碑，最後一次全過在 `1e40ac3`。上線起 A2 退役、A1 的 id 改從 `content/` 推出、A5 只比鍵盤行為、A9 拿掉逆向檢查與比基準的部分（見第 4 節）。

- A1 `ids.json` 的每個 id，開 `/e7-guide/#id` 都會顯示、捲到該處、外層展開。
- A2 新站的步驟和攻略章節不會同時掛在畫面上，所以逐一開 `/e7-guide/#id`（空的 localStorage）再取該元素，正規化與 chrome 排除同 0.1。第 2 節第 8 條以外的 184 個 id，文字和基準相同；差異只能出現在 `allowed-diffs.json`，且每筆引用第 2 節 2–7 的編號。
- A3 舊的三個 localStorage 值載入新站，勾選、角色、深淺色結果相同；寫入壞掉的 JSON 不會讓頁面掛掉。
- A4 固定角色清單和日期下，複製文字在 Chromium、WebKit 各自和基準逐位元相同。
- A5 搜尋索引的文件集合（984 筆）和 `tests/baseline/search.json` 的 corpus 逐筆相同；每個固定查詢的完整結果清單（id 與順序）和基準相同；鍵盤行為和基準相同，或列在允許差異。
- A6 Playwright WebKit 在 440px（1.3 量到的手機寬度）和 375px（較窄手機的保險）、Chromium 在 1280px 和 1920px（另加 15px 捲軸）：每一章、搜尋面板開啟、角色篩選開啟這幾種狀態都沒有橫向溢出；輸入框 ≥16px；沒有外部請求；沒有 404。
- A7 開 reduced motion，切章節、展開卡片後，`document.getAnimations()` 為空（Motion 的動畫是否都會出現在這裡，3.8 時先確認；不會的話改測元件的 reduced-motion 分支）。
- A8 noindex 和頁尾致謝都在。
- A9 TS 檢查全過；衍生表格和 `derived.json` 逐筆相同；2.5 逆向檢查通過。
- A10 先後開兩章，按上一頁回到前一章（刻意不同 3）。
- A11 角色清單含一個不存在的代碼，勾選另一隻存檔後，那個代碼仍在（刻意不同 4）。
- A12 「我的」三頁比資料（刻意不同 8）：每一隊的隊名、模式、副標、成員官方名、打法、出處，每隻配裝角色每套配裝的欄位、各來源主屬性、亞服統計，`my-teams`、`roster` 條目的文字，都在新頁上找得到（逐欄對 `content/mine/*.json` 和 `content/chapters/` 檢查，不比順序和版面）；21 個 id 都能用 `#id` 開到。
- A13 記住分頁（刻意不同 9）：切到「怎麼穿」後重新整理仍在「怎麼穿」；帶合法 `#id` 開啟時以 `#id` 為準；清空 localStorage 後開到「能配什麼」。
- A14 切換步驟後按上一頁回到前一步（刻意不同 3 延伸到步驟）。

## 7. 風險與對策

- 內容漏轉 → 2.5 逆向檢查＋A2 逐 id 比對。
- 轉換後舊流程又被改、上線時無聲遺失 → 第 4 節的規則＋2.6 的 `npm test` 檢查。
- 搜尋品質退步 → MiniSearch 版本與參數對齊、斷詞器原樣移植＋A5 比完整結果。
- 中文字型缺字 → D10 的 CI 檢查，切字型程式保留成工具。
- 手機流量 → 資產不再 base64。現況 gzip 後約 1.7 MB，扣掉圖片和字型約 166 KB（analyst 實測）；頭像延遲載入。
- 兩台電腦環境不同 → Node 鎖版；Python 只在轉換和本機小工具用，輸出格式固定；vitest 在 Git Bash 會出錯，從 PowerShell 跑。
- 刪掉 Python 產生器後回不去 → 階段 6 之前所有驗收都要過；git 歷史可還原。

## 8. 待驗證的假設

- Safari 會清掉 7 天沒造訪網站的儲存 → 已查（2026-12-03）：屬實，而且不限追蹤網站。WebKit 寫「ITP deletes all cookies created in JavaScript and all other script-writeable storage after 7 days of no user interaction with the website」（[Tracking Prevention](https://webkit.org/tracking-prevention/)「7-Day Cap on All Script-Writeable Storage」），天數算的是「seven days of Safari use」，不是日曆天（[Full Third-Party Cookie Blocking and More](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)）。「互動」是點、按、鍵盤輸入，捲動不算。加到主畫面的網頁 App 不受這條限制（同頁「Home Screen Web Application Domain Exempt From ITP」）。所以在 iPhone Safari 裡，連續 7 個有開 Safari 的日子沒點過這個網站，勾的角色會被清掉。5.3「從複製文字還原勾選」照原計畫放階段 5，不提前（你 2026-12-03 決定）。
- Pages 部署後舊分頁會因舊程式碼塊 404 → 3.1 決定不拆塊，所以目前不必驗；之後要拆再驗。
- shadcn/ui Command 預設會自己篩選、輸入框字級小於 16px → 3.7 實作時確認。
- Base UI Drawer 能否滑動關閉 → 已測（2026-12-07）：可以，`swipeDirection="left"` 加 `--drawer-swipe-movement-x`，A18 用 CDP 觸控驗過。
- Node 26 跑 vitest 需要 localStorage shim → 0.0 確認。
- 手機寬度 → 1.3 已實測：你的手機 `innerWidth` 是 440px（2026-12-03）。

## 9. 已知缺口

- 新角色沒有自動流程：`heroes.json`、`stats.json`、大頭像都沒有抓取腳本（`build/fetch_official.py:28-43` 只抓配裝統計）。遊戲出新角色要手動補。後續工作：寫抓取腳本。
- 騎士團戰同一隻角色能否同時排防守和進攻，規則未確認（見 roadmap）。

## 10. 執行方式

這次核准的範圍只到階段 0–2（準備與記錄基準、做樣張、資料轉換），停在「你選樣張」；之後的階段等你選完再核准。進度寫回 `docs/roadmap.md`。核准後本計畫放進 `docs/plan-react-migration.md`，和 roadmap 的 D1 修正一起 commit。

## 修訂紀錄

- 樣張選 C 後（2026-12-03）：第 2 節加第 8、9 條；3.2 改成 C 的導覽；A2 改成逐 id 開頁比對；加 A12–A14。起因：舊隊伍卡內含每位成員的配裝摘要，C 把配裝拆到「怎麼穿」，這部分逐字比對不可能過。

- critic 第一輪（APPROVE WITH CHANGES）：補基準定義與允許差異檔、遷移期間內容修改規則、Node 工作區提前到 0.0、逆向檢查 2.5、漏列的輸入與小工具、引用比對規則與 5 段名單、別名七處、驗收 A5–A7 具體化、A10／A11、假設各自的驗證步驟、字型工具保留、樣張改用 Vite 頁面；修正三處行號與「原文是 HTML」的錯誤說法。
