# 現況、決定與待辦

## 建置鏈（現況）

```
build/content/build.py   正文產生器（c_*.py、content.py、h.py）
                         ＋ index.orig.html、data.json、extra.css、app.js、roster.js、official/
   └─→ build/source.html（產物，但有 commit 進 repo）
build/build.py           讀 source.html 用字串取代改版，再加上陣容、配裝、養成順序
   └─→ index.html（GitHub Pages 只發布這個檔）
```

頁面上的條目、原文、名詞對照來自 `index.orig.html` 裡內嵌的 DATA；`data.json` 是同一份資料的副本，只有關卡挑選和陣容引文從它讀。兩份目前相同，改的話要一起改。

改正文要兩步都跑，`source.html` 才不會和正文產生器脫節。在 repo 根目錄執行：

```
python build/content/build.py build/source.html
python build/build.py
```

換陣容目前要動這些地方：

- `build/gear_data.py` 的 `TEAMS`（成員）。
- `build/content/c_roster.py` 的隊伍卡（隊名、打法、出處）。`build/build.py` 用 regex 把卡片抓出來，**照順序**配給 `TEAMS`，只檢查數量：兩邊順序不一致不會報錯，隊伍會配到別隊的文字。
- 新成員要有 `build/assets/icons/w112/<角色代碼>.webp` 大頭像，缺了建置會中止；目前沒有抓這張圖的腳本。
- `build/build.py` 裡還寫死兩處：模式對照表跳過 `c2013`（殺手卡爾圖哈，還沒有），以及逐字取代 `c_roster.py` 裡「柯柯、木飛盾…」那一條。改到這兩處要一起改。

## 技術棧（2026-12-03 決定）

- 畫面：React + Vite + TypeScript + Tailwind CSS + shadcn/ui（Base UI 版）+ Motion，讓互動和動畫效果更精緻。shadcn/ui 只用互動骨架，外觀依遊戲攻略調性重畫，不沿用其他專案。
- 調性：貼近遊戲本身＋精緻攻略站，屬性色必備；素材自己畫，不照抄遊戲介面。
- 樣張選 C（重想版，`design/demos/` 的 `?d=c`）：照「我有誰 → 能配什麼 → 怎麼穿」排，攻略頁依「我的角色」把沒有的角色標出來，並列出這章用到誰、上場幾關。A（遊戲感重、每張卡都有金框）和 B（像文件網站、角色清單沒串進攻略）沒選。C 再加四點：沒有的角色只灰頭像、名字照常顯示；章節標題借 A 的金色，其他地方不加框；攻略頁加章節選單；手機記住上次停的分頁。
- 資料：用 Python 把現有內容**一次**轉成 JSON，之後直接改 JSON；建置只用 Node。抓官方資料、切字型的小工具仍可用 Python，只在本機跑。
- 「我的角色」勾選存在瀏覽器 localStorage，不做跨裝置同步；不做離線（service worker）。
- 部署：GitHub Pages。不再做成單一離線檔，圖片和字型改成獨立檔案。
- 原始資料（含作者原文）放在這個公開 repo。

## 待辦

遷移照 [`docs/plan-react-migration.md`](plan-react-migration.md) 做。已核准階段 0–3；階段 3 依樣張 C 修訂（「我的」三頁比資料、第一次開到能配什麼、記住上次分頁）；階段 4 切換部署要另外核准。

目前進度：階段 0–2 完成並已 push。主屬性 % 與固定值的內容修正已上線。階段 3 完成（`4e9e76a` 起）：新網站在 `web/`（`npm run dev`／`npm run build`），驗收 `npm run accept`（Playwright，A1–A14）537 項全過；攻略 13 章與養成順序的文字和舊頁一字不差，名詞對照多顯示 2 組（刻意不同 7），「我的」三頁比資料，搜尋 90 個基準查詢的結果與順序相同（索引從 `content/` 產生，見計畫 D7）。線上仍是舊頁（`pages.yml`、根目錄 `index.html`、`build/` 都沒動）。

**下一步：先補完下面「階段 4 核准前要做」，再請你核准階段 4**（換上線前你在電腦和手機各看一次）。

階段 4 核准前要做（2026-12-03 push 前 review 查出，驗收有幾條綠燈但沒真的驗到）：

