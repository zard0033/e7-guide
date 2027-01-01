---
name: e7-guide 原石鑄界
description: 第七史詩新手攻略。打開先看到「我現在在哪、下一步是什麼」，再進章節查關卡、排陣容、看配裝。
colors:
  ground: "#0b1024"
  rail-bg: "#080c1d"
  top-bg: "rgba(11, 16, 36, 0.92)"
  panel: "#121a3a"
  panel-2: "#1a2350"
  panel-3: "#222c5c"
  hover-bg: "#141c40"
  control-bg: "#10173a"
  line: "rgba(227, 195, 123, 0.2)"
  line-2: "rgba(227, 195, 123, 0.32)"
  ink: "#edeffa"
  ink-2: "#ccd2ee"
  muted: "#9ea6cc"
  rail-ink: "#dfe3f7"
  rail-mute: "#8790bb"
  gold: "#e3c37b"
  gold-ink: "#f0d79c"
  gold-wash: "rgba(227, 195, 123, 0.08)"
  gold-tint: "rgba(227, 195, 123, 0.14)"
  gold-tint-2: "rgba(227, 195, 123, 0.22)"
  gold-edge: "rgba(227, 195, 123, 0.5)"
  glow: "rgba(240, 210, 140, 0.6)"
  glow-soft: "rgba(240, 210, 140, 0.3)"
  star-core: "#fff5d8"
  ok: "#7fd49a"
  ok-bg: "rgba(127, 212, 154, 0.14)"
  miss: "#ffb08a"
  miss-bg: "rgba(255, 176, 138, 0.13)"
  scrim: "rgba(4, 7, 20, 0.66)"
  fire-tx: "#ff9078"
  ice-tx: "#84bcff"
  wind-tx: "#86d894"
  light-tx: "#f4d677"
  dark-tx: "#c9a8ff"
  aether-tx: "#d3d9e8"
  fire: "#e0533b"
  ice: "#3e86e8"
  wind: "#3fa154"
  light: "#e9b92f"
  dark: "#9461e0"
  aether: "#8590a8"
typography:
  page-word:
    fontFamily: "Big Shoulders Display, Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 800
    lineHeight: 0.82
    letterSpacing: "-0.01em"
  page-title:
    fontFamily: "E7 Display TC, Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 900
    lineHeight: 1.2
  brand:
    fontFamily: "Big Shoulders Display, Microsoft JhengHei UI, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "0.01em"
  step-number:
    fontFamily: "Big Shoulders Display, Microsoft JhengHei UI, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 0.9
    fontFeature: "tnum"
  headline:
    fontFamily: "Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 800
    lineHeight: 1.4
  title:
    fontFamily: "Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 800
    lineHeight: 1.4
  body:
    fontFamily: "Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    letterSpacing: "0.08em"
  numeral:
    fontFamily: "Big Shoulders Display, Microsoft JhengHei UI, Microsoft JhengHei, system-ui, sans-serif"
    fontWeight: 700
    letterSpacing: "0.01em"
    fontFeature: "tnum"
rounded:
  focus: "4px"
  card: "6px"
  block: "8px"
  control: "10px"
  plan-card: "14px"
  pill: "999px"
  round: "50%"
spacing:
  page-top: "34px"
  page-x: "40px"
  page-x-narrow: "16px"
  section: "40px"
  card-gap: "12px"
  card-pad: "14px 16px"
  inline: "10px"
  tight: "4px"
components:
  nav-item:
    textColor: "{colors.rail-ink}"
    rounded: "{rounded.block}"
    padding: "6px 10px"
    height: "36px"
  nav-item-hover:
    backgroundColor: "{colors.hover-bg}"
  nav-item-current:
    backgroundColor: "{colors.gold-tint}"
    textColor: "{colors.gold-ink}"
  button-gold:
    backgroundColor: "{colors.gold-tint}"
    textColor: "{colors.gold-ink}"
    rounded: "{rounded.control}"
    padding: "6px 12px"
  button-gold-hover:
    backgroundColor: "{colors.gold-tint-2}"
  button-control:
    backgroundColor: "{colors.control-bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "44px"
  search-field:
    backgroundColor: "{colors.control-bg}"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "44px"
  card:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-pad}"
  here-tag:
    backgroundColor: "{colors.gold-tint-2}"
    textColor: "{colors.gold-ink}"
    rounded: "{rounded.pill}"
    padding: "2px 9px"
  status-ok:
    backgroundColor: "{colors.ok-bg}"
    textColor: "{colors.ok}"
    rounded: "{rounded.pill}"
    padding: "1px 10px"
  status-miss:
    backgroundColor: "{colors.miss-bg}"
    textColor: "{colors.miss}"
    rounded: "{rounded.pill}"
    padding: "1px 10px"
  table-head:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ground}"
    padding: "8px 12px"
---

# Design System: e7-guide 原石鑄界

本檔描述 `deploy-vite` 分支上已經上線的「方向 F」：深藍夜空底、金色只做記號、星軌當招牌。規格從實作推導（`web/src/index.css` 的 `:root` 與各元件 CSS／TSX），方向合約 `.impeccable/surfaces/web-src-app-tsx.md`、`PRODUCT.md` 與樣張 `design/demos`（`?d=f`）只當背景；兩者不同時以實作為準，差異列在文末「和合約不同的地方」。

**只有深色。** 2026-12-04 使用者決定：沒有淺色主題、沒有深淺色選單，也不讀舊頁的 `e7-guide-theme`（`web/src/shell/Frame.tsx:3`）。`:root` 只有一套值並宣告 `color-scheme: dark`。改畫面時不要補淺色變體。

