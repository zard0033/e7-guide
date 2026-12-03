---
name: e7-guide 原石鑄界
description: 第七史詩新手攻略。從「我有誰」出發，查能配的隊伍與配裝，另有攻略閱讀模式。
colors:
  ground-dark: "#131017"
  panel-dark: "#1b1620"
  panel-2-dark: "#231d2a"
  panel-3-dark: "#2d2536"
  line-dark: "#2f2838"
  line-2-dark: "#463c52"
  ink-dark: "#f3eff7"
  ink-2-dark: "#d3cadd"
  muted-dark: "#a499b1"
  ok-dark: "#7fd49a"
  ok-bg-dark: "rgba(127, 212, 154, 0.14)"
  miss-dark: "#ffb08a"
  miss-bg-dark: "rgba(255, 176, 138, 0.13)"
  scrim-dark: "rgba(8, 5, 12, 0.62)"
  ground-light: "#f3f0f6"
  panel-light: "#ffffff"
  panel-2-light: "#f8f6fa"
  panel-3-light: "#ece7f1"
  line-light: "#e3dde9"
  line-2-light: "#cfc6d9"
  ink-light: "#1c1622"
  ink-2-light: "#3f3747"
  muted-light: "#625a6c"
  ok-light: "#1f7a3b"
  ok-bg-light: "rgba(31, 122, 59, 0.1)"
  miss-light: "#a7431b"
  miss-bg-light: "rgba(167, 67, 27, 0.09)"
  scrim-light: "rgba(28, 22, 34, 0.38)"
  fire-tx-dark: "#ff9178"
  ice-tx-dark: "#86bcff"
  wood-tx-dark: "#86d894"
  light-tx-dark: "#f3d571"
  dark-tx-dark: "#cbaaff"
  fire-tx-light: "#b3361f"
  ice-tx-light: "#1b5cb3"
  wood-tx-light: "#256d32"
  light-tx-light: "#745600"
  dark-tx-light: "#6a3bbe"
  fire-fill: "#c8412e"
  ice-fill: "#2c6bcc"
  wood-fill: "#2b7f41"
  light-fill: "#d9a514"
  dark-fill: "#7444c4"
  band-ink: "#ffffff"
  band-ink-on-light: "#1f1600"
  title-gold-dark: "#f0d79c"
  title-ring-dark: "#e3c37b"
  title-gold-light: "#8a6517"
  title-ring-light: "#a47b22"
typography:
  display:
    fontFamily: "E7 Display TC, Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontWeight: 900
  chapter-title:
    fontFamily: "E7 Display TC, Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 900
    lineHeight: 1.25
    letterSpacing: "0.04em"
  step-link:
    fontFamily: "E7 Display TC, Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 900
  column-title:
    fontFamily: "E7 Display TC, Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 900
    lineHeight: 1
  band-name:
    fontFamily: "Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 900
    lineHeight: 1.25
  headline:
    fontFamily: "Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 800
  title:
    fontFamily: "Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 800
  body:
    fontFamily: "Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.75
  body-sm:
    fontFamily: "Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
  label:
    fontFamily: "Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  numeral:
    fontFamily: "Big Shoulders Display, Microsoft JhengHei UI, Microsoft JhengHei, PingFang TC, Noto Sans TC, Noto Sans CJK TC, system-ui, sans-serif"
    fontWeight: 700
    letterSpacing: "0.01em"
    fontFeature: "tnum"  # 程式碼寫法是 font-variant-numeric: tabular-nums
rounded:
  pill: "999px"
  avatar-lg: "16px"
  card: "14px"
  block: "12px"
  control: "10px"
  item: "8px"
  chip-avatar: "7px"
  focus: "4px"
spacing:
  gutter-phone: "14px"
  gutter-column: "18px"
  card-pad: "14px 16px"
  card-gap: "14px"
  inline-gap: "10px"
  tight-gap: "6px"
  touch: "44px"