1. A6「1920＋捲軸」沒加上捲軸：初始化腳本在 `document.documentElement` 還是 null 時就執行而丟錯，headless Chromium 又帶 `--hide-scrollbars`。改成該情境加 `ignoreDefaultArgs: ['--hide-scrollbars']`、DOMContentLoaded 才插樣式，並斷言 `innerWidth - clientWidth === 15`（`tests/accept/a06-layout.accept.mjs:50-54`）。review 手動量過網站本身沒溢出。
2. A7 沒測到網站唯一的 Motion 動畫（勾角色後隊伍卡重排，`web/src/steps/teams/index.tsx:22,52`）：`getAnimations()` 看不到 Motion 的行內 transform。加一條：減少動態下勾角色，兩個畫格後沒有 `.tcard` 帶行內 transform。
3. A2 名詞對照的放行太寬：列進 allowed-diffs 後任何文字都會過。改成把 build.py 加的兩組（木飛盾、柯柯）去掉後要和基準相同（`tests/accept/a01-a02-ids.accept.mjs:40-44`）。
4. A5 鍵盤測試沒讀 `search.json` 的 keyboard 與 allowed-diffs，刪掉那筆放行也不會失敗；`:60` 的註解和基準相反（基準是 9 筆選到第 7 筆）。順便查 cmdk 用受控 `value` 能不能不預選，能的話就照舊頁、拿掉這筆放行；不能的話放行的依據改寫成 D7「cmdk 做不到」。
5. 計畫第 8 節「Safari 會清掉 7 天沒造訪網站的儲存」還沒查：查 WebKit 官方說明，決定 5.3「從複製文字還原勾選」要不要提前到上線前。
6. `DESIGN.md` 的「已知弱點」過時：漢字圖示、第一屏提示、40px 偏移已處理；怎麼穿列全部 9 隻、寬螢幕觸控目標 34–38px、屬性篩選 0.6 透明還沒處理，要寫明處置。

之後的小問題（不擋上線）：瀏覽器封鎖儲存時步驟勾選不提示（`web/src/shell/progress.ts:15-19`，角色勾選會提示）；每隻有＊的配裝段落重複的＊說明被包在 data-chrome 裡（`web/src/steps/gear/index.tsx:209`）；`ch-wardrobe` 開頭說明不在 A12 檢查範圍；打法展開動畫與重排彈簧屬於 5.1，提前做了，要在 DESIGN.md 記成刻意；`theme.ts:32` 每次 render 重新訂閱；render 中寫 ref（`nav.tsx:125`、`SearchPanel.tsx:139`）；步驟模式沒有 `<main>`；勾選框都叫「標記完成」（舊頁相同）。

- 樣張選 C，四點修改已套上，設計規格在根目錄 `DESIGN.md`。樣張開法：`npm --prefix design/demos ci` 後 `npm --prefix design/demos run demo`（port 5178，網址加 `?d=c`）。
- `npm run convert` 產生 `content/`（格式規格在 `content/README.md`）；`npm run roundtrip` 用 `content/` 重建 `build/source.html` 和 `index.html`，兩者都和 repo 逐位元相同。
- `npm test`（從 PowerShell 跑）：基準格式、`content/` 的 TS 檢查（`web/src/content/validate.ts`，取代舊建置的中止條件）、衍生表格和 `tests/baseline/derived.json` 逐筆相同（角色名裝飾 `heroTitles` 由驗收 A9 比）、重跑轉換＝已 commit 的 `content/`、基準的來源 commit 和目前的 `index.html` 相同。`npm run typecheck` 跑 `tsc`。
- 手機設計寬度：440px（你的手機實測）。驗收 A6 用 440px，另跑 375px 當較窄手機的保險。
- 驗收可以分開埠同時跑：設 `E7_ACCEPT_PORT`（建置輸出、埠、結果資料夾都分開）。注意 WebKit 禁用某些埠（例如 4190），截圖會整片空白。
- 階段 3 留下的事：
  - 數字字型改成靜態字重，是因為 Playwright 的 Windows WebKit 畫可變字型會變細線；真的 iPhone Safari 在階段 4 你看的時候順便確認。
  - 單一 JS 檔 1.27 MB（gzip 370 KB），其中約 580 KB 是內嵌的 `content/`。要瘦身就把內容改成另外載入的 JSON（不算拆程式塊），另外把 cmdk 帶進來但沒用到的 Radix dialog 換掉約省 34 KB。都留到階段 5 之後。
- 在家裡那台查：巴哈兩篇（`snA=14583` 旁觀者和英的鞋子與註記、`snA=12870` 灰光森林的伊賽麗亞的項鍊與戒指）這台連不上，主屬性先標＊（頁面寫「＊原文沒寫是 % 還是固定值」，對這 4 格其實是「沒查到」）。查到原文後改 `build/gear_data.py`，照第 4 節重建、轉換、重錄基準。

轉換沒帶進 `content/` 的東西（階段 2、3 要另外處理）：

- JS 裡的介面文字（勾選牆、`render.js`、`plan.js` 的標籤）和執行時才產生的 id（9 個 `gear-<代碼>`、8 個 `plan-*`），階段 3 照原檔搬；基準的 `ids.json` 會抓漏。
- Python 註解（`c2013`、反擊套裝的理由，`gear_data.py`、`plan_data.py` 的出處說明）沒有轉；要查原因看 `build/` 的原檔。

