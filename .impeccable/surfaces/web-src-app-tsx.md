---
version: 1
slug: "web-src-app-tsx"
primary_target: "web/src/App.tsx"
related_targets: []
---

# 攻略站主介面（web/）

Scope: 整個網站殼與首頁「現在」、章節頁（以深淵為代表）。Visitor mode: Operate（電腦為主，邊玩邊查）。
Task: 看現在該做什麼 → 查關卡或模式 → 排陣容；查單隻角色配裝是次要（PRODUCT.md）。
Approved demo: `design/demos` 的方向 F（`?d=f`、`&v=abyss`），2026-12-03 使用者定案。

## Direction contract

THESIS: 一個攻略站把「我現在在哪、下一步是什麼」放在第一屏；拒絕文件站式的章節目錄當首頁，也拒絕工具式的三欄工作區。

OWN-WORLD: 深藍夜空底（#0b1024，極淡金白星點）、金色（#e3c37b／#f0d79c）只用在頁標大字、分段金線、星軌與目前位置；屬性色給角色名與頭像環。大字用 Big Shoulders Display 800，中文標題用 E7 Display TC，內文微軟正黑。按鈕與目前項是淡金底＋細金框，不用實心色塊。

STORY: 打開就看到各模式推到哪與下一步清單，勾掉做完的；點模式卡或導覽進章節，章節頁標出「你在這」與下一關。

FIRST VIEWPORT: 左 244px 導覽（現在、陣容；推進／日常與資源／對戰／入門分組）。主區頂端搜尋列；80px 金色英文頁標（NOW）壓在中文標題旁，2px 金線收底；其下一排 6 張模式進度卡（深淵卡帶「看深淵怎麼打」）；再下左欄「下一步」星軌清單、右欄「這階段練誰」與「我的陣容」。

FORM: 使用者指定的融合方向（D 的 bold＋E 的配色），seed: none (pinned) — 「d的bold感覺我喜歡 但整體的配色確實e比較好」「d的cta按鈕那個配比好像會比較不順眼」「now字有點太大了可以縮小一點」。招牌：星軌（有先後的清單串在金線上：做完實心、目前發光、未到空心）。

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