components:
  status-ok:
    backgroundColor: "{colors.ok-bg-dark}"
    textColor: "{colors.ok-dark}"
    rounded: "{rounded.pill}"
    padding: "1px 10px"
  status-miss:
    backgroundColor: "{colors.miss-bg-dark}"
    textColor: "{colors.miss-dark}"
    rounded: "{rounded.pill}"
    padding: "1px 10px"
  team-card:
    backgroundColor: "{colors.panel-dark}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-pad}"
  team-card-miss:
    backgroundColor: "{colors.panel-2-dark}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-pad}"
  step-link-current:
    backgroundColor: "{colors.ink-dark}"
    textColor: "{colors.ground-dark}"
    rounded: "{rounded.pill}"
    padding: "4px 14px"
  back-button:
    backgroundColor: "{colors.ink-dark}"
    textColor: "{colors.ground-dark}"
    rounded: "{rounded.pill}"
    padding: "0 14px 0 10px"
    height: "36px"
  back-button-phone:
    backgroundColor: "{colors.ink-dark}"
    textColor: "{colors.ground-dark}"
    rounded: "{rounded.pill}"
    height: "44px"
  search-button:
    backgroundColor: "{colors.panel-dark}"
    textColor: "{colors.ink-dark}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 10px 0 12px"
  chapter-picker-trigger:
    backgroundColor: "{colors.panel-dark}"
    textColor: "{colors.ink-dark}"
    rounded: "{rounded.block}"
    height: "44px"
    padding: "0 12px 0 6px"
  gear-band-fire:
    backgroundColor: "{colors.fire-fill}"
    textColor: "{colors.band-ink}"
    padding: "18px 18px 16px"
  gear-band-light:
    backgroundColor: "{colors.light-fill}"
    textColor: "{colors.band-ink-on-light}"
    padding: "18px 18px 16px"
  chapter-title:
    textColor: "{colors.title-gold-dark}"
    typography: "{typography.chapter-title}"
---

# Design System: e7-guide 原石鑄界

本檔描述方向 C（「重想版」）在樣張裡實際長出來的樣子，是 phase 3（React + Vite + TS + Tailwind 4 + shadcn/ui Base UI + Motion）的依據。來源是 `design/demos/src/`（只讀）；A、B 兩個方向也還留在同一份樣張裡供對照，不屬於本系統。

frontmatter 一個 key 只放一個值，所以兩套主題拆成 `-dark` / `-light` 成對 slug；屬性填色（fill）兩套主題共用，只有一份。元件 token 以深色為準，淺色換成對應的 `-light` 值。

## Overview

梅黑底的安靜工作台：介面本身不用強調色，顏色整片交給五個屬性（`c.css:1`）；例外只有「可組／缺」兩個狀態色和章節標題金。接近遊戲本身的手感，加上整理好的攻略站，屬性色是必要條件。紋章與星星是自己畫的 SVG（`ui.tsx:12-38`）；素材用自己的，不照抄遊戲 UI。

查法就是導覽：頂列是「我有誰 → 能配什麼 → 怎麼穿」三步，加一個「攻略」閱讀模式。寬螢幕（≥1100px）三步並排成三欄工作區；窄螢幕一次一步，用頂列切換。攻略模式重看章節時，標出使用者還沒有的角色，並列出「這章用到誰」與各自的上場關數。

密度中等偏高：卡片用 1px 內描邊分層，不靠陰影；頭像是畫面上最大的色塊來源。金色只出現在章節標題。

**Key Characteristics:**
- 中性梅色系四層底（ground → panel → panel-2 → panel-3）；介面色相只來自屬性，例外是狀態色與標題金。
- 屬性色分三種用法：文字色（`-tx`）、頭像框與色帶填色（fill）、色帶上的字色（band ink）。
- 「有／沒有」只改頭像，不改名字。
- 標題用自製子集字型 E7 Display TC（900），數字用 Big Shoulders Display，內文用系統正黑體。
- 跳轉走瀏覽器歷史紀錄，「返回」等於上一頁。

## Colors

梅黑（或淺色時的淡紫灰）中性底，色相來自屬性；另有兩個例外：可組／缺的狀態色、章節標題金。

### Primary：五屬性

每個屬性有三個角色。文字色兩套主題各一份，填色共用：