## Overview

**Creative North Star: "夜空裡的金色航線"**

攻略站的第一屏回答「我現在在哪、下一步是什麼」：首頁是各模式推到哪的進度卡，接著是一條串在金線上的「下一步」；章節頁標出「你在這」與「下一關」。介面像一張深藍夜空的星圖：底色幾乎不出聲，金色只出現在需要被看見的地方（頁標大字、分段金線、星軌、目前位置），角色的顏色交給六個屬性。

外框是左側導覽加黏頂搜尋列（≥1100px），窄螢幕換成精簡列加目錄抽屜。章節一次一章、三步（我的陣容／我的角色／角色配裝）每步一頁單欄，視窗是唯一的捲動者。密度中等偏高：面板靠深藍色階和 1px 淡金細線分層，不靠陰影；發光只給星軌的目前點與「你在這」標籤。

**Key Characteristics:**
- 只有深色：深藍四層底（ground → panel → panel-2 → panel-3）加極淡星點底紋。
- 金色是記號，不是裝飾：頁標大字、2px 分段金線、星軌、目前位置、表頭字。
- 目前項一律「淡金底＋細金框」，不用實心色塊。
- 星軌是招牌：有先後的清單都串成星軌，做完實心、目前發光、未到空心。
- 角色的顏色只來自屬性：名字用 `-tx`、頭像環用填色。
- 標題用 E7 Display TC（900），英文大字與數字用 Big Shoulders Display，內文用系統正黑體。

## Colors

深藍夜空中性底，一個金色家族當記號，六個屬性色給角色，加兩個狀態色。

### Primary：金（記號色）

- **金**（`gold`）：2px 分段金線（頁首底線、星軌與首頁右欄清單的頂線、名詞對照頂線）、星軌空心點的框與實心點的填色、星軌編號、章節進度條、隊伍卡的站位字、文字反白選取的底。對 ground 11.1:1。
- **亮金字**（`gold-ink`）：頁標英文大字、品牌字「E7 GUIDE」、章號、目前項的字、「你在這」字、首頁模式卡的進度數字、進度節點的「再 N 階」、焦點框。對 ground 13.38:1。
- **金的四段透明度**（同一個色相 `rgba(227,195,123,…)`，由淡到濃）：
  - `gold-wash`（0.08）：最淡的金底。表格「你在這」那一列、速查的「下一關」那一列、配裝提醒。
  - `gold-tint`（0.14）：目前項與淡金鈕的底。導覽目前頁、搜尋選取、按下的篩選鈕、主要鈕。
  - `gold-tint-2`（0.22）：淡金鈕 hover、「你在這」標籤底、星軌目前點的外圈。
  - `gold-edge`（0.5）：目前項與淡金鈕的細框、可點的模式卡外框。
- **光暈**：`glow`（0.6）給星軌目前點與速查下一關的光；`glow-soft`（0.3）給頁標大字的 `text-shadow` 和「你在這」標籤的柔光。
- **星芯**（`star-core`）：實心星點中間的亮芯、下一關那顆星的填色。

### Secondary：六屬性

每個屬性兩個角色，class `.el-fire` 等把它們設成 `--el-tx`／`--el-fill`，元件只讀這兩個變數。資料裡木屬性的值是 `wind`，token 也叫 `wind`，才能直接用屬性值組 class 名。

| 屬性 | 文字（`-tx`） | 填色（頭像環、用量條、表格點） |
| --- | --- | --- |
| 火 | `fire-tx` | `fire` |
| 水 | `ice-tx` | `ice` |
| 木 | `wind-tx` | `wind` |
| 光 | `light-tx` | `light` |
| 暗 | `dark-tx` | `dark` |
| 以太 | `aether-tx` | `aether` |

- **文字色**：角色名（晶片、內文角色名、這章用到誰、隊伍格位、配裝角色列、配裝方案名、首頁「這階段練誰」）。在 ground／panel／panel-2／panel-3 上 6.01–13.34:1。
- **填色**：只畫在非文字的地方：頭像外環（1.5–3px）、隊伍格位的 3px 色環、配裝用量條、模式對照表的點。

### Tertiary：可組／缺

- **可組**（`ok` 字配 `ok-bg` 底）與**缺 N**（`miss` 配 `miss-bg`）：狀態膠囊、「湊得齊」數字、導覽的章節完成數（`toc-p.is-done`）、「還沒有」小標、確認清除鈕。對 panel-3 以上都在 7.4:1 以上。
- **存不了勾選的警告字**（14px／700 `miss`，無底色）：「我有誰」的 `.who-msg.is-warn`、步驟進度列與星軌下的 `.save-warn`。

### Neutral

- **ground**：頁面底與內文區。上面疊五顆 1–1.5px 的金白星點（`body` 的 `radial-gradient`，420px 重複），只是底紋。
- **rail-bg**：左側導覽底，比 ground 再深一階；**top-bg**：黏頂列，ground 的 92% 不透明。
- **panel／panel-2／panel-3**：卡片與表格 → 次一層（缺人的隊伍卡、外部資料框、轉換期的優先序）→ 佔位與小膠囊底（頭像佔位、範例詞膠囊、進度條軌道）。
- **hover-bg**：導覽項 hover；**control-bg**：搜尋列與窄螢幕按鈕的底。
- **line／line-2**：金色 20%／32% 的細線。line 是分隔線與卡片外框，line-2 是輸入框與按鈕外框、未擁有頭像的 1px 環、連結底線。
- **ink／ink-2／muted**：主文字／內文段落／輔助說明。muted 在 panel-3 上仍有 5.55:1。
- **rail-ink／rail-mute**：只在左側導覽用的項目字與分組標題字（rail-mute 在 rail-bg 上 6.23:1）。
- **scrim**：抽屜與搜尋面板背後的遮罩。

