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

- 畫面：React + Vite + TypeScript + Tailwind CSS + shadcn/ui + Motion，讓互動和動畫效果更精緻。
- 資料：Python 繼續產生內容、檢查出處，輸出 JSON 給前端。
- 「我的角色」勾選存在瀏覽器 localStorage，不做跨裝置同步。
- 部署：GitHub Pages。不再做成單一離線檔，圖片和字型改成獨立檔案。
- 原始資料（含作者原文）放在這個公開 repo。

## 待辦

遷移，依序做：

1. 正文、陣容、配裝、養成順序都改成由 Python 輸出 JSON；隊伍的隊名、打法、出處一起搬進資料檔，不再從 HTML 抓。DATA 只留一份（`index.orig.html` 內嵌的和 `data.json` 二選一）。
2. 建 `web/`（React），先做出和現在一樣的章節、搜尋、勾選，再加效果。Vite 的 `base` 要設成 `/e7-guide/`。localStorage 三個 key 都要沿用，已勾的東西才不會不見：`e7-guide-roster`（我的角色）、`e7-guide-done`（攻略步驟勾選）、`e7-guide-theme`（深淺色）。
3. Actions 改成建置 `web/` 後發布。
4. 刪掉 `build/source.html`、`build/content/build.py` 的 HTML 輸出和 `build/build.py` 的字串取代。

還沒確認：

- 騎士團戰進攻二的三隻（艾絲黛、寶劍伊賽麗亞、天秤之主）也都排在防守隊：艾絲黛和寶劍在防守二，天秤之主在防守一。遊戲如果不允許同一隻同時排防守和進攻，這隊要重拆。
- 中文標題字型子集要 pyftsubset 和 Noto Sans CJK TC Black；缺的話沿用 repo 裡已切好的字型，新標題用到沒切過的字會退回系統字型。遷移到 `web/` 時重新處理。