| 屬性 | 文字 深 / 淺 | 填色（框、色帶） | 色帶上的字 |
| --- | --- | --- | --- |
| 火 fire | `fire-tx-dark` / `fire-tx-light` | `fire-fill` | `band-ink`（白） |
| 水 ice | `ice-tx-dark` / `ice-tx-light` | `ice-fill` | `band-ink`（白） |
| 木 wood | `wood-tx-dark` / `wood-tx-light` | `wood-fill` | `band-ink`（白） |
| 光 light | `light-tx-dark` / `light-tx-light` | `light-fill` | `band-ink-on-light`（深褐） |
| 暗 dark | `dark-tx-dark` / `dark-tx-light` | `dark-fill` | `band-ink`（白） |

- **命名對照**：資料裡木屬性的值是 `wind`（`content/heroes.json` 的 `attr`、`web/src/content/derived.ts:10`），樣張的 token 叫 `wood`（`design/demos/src/shared/data.ts:51`）。階段 3 的 token 改用資料值 `wind` 命名，才能直接用屬性值組 token 名；否則 79 隻木屬性角色會拿不到顏色。
- **文字色**：角色名、配裝標題（`build-h h4`）、隊伍格位名、晶片名。實測對比（本次重算）：深色在 ground / panel / panel-2 上 7.48–13.07:1，淺色 5.37–7.04:1。
- **填色**：頭像外框（tile 2px、slot 3px 內距、cast 2px、chip 1.5px）與配裝欄整條色帶背景。
- **色帶字**：白字在火、水、木、暗色帶上 4.94 / 5.14 / 4.98 / 6.24:1；光色帶改用 `#1f1600`，7.96:1。色帶頭像外圈用色帶字色的 86%（深字為 78%），只當非文字描邊。

### Secondary：章節金（只給章節標題）

- **標題金**（`title-gold-*`）與**紋環金**（`title-ring-*`）：章節標題文字與編號外的圓環。深色 13.38:1，淺色 4.70:1；淺色紋環 3.42:1（非文字元素，過 3:1）。
- 深色另有光暈 `0 0 18px rgba(240,210,140,0.35), 0 2px 0 rgba(0,0,0,0.35)`，淺色是 `0 1px 0 rgba(255,255,255,0.9)` 的壓印（`c.css:11,21`）。

### Tertiary：可組 / 缺

- **可組**（`ok-*` 字配 `ok-bg-*` 底）與 **缺 N**（`miss-*` 配 `miss-bg-*`）：只用在狀態膠囊和「湊得齊」數字。實測：深色 6.83–7.67:1；淺色「可組」在 panel 上 4.69:1、在 panel-2 上 4.38:1（不及格），「缺」在 panel / panel-2 上 5.31 / 4.96:1。

### Neutral

- **ground**：頁面底與黏頂列底。
- **panel / panel-2 / panel-3**：卡片 → 次一層（缺人的隊伍卡、hover）→ 選取與按下（屬性篩選按下、選單 highlight、頭像佔位底）。
- **line / line-2**：分隔線與卡片內描邊 / 輸入框與按鈕外框。
- **ink / ink-2 / muted**：主文字 / 內文段落 / 輔助說明與箭頭。muted 在 ground 上深 6.97:1、淺 5.82:1，在 panel-3 上仍有 5.4:1。
- **scrim**：搜尋面板背後的遮罩。
- 反白選取用 ink 底配 ground 字（`c.css:33`）。

### Named Rules

**屬性色規則。** 介面不加品牌強調色；色相只來自角色屬性，例外只有狀態色（`ok` / `miss`）與章節標題金。按鈕、目前步驟、返回鈕都用 ink 反白，不用彩色。

**金色只給章節標題。** `title-gold` / `title-ring` 只用在章節標題和它的編號圓環；其他地方不加這種金、不加裝飾性外框。光屬性的黃、頭像的屬性框、缺人格位的虛線框都是資訊，不算裝飾。

**淺色「可組」只放 panel 上。** 淺色主題的「可組」在 panel-2 上只有 4.38:1；「缺 N」在 panel-2 上是 4.96:1，可以照用。可組要上 panel-2，先換色。

## Typography