### Named Rules

**金色是記號規則。** 金色只標「這裡是哪裡、這裡是下一步」：頁標大字、分段金線、星軌、目前位置、表頭字。內文強調、一般按鈕、卡片背景都不用金。

**目前項淡金規則。** 導覽目前頁、搜尋選取項、按下的篩選鈕、主要按鈕，一律 `gold-tint` 底加 1px（搜尋選取 1.5px）`gold-edge` 框，字用 `gold-ink`。不用實心金或實心 ink 色塊表示目前。

**屬性色只給角色。** 介面元件不借屬性色；屬性的 `-tx` 給名字，填色只畫在頭像環與資料圖形上。

## Typography

**Display Font:** E7 Display TC（Noto Sans CJK TC Black 的子集 woff2，900；後備 `--cjk`）
**Numeral／英文大字:** Big Shoulders Display（靜態 400／700／800，只載拉丁範圍，`tabular-nums`）
**Body Font:** Microsoft JhengHei UI → Microsoft JhengHei → PingFang TC → Noto Sans TC → Noto Sans CJK TC → system-ui

**Character:** 窄長、粗的英文大字給每頁一個金色的頁標，粗黑的中文標題壓在旁邊；內文是平實的系統正黑。數字一律用窄長字型，關數、層數、步驟編號一眼可讀。

Big Shoulders 不用可變字型：它的預設字重是 Thin，Playwright 的 WebKit（Windows）只套字寬不套字形，數字會畫成細線（`web/src/index.css:13-15`）。要 600 的地方（搜尋鈕的 `/`、快捷鍵）照字型比對規則落到 700。

E7 Display TC 是子集，所有用它顯示的字必須在子集內；`tests/display-font.test.mjs` 讀字型 cmap 比對。新增用 `.disp` 或 `--disp` 的文字時要跑測試。

### Hierarchy

- **頁標英文大字**（數字字型 800，56px，行高 0.82，字距 -0.01em；<1100px 44px）：每頁一個，`gold-ink` 加 `0 0 28px glow-soft` 柔光，`aria-hidden`。對照表在 `web/src/shell/pageWords.ts`（NOW、ABYSS、STORY、TEAMS…）。
- **頁標中文**（E7 Display TC 900，32px，行高 1.2；<1100px 24px）：和英文大字基線對齊、間距 18px；章號用 `gold-ink`。
- **品牌字**（數字字型 800，34px；窄螢幕黏頂列 26px）：「E7 GUIDE」，`gold-ink`，下面 13px muted 副標（窄螢幕隱藏）。
- **星軌編號**（數字字型 800，34px，兩位數補零 01、02…）：`gold`。
- **條目標題**（800，21px，行高 1.4）：章節裡每個條目的 h3，前面是星點勾選框。
- **小節標題**（800，18px）：首頁「各模式推到哪／下一步／先補誰的裝備」，右邊拉一條 1px line 到底；星軌步驟標題、隊伍名、模式卡同級。
- **群組標題**（800，17px）：速查群組、卡片小標。
- **內文**（400，16px，行高 1.75）：全站基準；星軌說明 15px、打法 15px、表格 14.5px、輔助 13–14px，最小 12px（膠囊、頭像名）；「前」字小標 11px。
- **標籤**（700，13px，字距 0.08em，`rail-mute`）：只用在左側導覽的分組標題（對戰／練角配裝／推關與日常／查資料）。
- **數字**（數字字型 700）：模式卡進度 24px（手機 21px）、速查關數 22px（手機 17px）、你在 N 層的 N 30px／800、表格列標題數字 17px、數值 16–17px。

### Named Rules

**頁標只當頁標規則。** 金色英文大字（`.page-word`）每頁一個、只在頁首；不拿來當小節標籤、卡片標頭或分組標題，也不縮小重複使用。

**中文不用斜體。** `i, em, cite, dfn, address, var` 全部扶正（`web/src/index.css:79`）；強調用粗細或顏色。

**輸入框字級至少 16px。** `max(16px, 1em)`（`web/src/index.css:98`），搜尋面板輸入框 17px，避免 iOS 聚焦放大。

## Layout

**斷點**（JS 的 `useMedia` 在 `web/src/shell/nav.tsx:127-128`；外框以 `.is-narrow` class 切換）。手機設計寬度 440px，375px 當保險：

- **≥1100px**：左側導覽 244px（`--rail-w`，黏住、整欄高、自己捲動）＋主區頂端黏頂搜尋列（`--top-h` 71px）。
- **<1100px**：黏頂精簡列（品牌回首頁、搜尋鈕、「目錄」鈕，同樣 71px），目錄開成從左滑出的抽屜，裡面是同一份導覽（`min(320px, 86vw)`）。頁標英文縮到 44px、中文 24px。
- **≤719px**：速查關卡列、隊伍格位、優先序卡、資源表改緊湊排法；搜尋面板全螢幕；首頁模式卡收掉「下一步」說明，只留模式名與進度，讓「下一步」進第一屏。
- **≤560px**：三欄以上的表格每列改兩行（見元件「表格」）。
- **≤400px**：隊伍格位頭像再縮到 58px。

