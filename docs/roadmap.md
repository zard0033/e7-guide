# 現況、決定與待辦

## 建置鏈（現況）

```
content/（JSON，正本）
   └─→ web/（Vite＋React＋TypeScript）：npm run build 時用 web/src/content/validate.ts 檢查，有問題就失敗
         └─→ web/dist/ ── GitHub Actions（.github/workflows/pages.yml）發布到 Pages
```

改內容：直接改 `content/` 的 JSON（格式見 `content/README.md`），`npm test` 跑規則檢查，`npm run dev` 看畫面。改了什麼看 `content/` 的 git diff。

舊流程（`build/`、根目錄 `index.html`、`tools/convert.py`、`tools/roundtrip.py`、`tools/e7blocks.py`、`tools/oldpipe.py`、`tools/record-baseline.mjs`）在階段 6（2026-12-14）刪除，原檔在 git 歷史 `bbf9cd2` 以前。留下的工具：`tools/fetch_official.py`（官方穿戴統計寫進 `content/official/`，套裝與神器的日文名稱表寫進 `tools/official-names/`）、`tools/subset_font.py`（重切中文標題字型，要 fonttools、brotli 和 Noto Sans CJK TC Black）。

## 技術棧（2026-12-03 決定）

- 畫面：React + Vite + TypeScript + Tailwind CSS + shadcn/ui（Base UI 版）+ Motion，讓互動和動畫效果更精緻。shadcn/ui 只用互動骨架，外觀依遊戲攻略調性重畫，不沿用其他專案。
- 調性：貼近遊戲本身＋精緻攻略站，屬性色必備；素材自己畫，不照抄遊戲介面。
- （2026-12-03 起被方向 F 取代，見「維護時要知道的」）樣張選 C（重想版，`design/demos/` 的 `?d=c`）：照「我有誰 → 能配什麼 → 怎麼穿」排，攻略頁依「我的角色」把沒有的角色標出來，並列出這章用到誰、上場幾關。A（遊戲感重、每張卡都有金框）和 B（像文件網站、角色清單沒串進攻略）沒選。C 再加四點：沒有的角色只灰頭像、名字照常顯示；章節標題借 A 的金色，其他地方不加框；攻略頁加章節選單；手機記住上次停的分頁。
- 資料：用 Python 把現有內容**一次**轉成 JSON，之後直接改 JSON；建置只用 Node。抓官方資料、切字型的小工具仍可用 Python，只在本機跑。
- 「我的角色」勾選存在瀏覽器 localStorage，不做跨裝置同步；不做離線（service worker）。
- 部署：GitHub Pages。不再做成單一離線檔，圖片和字型改成獨立檔案。
- 原始資料（含作者原文）放在這個公開 repo。

## 待辦

只留最重要的五件（Eason 2027-01-01）。正本是 `content/mine/plan.json` 的 `steps`，首頁「下一步」顯示的就是這份：

1. 刷裝備，先打奧格異界（諾托斯缺開戰鎧甲、鞋子）
2. 推深淵 105 → 120
3. 遊戲裡換上新的 PVP 隊（競技場防守、三隊進攻、騎士團進攻二）
4. 幫末日蘿菲配裝（騎士團多一隊打諾托斯）
5. 打外傳凱隆三章

要加新的一件，先拿掉一件。步驟標題就是勾選的 key，改標題那條的勾選會歸零。2027-01-01 以前的待辦、完成紀錄和各階段經過看這份檔案的 git 歷史（`73c45ec`）。

## 維護時要知道的

**更新進度**：說「更新進度」走 `update-progress` skill，只改 `content/mine/snapshot.json`。

- 里程碑（`progress.next`）每條有 `at`，「已到／再 N 階」由 `now` 算；推過最後一條時建置失敗，提醒補新節點。
- 會變錯的句子列在 `content/mine/expires.json`，進度或截圖日期一改，過期的句子讓建置失敗並列出來。
- 限時活動在 `content/chapters/ch-daily.json` 的 `events`，每列有截止日，最後一列到 2027-02-11。更新進度時順手刪掉過期的列，全過期就整條拿掉。

**對戰頁（`ch-matchup`）**：

- 騎士團戰查 E7GW 519 種防守。競技場沒有公開的四打四紀錄，先列打贏過的隊，再照 `content/mine/counters.json` 的對策排，規則多半沒實戰驗證；打過的結果補進 `records`（只收打贏的）。
- 截圖選對手只認圓形頭像、覺醒六星；競技場開打前那頁是立繪，認不了。遊戲換過頭像但官方圖沒更新的，裁一張放 `assets/icons/face/`，加進 `matchup/shot.ts` 的 `REDRAWN`。

**介面**：方向 F，只有深色，規格在 `DESIGN.md`；使用情境在 `PRODUCT.md`。

- 新增章節要補 `web/src/shell/pageWords.ts`，漏了 `npm test` 會失敗。
- 手機設計寬度 440px（實測），另跑 375px。
- 主線出新 Episode 時，速查群組加回 `ch-story.json`，並填進 `floorMark.ts` 的 `TRACK_DEFS`。
- 配裝主屬性逐格回原文：寫 % 標 `生命力%`、寫固定值標 `生命力（固定值）`、沒寫標 `生命力＊`，不自己補。
- 搜尋排序試過三種改法都變差（2026-12-07）。要再動，先做一份「查什麼該出什麼」的對照表。

**檢查**：`npm test`、`npm run typecheck`、`npm run build`；`npm run accept` 是畫面驗收（分開埠同時跑設 `E7_ACCEPT_PORT`；WebKit 禁用某些埠，例如 4190，截圖會整片空白）。

- 新電腦第一次：`npm ci`，再 `npx playwright install chromium webkit`。Node 版本鎖 26。
- 新標題用到沒切過的字會退回系統字型；重切用 `tools/subset_font.py`，要 Noto Sans CJK TC Black。
- 沒有人引用的舊條目列在 `entries.json` 的 `dropped`，資料留著給作者出場統計用。

## 引用比對規則（階段 0 查證）

5 段曾對不上原文的關卡引用（`stage-A2-29`、`stage-A4-48`、`stage-A4-53`、`stage-A4-60`、`stage-A4-64`）都只是開頭多一行關卡標籤（`6-4-6`、`挑戰1` 這類），原文庫沒收那一行；推測是擷取原文時漏掉了 6 字以下的段落。頁面顯示前，`build/content/build.py:80` 的 `STAGE_DUP` 已把標籤去掉，讀者看到的作者文字都是原文。

比對規則：先去掉開頭的關卡標籤（同 `STAGE_DUP`），再去除空白、把同一網址的段落接起來做子字串比對。這樣 343 段全部對得上，不需要例外清單。