**Display Font:** E7 Display TC（自製子集 woff2，900；後備 `--cjk` 系統字）
**Body Font:** Microsoft JhengHei UI → Microsoft JhengHei → PingFang TC → Noto Sans TC → Noto Sans CJK TC → system-ui
**Numeral Font:** Big Shoulders Display（靜態 400 / 700 / 800 三個字重，`@fontsource/big-shoulders-display` 5.3.0，只載拉丁範圍；`tabular-nums`，字距 0.01em）。不用可變字型：它的預設字重是 Thin，Playwright 的 WebKit（Windows）只套字寬不套字形，數字會畫成細線。要 600 的地方（搜尋鈕的 `/`）照字型比對規則用 700。

**Character:** 粗黑的遊戲感標題配上平實的系統正黑內文；窄長的數字字型讓關數、層數、星等數字一眼可讀。

E7 Display TC 是子集字型，標題文字必須全部落在子集內。`npm test` 的 D10 檢查（`tests/display-font.test.mjs`）讀字型的 cmap，比對所有用標題字型顯示的字（章節編號與章名、三步名稱、頂列品牌與「攻略」、側欄標題、搜尋面板群組標題）；目前沒有缺字。缺的字瀏覽器會逐字退回 `--cjk` 系統字，檢查會失敗並要求登記。

### Hierarchy

- **章節標題**（900，32px，行高 1.25，字距 0.04em；窄螢幕 24px）：每章一個，金色，左側編號圓環 64px（窄 48px），環內數字 28px（窄 22px）。
- **步驟連結**（Display 900，20px；窄螢幕 15px）：頂列三步與「攻略」。
- **欄標題**（Display 900，22px，行高 1）：三欄工作區的欄頭；旁邊的數量用數字字型 24px / 700。
- **色帶角色名**（900，24px，行高 1.25）：配裝欄色帶。
- **段落標題**（800，21px）：攻略內文 h2；側欄標題「章節」「這章用到誰」20px（窄 17px）。
- **卡片標題**（800，18px）：隊伍名；關卡群組標題 17px / 800；配裝方案名 16px / 800（屬性文字色）。
- **內文**（400，16px，行高 1.75）：全站基準。打法說明、樓層說明、晶片名 15px；配裝列 14.5px；輔助 14 / 13.5 / 13px；一般最小 12px（tile 名、狀態小膠囊、標籤）；「前」字小標與 ≤400px 的「配裝」小標是 11px。
- **數字**（數字字型 700）：樓層 26px（手機 21px）、關卡 24px（手機 20px）、上場關數 20px（窄 16px）、目標數值 17px。
- **狀態膠囊**（800，13px；小號 12px）。

### Named Rules

**中文不用斜體。** `i, em, cite, dfn, address, var` 一律扶正（`index.css:31`）；任何強調用粗細或顏色，不用 italic。

**輸入框字級至少 16px。** `index.css:44`，搜尋框 17px。（理由推定是避免 iOS 聚焦自動放大，程式碼沒寫。）

## Layout

**斷點**（全部取自程式碼）。手機設計寬度 440px（使用者手機實測，plan 1.3）；≤400px 的緊湊排法照留，給較窄的手機：

- **≥1280px**：攻略模式出現左側章節目錄欄。
- **≥1100px**（`useWide`，`DirC.tsx:34`）：三步並排成三欄工作區；攻略模式為「內文 + 右側這章用到誰」兩欄，章節選單是內文上方的下拉。
- **<1100px**：一次一步，頂列換行（品牌列 + 步驟列），所有主要觸控目標拉到 44px（`c.css:382-389`）。
- **≤719px**：樓層列與隊伍格位改緊湊排法，搜尋面板全螢幕。
- **≤400px**：隊伍格位頭像再縮。

**三欄工作區（≥1100）**：`340px | 1fr | 460px`，高度等於視窗扣掉頂列 64px；每欄各自捲動（`overscroll-behavior: contain`），欄頭高 56px，目前步驟的欄頭底下有 2px ink 線。

**攻略閱讀**：≥1280 為 `210px | 1fr | 270px`（目錄、內文、這章用到誰），1100–1279 為 `1fr | 280px`；側欄 sticky，各自捲動。內文最大寬 860px，左右留白 40px（窄螢幕 14px）。窄螢幕的「這章用到誰」變成橫向捲動的頭像列，放在內文上方。