**主區**：最大寬 1240px，內距 34px 40px 96px；窄螢幕 24px 16px 72px。首頁 1100–1279 左右內距 28px。

**首頁**：頁首 → 模式卡格（`auto-fit, minmax(150px, 1fr)`，<1100 兩欄）→「下一步」星軌 →「先補誰的裝備」格子（`minmax(240px, 1fr)`，一隻一格；只露養成順序「先補裝」的，其他有空格或沒練滿的收在下面一行）。

**間距節奏**：沒有 spacing 變數，以下是反覆出現的字面值。區塊間 40px（手機 28px），小節標題下 14px，卡片間 12–14px，卡片內距 14px 16px（緊湊 12px 14px），行內元素 10px，緊湊 4–6px。

**觸控目標**：窄螢幕的按鈕（`m-btn`）、搜尋框、我的角色的篩選與按鈕、「打法」展開鈕都是 44px。寬螢幕導覽項 36px（「現在」42px）。

**錨點**：`scroll-padding-top` 是黏頂列高加 16px，跳到條目不會被黏頂列蓋住。

## Elevation & Depth

平的，靠深藍色階分層：ground → panel → panel-2 → panel-3，卡片再加 1px `line` 外框。靜止的內容不打陰影。深度只有兩種例外：浮在內容上的層（搜尋面板）用陰影，表示「目前／下一步」的記號用金色光暈。

### Shadow Vocabulary

- **星軌目前點**（`0 0 0 4px gold-tint-2, 0 0 14px glow`；速查的下一關是 16px）：星軌上唯一發光的那顆。
- **你在這標籤**（`0 0 12px glow-soft`）：「你在這」「下一關」膠囊的柔光。
- **頁標柔光**（`text-shadow: 0 0 28px glow-soft`）：頁標英文大字。
- **目前項細框**（`inset 0 0 0 1px gold-edge`；搜尋選取 1.5px）：用 inset shadow 畫框，不改版面。
- **側滑面板**（`-30px 0 60px -30px rgba(0,0,0,0.6)`）：搜尋面板左緣。
- **頭像環**（`0 0 0 Npx el-fill`）：屬性色環，1.5–2px；配裝角色列與首頁練誰清單外面多一圈底色間隔（`0 0 0 3px panel, 0 0 0 5px el-fill`）。
- **跳轉閃框**（`inset 0 0 0 3px` 在 1200–1400ms 退成 0）：跳到條目時 ink 閃一下；跳到配裝角色列時改 `gold-ink`。

### Named Rules

**光只給目前規則。** 光暈只出現在「目前／下一關／你在這」與頁標；卡片、按鈕、hover 都不發光。

**靜止內容不打陰影。** 卡片靠色階與 1px 線分層，陰影只給搜尋面板。

## Shapes

圓角收斂、偏方：卡片 6–8px，輸入框與按鈕 10px，膠囊全圓。焦點框圓角 4px。

- **6px**：首頁模式卡、隊伍卡、配裝方案卡、配裝提醒。
- **8px**：導覽項、表格外框、步驟路線、章節卡片、收合區、速查群組。
- **10px**：按鈕（`m-btn`、淡金鈕、我的角色的按鈕）、搜尋列、搜尋面板輸入框與結果項、重點框。
- **14px**：養成順序頁的卡片（見「已知不一致」）。
- **全圓（999px）**：狀態膠囊、你在這標籤、「前」字小標、範例詞、標籤、等級膠囊、進度條。
- **圓形（50%）**：星點（勾選框與星軌點）、隊伍格位頭像、我的角色頭像、配裝角色列頭像、首頁頭像。

缺的角色用 1.5px muted 虛線環代替屬性色環（隊伍格位），或 1px line-2 實線環（其他頭像），形狀不變。

焦點一律 2px `gold-ink` 實線外框、外推 2px（`web/src/index.css:94`）。

## Components

### 外框與左側導覽