遷移期間（到階段 4 上線前）內容照舊改 `build/`，`content/` 的 JSON 由轉換程式產生、不手改（計畫第 4 節）。改了 `build/` 之後：兩步建置重建 `index.html`、`npm run convert`，先 commit，再在 repo 根目錄跑 `npm run baseline` 重錄基準（預設取最後一次改到 `index.html` 的 commit；`index.html` 有沒 commit 的改動會停下，可傳別的 commit），再 commit 基準。漏了重錄，`npm test` 會失敗。Node 版本鎖 26（`.nvmrc`、`package.json` engines），CI 那一處等階段 4 加。

- 新電腦（例如家裡那台）第一次：`npm ci`，再 `npx playwright install chromium webkit`。
- `meta.json` 會記 Chromium、WebKit 版本，瀏覽器升級後重錄，只有這兩個欄位變是正常的。
- Node 26.3.0 的 `localStorage`：node 環境的測試不需要 shim（實測有 setter、直接賦值會生效）；階段 3 加 DOM 測試環境時再驗一次。

## 引用比對規則（階段 0 查證）

5 段曾對不上原文的關卡引用（`stage-A2-29`、`stage-A4-48`、`stage-A4-53`、`stage-A4-60`、`stage-A4-64`）都只是開頭多一行關卡標籤（`6-4-6`、`挑戰1` 這類），原文庫沒收那一行；推測是擷取原文時漏掉了 6 字以下的段落。頁面顯示前，`build/content/build.py:80` 的 `STAGE_DUP` 已把標籤去掉，讀者看到的作者文字都是原文。

比對規則：先去掉開頭的關卡標籤（同 `STAGE_DUP`），再去除空白、把同一網址的段落接起來做子字串比對。這樣 343 段全部對得上，不需要例外清單。

待修（內容修正：照計畫第 4 節先改 `build/` 舊流程、再重錄基準；資料轉換本身只原樣照搬，不在轉換時修）：

- 關卡表顯示「＊水城主：後二人是為了解成就」，原文是 `暗槍+拉斯+暗水奶+水城主(後二人是為了解成就)auto`（`raw-A4-45`）：「後二人」指暗水奶和水城主，頁面只掛在水城主一隻。原因：`split_member`（`build/content/build.py:98-101`）把每隻名字後面的括號當成那一隻的註記，再由 `:144-146` 組成「＊名字：註記」。

許願（2026-12-03）：

- **神器滑過顯示資訊**（手機改成點一下）：效果說明＋取得方式。官方 `build/data/official/artlist_zh-TW.json` 有 `info_text`（數值用 `@` 佔位，配 `level_list` 的 1 級／滿級數值）、星級、職業限制，效果可以做。取得方式官方資料沒有，要另找出處（例如 Game8 神器頁），查不到的不寫。預定放在階段 5.3（角色互動），資料可以先準備。
- **主屬性寫清楚 % 還是固定值**：已做（`5293d45`）。之後新增或改配裝照同一規則：攻擊力、生命力、防禦力逐格回原文，原文寫 % 標 `生命力%`、寫固定值標 `生命力（固定值）`、沒寫標 `生命力＊`，不自己補；速度、暴擊、效果命中／抵抗不標。原文存檔在本機（不在 repo）：社群來源在 `~/.claude/scratch/e7/mainstat/`，Game8 在 `~/.claude/scratch/e7/g8/`。

- **點角色頭像跳到該角色的配裝，並能返回原位**：跳過去後要有明顯的「返回」鈕回到剛才的捲動位置（手機不一定會用瀏覽器上一頁），也接上計畫刻意不同第 3 條（上一頁回到前一處）。目前有配裝區塊的只有 9 隻（`build/gear_data.py` 的 `GEAR`，執行時產生 `gear-<代碼>` 區塊）；沒有配裝的角色（例如殺手卡爾圖哈 `c2013`）頭像不做成可點，或改顯示簡短資訊，避免點了沒反應。預定放在階段 5.3，樣張先示範。

還沒確認：

- 騎士團戰進攻二的三隻（艾絲黛、寶劍伊賽麗亞、天秤之主）也都排在防守隊：艾絲黛和寶劍在防守二，天秤之主在防守一。遊戲如果不允許同一隻同時排防守和進攻，這隊要重拆。
- 中文標題字型子集要 pyftsubset 和 Noto Sans CJK TC Black；缺的話沿用 repo 裡已切好的字型，新標題用到沒切過的字會退回系統字型。遷移到 `web/` 時重新處理。