**窄螢幕單步**：內容最大寬 760px 置中，左右 14px，底部留 110px。

**頂列**：sticky，高 64px，ground 底加 1px 底線；左品牌、中間步驟鏈（箭頭分隔，muted 6.97 / 5.82:1）、右搜尋鈕。

**間距節奏**：沒有 spacing 變數；frontmatter 的 spacing 是反覆出現的字面值。手機邊距 14px，欄內邊距 18px，卡片內距 14px 16px，卡片間 14px，行內元素間 10px、緊湊 4–6px。

**觸控目標**：窄螢幕的搜尋、返回、找角色輸入框、屬性篩選、「打法」展開鈕、章節選單觸發鈕都是 44px。寬螢幕有幾個比較小，見已知弱點。

**頭像尺寸**：

| 位置 | 尺寸 | 框 |
| --- | --- | --- |
| 我有誰 tile | 56px，圓角 14 | 2px 屬性填色 |
| 隊伍格位 | 最大 72px（≤719：64，≤400：58），圓角 16 / 內圖 13 | 3px 屬性填色內距 |
| 配裝色帶 | 76px，圓角 16 | 3px 色帶字色 86% |
| 這章用到誰 | 36px，圓角 9 | 2px 屬性填色 |
| 隊伍晶片 | 24px，圓角 7 | 1.5px 屬性填色 |
| 內文角色名 | 1.25em，圓角 5 | 無 |
| 搜尋結果 | 32px，圓角 9，右下角疊 15px 紋章 | 無 |

## Elevation & Depth

平的，靠色階分層：ground → panel → panel-2 → panel-3，再加 1px 內描邊（`inset 0 0 0 1px line`）界定卡片。靜止的內容一律不打陰影；陰影只出現在浮在內容上的層。

### Shadow Vocabulary

- **側滑面板**（`-30px 0 60px -30px rgba(0,0,0,0.6)`）：搜尋面板從右側滑入時的左緣陰影。
- **下拉選單**（`0 24px 50px -18px rgba(0,0,0,0.6)`）：章節選單 popup。
- **卡片內描邊**（`inset 0 0 0 1px var(--line)`）：隊伍卡、配裝方案、樓層列、關卡群組。
- **目前欄位**（`inset 0 -2px 0 var(--ink)`）：三欄工作區目前步驟的欄頭底線。
- **跳轉閃框**（`inset 0 0 0 4px band-ink` 在 1200ms 內退成 0）：跳到配裝欄時，目標色帶閃一次。

### Named Rules

**靜止內容不打陰影。** 卡片靠色階與內描邊分層，陰影只給搜尋面板和下拉選單。

## Shapes

圓角柔和、層層內縮：大頭像 16px，卡片 14px，內容塊 12px，輸入框與按鈕 10px，清單項 8px，小頭像 7–9px，焦點框 4px。狀態膠囊、步驟高亮、返回鈕、「配裝」小標都是全圓（999px）。

缺人的格位用 1.5px muted 虛線框代替屬性填色框，形狀不變。

焦點一律是 2px ink 實線外框、外推 2px（tile 頭像外推 3px）（`c.css:34,106`）。

## Components

### 頭像的四種狀態

- **有（owned）**：彩色頭像加屬性填色框。我有誰 tile 右下角疊 16px ink 圓底打勾。
- **沒有（lacking）**：**只有頭像變灰**（`grayscale(1)`），框改成 1px line-2（隊伍格位是 1.5px muted 虛線）。透明度全站同一個 token `--lack-op`：深色 0.45，淺色 0.7（淺色底上 0.4–0.5 會淡到看不清臉）。名字保持屬性文字色與粗細不變。我有誰 tile 的名字不論有沒有都是 ink-2，本來就不用屬性色。
- **可點（有配裝的角色）**：用 `<a href="#gear-<code>">` 包起來。晶片、內文角色名與「這章用到誰」的名字加 1px 底線（屬性色 45% 混透明）；隊伍格位不加底線，改在名字下顯示「配裝」全圓小標。這章用到誰與格位 hover 時背景換一層（panel-2 / panel-3，150ms），格位按下縮到 0.97。
- **不可點（沒有配裝的角色）**：普通 `<span>`，不加底線、不加 hover、不像連結（`ui.tsx:48-66`）。