- **≥1100**：左欄 `rail-bg` 底、右邊 1px line。上方品牌（回首頁），接「現在」（42px、17px／700），再接分組（對戰、練角配裝、推關與日常；分組在 `web/src/shell/pageWords.ts` 的 `RAIL_GROUPS`，照什麼時候會打開分）。最後一組「查資料」是 `<details>`，平常收成一行，目前頁在裡面時自動打開、離開就收回。外面最多 10 項，新頁面先想放不放得進查資料。
- **項目**：36px 高、圓角 8、15px `rail-ink`；有進度的章右側掛 `n/總數`（數字字型 14px，做完轉 `ok`）。hover 換 `hover-bg`（只在可 hover 的裝置）。
- **目前頁**：`gold-tint` 底、`gold-ink` 字、800 粗、1px `gold-edge` inset 框。
- **本章條目**：目前那章底下展開條目清單（13px muted），捲動定位標成 `aria-current="location"`；目前條目 `gold-tint` 底加 `gold-ink` 字。
- **黏頂列**：`top-bg` 底、1px line 底線。寬螢幕是搜尋列（最寬 560px、44px 高、`control-bg` 底、line-2 框、放大鏡 + 提示字「問關卡、角色或模式，例如：深淵 101」+ `/` 鍵帽）。
- **<1100**：同一條黏頂列放品牌（26px）、搜尋鈕、「目錄」鈕（`m-btn`：44px、圓角 10、`control-bg`、line-2 框）。目錄是 Base UI Drawer 抽屜，從左滑入 260ms `--ease-out`，scrim 200ms 淡入；點了先關抽屜再前往。手指往左拖抽屜會跟著走、scrim 跟著變淡，放開時拖夠遠或甩得夠快就關（關的時間按甩動力道縮短，最長 200ms），不夠就彈回。
- **返回鈕**（`web/src/shell/BackButton.tsx`）：從內文連結、頭像、搜尋結果、首頁按鈕跳到別頁時才出現，按了等於瀏覽器上一頁，回到出發的那張卡片、原位置，展開過的「打法」與收合區照舊。寬螢幕放在搜尋列右邊，寫「← 回到{出發頁短名}」；窄螢幕在品牌右邊只寫「← 返回」，≤400px 只剩箭頭。樣式同 `m-btn`，不做動畫。從導覽、抽屜、左右滑切章不出現。
- **左右滑切章**（<1100 觸控，`web/src/shell/swipe.ts`）：在內文上往左滑到導覽順序的下一章、往右滑到上一章，首頁不算、頭尾不繞回。拖滿 80px 或快甩（≥0.5px/ms 且 ≥40px），橫向要大於直向兩倍。能橫捲的東西上（表格、角色列）、輸入框裡或輸入框有焦點、放大中、有選字、離螢幕左右邊 24px 內起手、抽屜／搜尋／神器說明開著時不切。沒有跟手的拖動畫面，切過去靠換頁進場。

### 頁首

首頁、章節、三步共用（`web/src/shell/PageHead.tsx`）：左邊金色英文大字 + 中文標題，右邊補充（例如「進度照你 2026-12-02 截圖」「你在 **70** 層」，數字 30px／800 `gold-ink`），下緣 2px `gold` 線，與內容間距 26px。

### 星軌（招牌）

有先後、可勾的清單都用它：首頁「下一步」、養成順序「接下來做什麼」（同一份 `plan.steps`、同一組勾選，`web/src/ui/StarSteps.tsx`），以及主線與深淵章節的關卡速查（`details.group.track`）。

- **線**：清單頂端 2px `gold` 線；左邊一條 1px 豎線（首頁星軌由 `gold` 漸到 line，速查是 line-2）。
- **點**：22px 圓（速查 12px），1.5px `gold` 框。
  - **做完**：實心 `gold` 加 `star-core` 亮芯；標題劃線，整步 50% 透明（速查只淡化關數，內文對比不動）。
  - **目前**：第一個沒做完的那步發光（`gold-tint-2` 外圈 + `glow`）；速查的下一關整列 `gold-wash` 底、關數 `gold-ink`、底下掛「下一關」標籤。
  - **未到**：空心（ground／panel 底）。
- **編號**：數字字型 34px／800 `gold`，01 起補零。
- **一章只有一個下一關**：主線與深淵的幾個速查群組照頁面順序一起算，第一個不低於目前進度的那關才是下一關（`web/src/guide/floorMark.ts:32-43`）。
- 章節條目的 h3 勾選框用同一種星點（空心 → 實心加亮芯），但不畫線。

### 你在這

- **標籤**：全圓膠囊 12px／800，`gold-tint-2` 底、`gold-ink` 字、`glow-soft` 柔光。文字是「你在這」（表格列）或「下一關」（速查）。
- **表格列**：深淵分段總表裡範圍包含目前層數的那一列，整列 `gold-wash` 底、列標題 `gold-ink`，標籤掛在列標題下。
- **頁首補充**：主線「你在 EP3 第 8 章」、深淵「你在 70 層」（`web/src/guide/here.tsx:9-12`）。

### 按鈕與目前項

- **淡金鈕**（首頁模式卡「看深淵怎麼打」、我的角色的主要鈕與按下的鈕）：`gold-tint` 底、1px `gold-edge` 框、`gold-ink` 字、800 粗、圓角 10；hover `gold-tint-2`。
- **一般鈕**（我的角色）：panel 底、1px line-2 框、ink 字、700；窄螢幕 44px、寬螢幕 38px。
- **危險鈕**（確認清除）：`miss-bg` 底、`miss` 字與框。
- **篩選鈕**（屬性紋章、星級）：沒按下 75% 透明、無底；按下 `gold-tint` 底加 1px `gold-edge` inset 框。
- **按下**：縮到 0.97（頭像 0.95）。
- **文字鈕**：「打法」是 muted 底線字（寬螢幕），窄螢幕改整列 44px ink 粗體。

### 首頁模式卡

panel 底、1px line、圓角 6，內距 12px 14px 14px。模式名 14px muted、進度數字 24px `gold-ink`、下一步說明 13px 三行截斷（手機隱藏）。能點進章節的卡外框改 `gold-edge`，底下掛淡金鈕。

### 卡片與內容塊

- **卡片**：panel 底、1px line 框；章節卡 8px，隊伍卡與配裝方案 6px。
- **先結論後細節**：條目先露標題和重點（`.tldr`，不加框、不顯示「重點」標籤），其餘內文、外部資料、原文出處收進「細節」（`details.fold`，15px／700 muted 一行字）。要多露幾塊，在 content 寫 `show`；`show: 0` 整條收起，標題自己是開關，連續幾條排成清單。新內容照這個做，不要把依據攤在第一層。跳到條目（搜尋、站內連結）時自動打開。
- **外部資料框**：panel-2 底、1px line、14.5px ink-2。
- **收合區與速查群組**：panel 底、1px line、圓角 8；打開後 summary 下加 1px line。

