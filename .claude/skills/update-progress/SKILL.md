---
name: update-progress
description: 從遊戲畫面更新攻略站的進度快照（content/mine/snapshot.json）。觸發語「更新進度」「看一下我的遊戲進度」「我推進了」。只改快照，首頁的誰還有空格、進度卡會自己算。
---

# 更新進度

目標：只改 `content/mine/snapshot.json`，`npm test` 就過。格式與三態規則看 `content/README.md`「進度快照」。

## 1. 截圖（代打工具在 `D:\Personal\Games\E7-bot`）

- 用 PowerShell 工具跑（Bash 會讓 `$PSScriptRoot` 變空）。遊戲要停在大廳；`auto.ps1` 在跑或不在大廳，腳本會自己停（`END:auto-running`／`END:notlobby`），不要硬點。遊戲在劇情或戰鬥畫面＝他正在玩，先問。
- 整條路線：`.\capture.ps1` → `runtime\snap\yyyyMMdd\`：`episode-*`（主線，從上次玩的章往後翻）、`battle-2`（深淵層數、挑戰深淵）、`hunt`、`milestone`、`heir`（繼承者之路，標題的數字）、`grid-*`（英雄清單，等級與 +N）。
- 裝備：讀完 `grid-*` 再拍詳情頁 `.\capture.ps1 -Detail '頁:x:y:代碼',…`。頁＝第幾張 grid（1＝最上面），x、y 是那張 grid 上的格子中心。要拍哪幾隻：`plan.json` 的 `plan` 全部（快照裡已有裝備、但這次可能換過的也要重拍）。
- 最後一行不是 `END:ok` 就停下來看 `runtime\cap-tmp.png`，不要重跑整條。
- 開頭就 `END:notlobby`：先截圖看畫面。停在英雄頁或選單多半是上一輪中斷留下的，用 `cu.ps1` 點左上返回（28,24）回大廳再跑；在劇情或戰鬥才問他。

## 2. 讀圖寫快照

- 以截圖上的標題名字為準，不信檔名（`-Detail` 偶爾點到旁邊那隻，錯的換座標重拍）；名字對代碼用 `content/heroes.json`。
- grid 上有 `heroes.json` 查不到的名字＝新角色，不能跳過（12/20 就漏過倪爾）：從官方 `wearing-status/hero-list?world_code=world_asia&lang_code=zh-TW&current_page=N` 抓代碼，`lang_code=en`／`ja` 取英日文名，大頭像抓 `static-pubcomm.onstove.com/event/live/epic7/guide/images/hero/<代碼>_s.png` 轉 `w112`、`webp`（64px）。新屬性要一併補 `ATTRS`、兩份 `ATTR_NAME`（`load.ts`、`search/corpus.ts`）、紋章、色票、DESIGN.md、測試裡的屬性對照（`grep -rn "'暗'" web/src tests` 找得到；參考 `75a2e7b`）。
- 三態：看到有＝true、看到空＝false、沒拍到＝不寫那欄。讀不清的數字寫 `null`，不要猜。
- 主線 `now`：最後一個有「準備戰鬥」可按、還沒全打完的章（`EP4 第 6 章`）。深淵 `now`：「進行狀況 第 N 層」。里程碑：已領的最後一階。
- 這次沒看的模式保留舊的 `now` 和 `date`；有看的 `date` 改成今天，快照的 `date` 也改今天。

## 3. 驗證與回報

- `npm test`、`npm run typecheck`、`npm run build`（PowerShell）。progress 規則若報「寫了 at 的節點都已經到了」，是進度推過所有節點：照攻略原文補下一個節點，不要改 at 遷就；遊戲裡後面真的沒有了（EP6 通關）才在快照該模式加 `done`。
- 回報：跟上次比變了什麼（進度、等級、裝備），首頁「誰還有空格」前五名。只做本機 commit；push 照 `rules/git-push.md`。
- 截圖用完列清單問要不要刪。