### 我有誰 tile

上方是找角色輸入框加五個屬性篩選鈕（紋章 20px；沒按下時透明度 0.75，按下改 panel-3 底。0.6 在淺色主題量到紋章對比 2.6–2.9、星級文字 4.45，不到 3:1／4.5:1；0.75 是紋章最低 3.41、文字 7.3）。下面分「有 N」「還沒有 N」兩組，用 `auto-fill, minmax(70px, 1fr)` 格狀排列，點一下切換有／沒有；切換時兩組之間用 layout spring 移動。真正的控制項是隱藏的 checkbox，焦點框畫在頭像上。

### 角色晶片（內文與關卡）

24px 頭像加 15px / 700 屬性色名字，間距 5px，不換行。成員沒有角色代碼（例如「隨便一隻」這類泛稱）時，頭像位換成 panel-3 空方塊、名字用 ink。內文裡出現的角色名自動換成同樣的小頭像加屬性色（`.name-tag`，頭像 1.25em）。

### 隊伍卡（能配什麼）

- **外框**：panel 底，圓角 14，內距 14px 16px，1px line 內描邊；缺人的隊改 panel-2 底。依缺人數由少到多排。
- **卡頭**：模式（騎士團戰／競技場，13px muted）、隊名（18px / 800）、右側狀態膠囊「可組」或「缺 N」。
- **格位**：四格等寬，頭像外是 3px 屬性填色框，下方屬性色名字 13px / 700；第一格左上角疊「前」字小標（黑 62% 底白字 11px / 800）。缺的格位用虛線框加灰頭像，名字照屬性色。
- **打法**：底線文字鈕，展開時高度與透明度一起走 spring（bounce 0、0.32s）。窄螢幕改成整列 44px、ink 粗體。

### 配裝欄的屬性色帶（怎麼穿）

每個角色一段，頂端是整條屬性填色的色帶（內距 18px 18px 16px）：76px 頭像、24px / 900 名字、紋章 + 屬性名 + 星等。使用者沒有這個角色時，名字旁加「還沒有」反白膠囊（色帶字色底、填色字）。從頭像跳過來的目標色帶閃一次 4px 內框（1200ms ease-out）。色帶下面是 panel 底的配裝方案卡（圓角 12，1px 內描邊），欄位是 `3.4em | 1fr` 的定義列表。

### 章節標題

金色字（`title-gold`）、字距 0.04em、光暈（淺色改壓印），左側 64px 編號圓環：兩圈同心圓（外圈 1.2 粗、內圈 0.8 粗 60% 透明）加 12 道刻度，中間是 Display 字的國字編號。螢幕閱讀器另外讀到「編號・」前綴。全站唯一的金色元素。

### 章節選單

- **≥1280px**：左側 210px sticky 目錄欄。項目最小高 34px、圓角 8，編號欄 2.2em 靠右對齊；目前這章 panel-3 底加粗；還沒有內容的章節 muted 加 0.62 透明、不可點；「我的」那幾章對應到三步之一，右側加箭頭，點了切到該步。
- **<1280px**：Base UI Menu 下拉。觸發鈕 44px、圓角 12、line-2 外框，顯示目前章號、章名與「全部章節」，打開時外框改 ink。popup 最小寬 260px、最高 `min(70dvh, 560px)`、圓角 14，項目 40px，highlight 用 panel-3；進出場是 150ms 透明度加縮放 0.97。1100–1279 放在內文標題上方，窄螢幕放在「這章用到誰」上方。
- 「我的」分組標頭：12px / 700 muted，字距 0.1em，只用在這兩個清單的分組。

### 搜尋面板

`/` 開啟（輸入中不搶鍵）。Base UI Dialog 加 cmdk 做樣張；正式站的搜尋引擎換成 MiniSearch，外觀照這裡。