### 表格

外框 1px line、圓角 8、panel 底，橫向可捲。表頭 panel-2 底、`gold-ink` 字、13px／800、字距 0.04em。列間 1px line。數字欄與數字列標題用數字字型。

**手機兩行**（≤560px，三欄以上的表格加 `.stack`，`web/src/blocks/Blocks.tsx:137`）：每列改成兩行，第一行是列標題 6.5em ＋ 第二欄，第三欄起整寬排在下面，前面用 `data-h` 掛欄名（12.5px／700 muted）；表頭第三欄起隱藏。

### 這章用到誰

頁首下方一行收合（`details.cast.fold`），點開才列：36px 頭像（圓角 9、2px 屬性環）、屬性色名字、出現次數。沒有的角色頭像變灰。≤719 是橫向捲動列（每格 64px）。這章沒有隊伍就不畫。

### 隊伍卡

- 騎士團戰、競技場分兩區，各有 21px 小標；每區固定兩欄（<900px 一欄），同一排等高，「打法」貼齊卡底。panel 底、1px line、圓角 6；缺人的隊 panel-2 底。區內依缺人數重排。
- 卡頭：隊名 18px／800，缺人時右側才有「缺 N」膠囊；下一行寫什麼時候用（14px `ink-2`）。
- 格位：四格等寬，圓形頭像外 3px 屬性填色環（最大 72px，≤719 64px，≤400 58px）。頭像上方寫站位（13px／800 `gold-ink`：「前排」「最後面」，沒有依據的格留空），名字下面寫身上的速度（快照）。
- 出手順序：`teams.json` 有 `order` 的隊才有一行，不照速度推。打法一行一件事，用圓點不用編號。
- 可點的格位 hover panel-3、按下 0.97。
- **打法展開**：高度（`grid-template-rows` 0fr → 1fr）與透明度一起走 320ms `--ease-out`。

### 頭像的四種狀態

- **有**：彩色頭像加屬性色環。
- **沒有**：只有頭像變灰（`grayscale(1)`、`--lack-op` 0.45），環改 1px line-2（隊伍格位是 1.5px muted 虛線）。名字維持屬性色與粗細。
- **可點**（有配裝的角色）：名字加 1px 底線（目前色 45% 混透明）。
- **不可點**：純文字，不加底線、不加 hover。

### 角色晶片與內文角色名

晶片：24px 頭像（圓角 7、1.5px 屬性環）+ 15px／700 屬性色名字，不換行；沒有角色代碼的泛稱用 panel-3 空方塊、ink 名字。內文提到的角色名是屬性色粗字；表格每一格、以及每條內文裡第一次出現時，名字前放 24px 圓頭像（1.5px 屬性環），同一隻後面不再放；旁邊已經有那隻頭像的（隊伍卡、速查列、配裝段落）不放。名字不加底線（有配裝的 hover 才出底線）；沒有的角色改 `muted` 灰字，頭像維持彩色、環改 line-2（對手常是你沒有的，灰掉就認不出來）。

### 配裝角色列

頁首下面一排頭像選角色，下面一次只看一隻（同名的 `<details name="gear">`，沒開的不顯示但仍在 DOM）。各來源主屬性、亞服統計、作者穿法收在一行裡。每隻：panel 底、頂端 2px `gold` 線，76px 圓形頭像（3px panel 間隔 + 2px 屬性環），名字 24px／900 屬性色，下面紋章、星等（`gold`）、英文名。沒有的角色名字旁掛「還沒有」（`miss` 膠囊）。從頭像跳過來時整列閃一次 `gold-ink` 內框（1200ms）。

### 搜尋面板

`/` 或 Ctrl+K／⌘K 開啟。Base UI Dialog + cmdk。從觸發的地方往下展開：≥1100px 疊在頂列搜尋框上，輸入框落在原本假輸入框的位置（寬 640px）；720–1099px 貼右上角搜尋鈕（`min(560px, 100vw - 24px)`）。panel 底、1px line-2 框、圓角 12、下方陰影。展開是 clip-path 從輸入列往下揭開＋淡入，開 200ms、收 120ms `--ease-out`；**用鍵盤開關（`/`、Ctrl+K、Esc、Enter 前往）不做動畫**（`html[data-input="key"]`，`web/src/shell/inputMode.ts`）。≤719px 全螢幕、只淡入，輸入列與清單底部讓出安全區；手指捲結果時收起手機鍵盤。頂部 44px 輸入框（17px、panel-2 底、圓角 10）+「關閉」。群組標頭 Display 900 15px muted。結果項圓角 10，**選取項 `gold-tint` 底加 1.5px `gold-edge` 框**；圖示是 32px 頭像加右下 15px 紋章，關卡是數字字型的關數方塊。命中字 800 粗加 line-2 底線。

### 我有誰：貼上還原

勾選牆的「貼上還原」（`data-roster-action="restore"`）打開一塊面板：16px 文字框貼上之前「複製」出來的文字，按「還原」先解析、不立刻動勾選。結果一行字：認得幾隻、認不得的名字列在冒號後、表頭「共 N 隻」對不上時提醒，再說「會取代目前勾的 M 隻」，按「確定還原」才換掉。一隻都認不得時只說認不得、沒有確定鈕。只讀「火／水／木／光／暗／以太：」開頭的行，名字先比英文名再比中文名（`web/src/steps/roster/copyFormat.ts`）。

### 神器說明