- **寬螢幕**：從右側滑入，寬 `min(460px, 100vw)`，panel 底、左邊 line-2 線、側滑陰影，260ms `cubic-bezier(0.32, 0.72, 0, 1)`；背後 scrim 遮罩。
- **≤719px**：全螢幕，無圓角。
- **內容**：頂部 44px 輸入框（17px、panel-2 底、圓角 10）加「關閉」；空查詢時顯示範例詞膠囊（panel-3 底全圓）。結果分「攻略／陣容／配裝／角色」四組，組標頭用 Display 900 15px muted；項目圓角 10，選中 panel-3。角色與配裝結果的圖示是 32px 頭像加右下 15px 紋章；關卡結果是數字字型的關數方塊。

### 返回鈕

點頭像跳到 `#gear-<code>`；「返回」呼叫 `history.back()`，和瀏覽器上一頁是同一條路，回來時還原分頁、展開的卡片、各欄與整頁的捲動位置（`nav.ts:39-127`）。

- **<1100px（手機）**：返回鈕取代黏頂列左側的品牌，旁邊用 13px muted 小字寫從哪裡跳來（例如「騎士團戰・隊名」），超長省略。
- **≥1100px**：放在「怎麼穿」欄頭右側，從右側 8px 淡入滑進（0.18s，`--ease-out`）。
- **外觀**：ink 底 ground 字、全圓、800 粗、15px、左箭頭 17px；寬螢幕高 36px，窄螢幕 44px；按下縮到 0.97。
- **永遠不浮在內容上**，只能長在頂列或欄頭裡。
- 手動切換分頁、從搜尋結果跳過去、直接打開帶 `#gear-` 的網址，都不顯示返回。

### 分頁記憶

每次換步驟都存（各寬度都存）；手機最受用，因為一次只看一步。正式站打開時決定要顯示哪一步，優先序以計畫為準（`docs/plan-react-migration.md` 第 2 節第 9 條、3.2）：

```
history.state 的快照（重新整理或上一頁回來）
  → 網址任何合法的 #id（切到它所在的步驟或章節並捲到該處）
    → localStorage 的 e7-guide-view（上次停的分頁）
      → 能配什麼
```

樣張的寫法不同（只認 `#gear-`、key 是 `e7demo-c-tab`、最後退回我有誰，`nav.ts:51-63`、`DirC.tsx:21-29`），正式站不照搬。

### 頁尾

原文出處與致謝（`content/site.json` 的 `footer` 加 `content/sources.json`），13px muted，上方 1px line 分隔。放在各版面主捲動區的最後：攻略是內文底下、窄螢幕是目前這一步底下、寬螢幕三欄是中間「能配什麼」欄捲到底（工作區固定高度，放在外面會多出整頁捲動）。

### 動態

- **曲線**：`--ease-out` = `cubic-bezier(0.23, 1, 0.32, 1)`（`index.css:24`，Motion 裡同值為 `EASE`）。
- **換步驟（窄螢幕）**：spring bounce 0、0.34s；進場由順序方向側移 36px 加淡入，退場反方向側移 18px、0.12s。寬螢幕位移為 0，只淡入淡出（`DirC.tsx:77-116`）。
- **清單與展開**：tile 重排 spring 0.32s；隊伍卡重排 0.3s；打法展開 0.32s；關卡清單展開 0.34s，全部 bounce 0。
- **小互動**：步驟高亮底色 180ms ease；tile 變灰 160ms；hover 底色 150ms；按下縮放 0.95–0.97。
- **減少動態**：CSS 把所有 animation 與 transition 壓到 1ms、關掉 smooth scroll（`index.css:111-113`）；Motion 外層設 `MotionConfig reducedMotion="user"`（`App.tsx:73`）。

## Do's and Don'ts

### Do:
- **Do** 讓色相來自屬性（狀態色與標題金除外）：文字用 `-tx`，框與色帶用 fill，色帶上的字用 band ink。
- **Do** 缺角色時只把頭像變灰，名字維持屬性色與粗細。
- **Do** 只讓有配裝段落的角色可點，並且用 `#gear-<code>` 連結；其他角色是純文字外觀。
- **Do** 把返回放在手機的黏頂列（取代品牌）或寬螢幕的「怎麼穿」欄頭。
- **Do** 窄螢幕的觸控目標做到 44px。
- **Do** 卡片用色階加 1px 內描邊分層。
- **Do** 數字（關數、層數、數值）用數字字型加 `tabular-nums`。

### Don't:
- **Don't** 把 `title-gold` / `title-ring` 或裝飾性外框用在章節標題以外的地方。
- **Don't** 用 italic 排中文。
- **Don't** 讓返回鈕浮在內容上方。
- **Don't** 在介面上加品牌強調色；目前步驟與主要按鈕用 ink 反白。
- **Don't** 給靜止的卡片加陰影。
- **Don't** 把淺色的「可組」膠囊放在 panel-2 上（4.38:1）。

## 已知弱點

階段 3 已處理：手機第一屏的點選提示（「點頭像，勾你有的角色」）、樣張切換列的 40px 偏移、搜尋結果的漢字圖示、屬性篩選的透明度（見「我有誰 tile」）。

還在、刻意留到之後：

- 「怎麼穿」列出全部 9 個有配裝的角色，沒有只列目前展開那隊的成員。等價里程碑要求 9 個 `#gear-<代碼>` 都能深連結（驗收 A1），搜尋結果也會前往這些段落；只列一隊要等 5.3「隊伍卡展開看配裝」一起設計。
- 寬螢幕（≥1100px）的觸控目標低於 44px：屬性篩選 34×38、找角色輸入框 38、返回鈕 36、目錄項 34；寬螢幕以滑鼠為主，觸控的平板橫放才會碰到；放進階段 5 交付前的 web-design-guidelines 檢查，用 `(pointer: coarse)` 拉到 44px，並確認 340px 的「我有誰」欄排得下。
- 手機也會碰到的兩處低於 44px：章節選單的選項 40px、搜尋面板的「關閉」鈕沒有最小高度（其他窄螢幕控制項已是 44px）。同樣在階段 5 那次檢查一起拉高。

## Token 來源

| Token | 來源 |
| --- | --- |
| 深色 ground / panel / line / ink / ok / miss / 屬性 / scrim / 金 | `design/demos/src/dirC/c.css:3-11` |
| 淺色同上 | `design/demos/src/dirC/c.css:15-21` |
| band ink | `design/demos/src/dirC/c.css:29-30` |
| 字型、`--cjk`、`--disp`、`--num`、`--ease-out` | `design/demos/src/index.css:3-24` |
| 內文 16 / 1.75、數字字型設定 | `design/demos/src/index.css:34-45` |
| 不用斜體 | `design/demos/src/index.css:31` |
| 減少動態 | `design/demos/src/index.css:111-113`、`design/demos/src/App.tsx:73` |
| 頂列、步驟、搜尋鈕、返回鈕 | `design/demos/src/dirC/c.css:40-86` |
| tile、隊伍卡、格位 | `design/demos/src/dirC/c.css:89-136` |
| 色帶與配裝卡 | `design/demos/src/dirC/c.css:139-182` |
| 攻略、晶片、樓層、關卡 | `design/demos/src/dirC/c.css:185-238` |
| 窄螢幕與 719 / 400 斷點 | `design/demos/src/dirC/c.css:241-282`、`382-389` |
| 搜尋面板 | `design/demos/src/dirC/c.css:285-308`、`design/demos/src/index.css:89-109` |
| 章節標題 | `design/demos/src/dirC/c.css:315-321` |
| 章節選單、1100 / 1280 | `design/demos/src/dirC/c.css:324-380` |
| 1100 斷點（JS）、spring 數值、分頁記憶 | `design/demos/src/dirC/DirC.tsx:17-43,107-116,145-151,167,213,240,375` |
| 跳轉與返回 | `design/demos/src/shared/nav.ts:39-207` |
| 可點／不可點 | `design/demos/src/shared/ui.tsx:48-66` |
| 對比 | 本檔數字由 WCAG 公式對 token 值重算；圖片上的灰階頭像沒量測 |

**待定**：spacing 與 z-index 的正式刻度（樣張只有字面值）。正式站記住分頁的 key 已定為 `e7-guide-view`（計畫第 2 節第 9 條）。