配裝的神器名（`web/src/steps/gear/ArtName.tsx`）滑過 250ms 或點一下打開 Base UI Popover：神器名 16px／800、星級（`gold` 星）與「X 專用」13px muted、效果（`ink-2`、照原文換行，會隨等級變的數值寫「1 級值～滿級值」，不變的只寫一個），有範圍時底下加一行 12px muted「數值：1 級～滿級」。panel-2 底、line-2 框、圓角 10、下方陰影，寬 `min(320px, 100vw - 24px)`，從神器名的位置縮放展開。官方資料缺效果或效果裡還有沒替換的佔位時只顯示星級與職業。

### 頁尾

原文出處與致謝，13px muted，上方 1px line，放在主內容最後。

### 動態

- **曲線**：全站只用 `--ease-out` = `cubic-bezier(0.23, 1, 0.32, 1)`。
- **小互動**：hover 底色 150ms；勾選星點 200ms；進度條 200ms；頭像變灰 160ms。
- **抽屜**：260ms 側滑、scrim 200ms；拖動中 transition 歸零跟手，放開後抽屜按甩動力道（`--drawer-swipe-strength`）在 200ms 內收掉、scrim 固定 200ms 淡出，離場比進場快。
- **勾選回饋**：我有誰點一隻時只有那一格的勾從 0.6 倍放大淡入 160ms（Web Animations）；按住頭像縮到 0.95（120ms）。
- **篩選淡入**：屬性、星等、「只看有」切換時格子區淡入 120ms；打字搜尋不觸發、第一次畫不觸發。
- **神器說明**：從神器名縮放 0.97 + 淡入 150ms，收 100ms，`transform-origin` 跟著觸發點。
- **搜尋面板**：從觸發處往下展開 200ms、收 120ms；用鍵盤開關不做動畫（見元件「搜尋面板」）。
- **刻意保留：隊伍卡的「打法」展開動畫與重排彈簧。** 展開 320ms（`web/src/steps/teams/teams.css:41`）；依缺人數重排用 Motion layout spring（`bounce 0、0.3s`，`web/src/steps/teams/index.tsx:22`）。這兩個原本排在階段 5.1，提前做了，是刻意保留，不是遺留。
- **換頁進場**：章節、三步、首頁換頁時重播（章節與三步用 `key` 重掛）。頁首 2px 金線由左畫出 480ms（`.page-head::after` 的 `scaleX`），英文大字淡入上移 6px 360ms，內文淡入 240ms、晚 60ms。只動 opacity／transform。
- **星點亮起**：星軌上目前那顆星亮一次，600ms、峰值在 40%，收尾落回原本的光暈。章節速查的「下一關」在速查組被打開時亮（選擇器帶 `[open]`）；星軌步驟的目前一步在進場和勾掉前一步時亮。光仍然只給目前點。
- **清單進場**：首頁模式卡、星軌步驟淡入上移 320ms，每項錯開 40ms，最多錯開 200ms。
- **收合區展開**：使用者點開 `details` 時內容淡入下移 4px、200ms；收起不做動畫。只認使用者點擊，程式打開的（深連結展開外層、上一頁還原開合）不播（`web/src/shell/reveal.ts`）。
- 進場動畫一律 `fill: backwards`，播完就不在 `getAnimations()` 裡；整塊寫在 `@media (prefers-reduced-motion: no-preference)` 裡（`web/src/index.css`「進場（階段 5.1）」）。
- **減少動態**：上面的進場與展開整塊不套用；其餘 CSS animation／transition 壓到 1ms、關掉平滑捲動（`web/src/index.css` 檔尾）；Motion 外層 `MotionConfig reducedMotion="user"`（`web/src/App.tsx`）關掉重排；打法展開與星點勾選另外寫 `transition: none`。全部關掉。

## Do's and Don'ts

### Do:
- **Do** 有先後的清單用星軌：做完實心、目前發光、未到空心，整章只有一個下一關。
- **Do** 目前項用 `gold-tint` 底加 1px `gold-edge` 框、`gold-ink` 字。
- **Do** 每頁一個金色英文大字頁標，配中文標題與 2px `gold` 底線。
- **Do** 角色名用屬性 `-tx`，頭像環用屬性填色；沒有的角色只把頭像變灰。
- **Do** 卡片用 panel 色階加 1px line 分層。
- **Do** 數字（關數、層數、步驟編號、數值）用數字字型加 `tabular-nums`。
- **Do** 窄螢幕的觸控目標做到 44px；在 440px 設計、375px 檢查。
- **Do** 新動畫在減少動態時完全關掉。

### Don't:
- **Don't** 加淺色主題或深淺色選單。
- **Don't** 用實心金或實心 ink 色塊表示目前項或主要按鈕。
- **Don't** 把金色英文大字當小節標籤、卡片標頭或分組標題。
- **Don't** 讓卡片、按鈕或 hover 發光；光只給目前點、你在這、頁標。
- **Don't** 給靜止的卡片加陰影。
- **Don't** 用 italic 排中文。
- **Don't** 在一章裡標兩個「下一關」。

## 已知不一致（未修，別照抄）

從實作推導時看到、目前還沒收斂的地方。新畫面照上面的規格做，不要把這些當成慣例。

- **目前條目沒有框**：導覽的本章條目目前項只有 `gold-tint` 底、沒有 `gold-edge` 框（`web/src/index.css:136`），和其他目前項不一致。
- **細框粗細兩種**：搜尋選取 1.5px（`web/src/search/search.css:54`），導覽與篩選 1px（`web/src/index.css:124`、`web/src/steps/roster/roster.css:21`）；主要鈕用 `border` 而不是 inset（`web/src/steps/roster/roster.css:27`）。
- **卡片外框兩種寫法與兩種圓角**：養成順序頁用 `inset 0 0 0 1px line` 加圓角 14（`web/src/plan/plan.css:9,23,34,65`），其他卡片用 `border: 1px line` 加 6–8（`web/src/home/home.css:9`、`web/src/steps/teams/teams.css:6`、`web/src/index.css:291`）。
- **hover 底色三種**：導覽 `hover-bg`（`web/src/index.css:125`）、這章用到誰 panel-2（`:209`）、隊伍格位 panel-3（`web/src/steps/teams/teams.css:29`），配裝來源連結拿線色 `line-2` 當底（`web/src/steps/gear/gear.css:31`）。
- **焦點色兩種**：全站 `gold-ink`（`web/src/index.css:94`），搜尋輸入框改 ink 框（`web/src/search/search.css:28`）、我的角色頭像 ink 外框（`web/src/steps/roster/roster.css:68`）。
- **頭像形狀混用**：這章用到誰圓角 9（`web/src/index.css:204`）、晶片 7（`:361`）、養成順序 11／14（`web/src/plan/plan.css:13,38`），其他頭像是圓形（`web/src/steps/teams/teams.css:17`、`web/src/steps/roster/roster.css:54`、`web/src/home/home.css:36`）。
- **未 token 化的字面值**：搜尋面板陰影 `rgba(0,0,0,0.6)`（`web/src/search/search.css`）。
- **動畫 width**：章節進度條轉場的是 `width`（`web/src/index.css:231`）。
- **過期註解**：CSS 檔頭還指向方向 C 的 DESIGN.md 章節（`web/src/index.css:3`、`web/src/plan/plan.css:1`、`web/src/steps/teams/teams.css:1`、`web/src/steps/roster/roster.css:1`、`web/src/steps/gear/gear.css:1`、`web/src/search/search.css:1`）。

## 和合約不同的地方

合約是 `.impeccable/surfaces/web-src-app-tsx.md`（2026-12-03 定案的方向 F）。以下照實作寫：

- **金色用途比合約多**：合約說金色只用在頁標、分段金線、星軌與目前位置。實作另外用在表頭的字、隊伍卡的站位字（`web/src/steps/teams/teams.css` 的 `.slot-pos`）、配裝星等、進度條與文字選取。本檔把表頭與站位字記為現況。
- **首頁第一屏**：合約寫「深淵卡帶『看深淵怎麼打』」；實作是所有能對到章節的模式卡都帶淡金鈕（主線與深淵兩張）。
- **導覽分組**：合約寫「現在、陣容；推進／日常與資源／對戰／入門」；實作是「現在」加四組：對戰、練角配裝、推關與日常，和收起的查資料（2027-01-01 精簡）。
- **頁標大小**：樣張的 NOW 經使用者要求縮小；實作原本是 80px，2027-01-01 整站精簡時再縮到 56px（<1100 44px）。
- **只有深色**：合約沒提主題；2026-12-04 使用者決定拿掉淺色與深淺色選單。
- **星軌範圍**：合約只說招牌是星軌；實作擴到養成順序與主線／深淵速查，章節條目勾選也用同一種星點。
- **隊伍卡動態**：「打法」展開與重排彈簧不在合約裡，屬原計畫階段 5.1，提前做了並刻意保留。

## Token 來源

| Token | 來源 |
| --- | --- |
| 全部色票、字型堆疊、`--ease-out`、`--top-h`、`--rail-w`、`--lack-op` | `web/src/index.css:43-69` |
| 屬性 class | `web/src/index.css:71-75` |
| 字型檔與字重 | `web/src/index.css:6-39` |
| 外框、導覽、黏頂列、抽屜 | `web/src/index.css:103-168`、`web/src/shell/Frame.tsx`、`web/src/shell/Rail.tsx` |
| 頁首 | `web/src/index.css:170-181`、`web/src/shell/PageHead.tsx`、`web/src/shell/pageWords.ts` |
| 章節版面與這章用到誰 | `web/src/index.css:187-220`、`web/src/shell/GuideView.tsx` |
| 你在這、速查星軌 | `web/src/index.css:224-227,334-345`、`web/src/guide/floorMark.ts`、`web/src/guide/here.tsx`、`web/src/guide/Stages.tsx` |
| 星軌元件 | `web/src/ui/star-steps.css`、`web/src/ui/StarSteps.tsx` |
| 表格與手機兩行 | `web/src/index.css:266-288`、`web/src/blocks/Blocks.tsx:137-149` |
| 首頁 | `web/src/home/home.css`、`web/src/home/index.tsx` |
| 三步 | `web/src/steps/teams/teams.css`、`web/src/steps/roster/roster.css`、`web/src/steps/gear/gear.css`、`web/src/shell/StepsView.tsx` |
| 養成順序 | `web/src/plan/plan.css` |
| 搜尋面板 | `web/src/search/search.css` |
| 斷點（JS） | `web/src/shell/nav.tsx:107-128` |
| 減少動態 | `web/src/index.css:392-394`、`web/src/App.tsx:52`、`web/src/steps/teams/index.tsx:21-22` |
| 對比 | 本檔數字以 WCAG 公式對 token 值重算；圖片上的灰階頭像沒量測 |
