# content/：攻略內容的 JSON

**這裡的 JSON 是正本**（階段 4 上線起）：要改內容就直接改這些檔，`npm test` 會跑 `web/src/content/validate.ts` 的規則檢查，`npm run build` 建置時也會再檢查一次，有問題就失敗並列出。改了什麼看 `content/` 的 git diff。

這些檔最初由 `tools/convert.py` 從舊的 `build/` 流程一次轉出，`tools/roundtrip.py` 曾用它們重建舊頁、證明轉換沒漏東西（最後一次全過在 `1e40ac3`）。舊流程（`build/`、根目錄 `index.html`、`tools/convert.py` 等）在階段 6（2026-12-14）刪除，要看原檔查 git 歷史 `bbf9cd2` 以前的版本。下文的「`build/…:行號`」是當初移植的出處，指的就是那些已刪的檔。

留下來的工具：`tools/fetch_official.py` 抓官方穿戴統計寫進 `official/`；`tools/subset_font.py` 重切中文標題字型子集（缺字時 `tests/display-font.test.mjs` 會列出來）。

這份說明是給之後 TypeScript（zod 檢查、衍生表格、React 元件）照著寫的格式規格。

## 檔案

| 檔案 | 內容 | 從哪來 |
| --- | --- | --- |
| `site.json` | 網頁標題、robots、品牌、搜尋框提示、範例問題、頁尾、章節順序 | `build/build.py:132,175-177,308-310`、`build/content/app.js:309-313`、`content.py:14` |
| `chapters/<章節 id>.json` | 一章一檔：章節欄位、開頭說明、條目 | `content.py`、`c_*.py`、`build/build.py:109-129`、`build/content/build.py:194-198` |
| `entries.json` | 167 個原條目（引文、外部資料、附圖）與刻意刪除清單 | `build/content/data.json` 的 `entries`、`content.py` 的 `OVERRIDE_DROPPED` |
| `raw.json` | 805 段作者原文：`id`、`body`、`url`、`where`，留言多一個 `context`（被回覆的那句話，搜尋時接在 `body` 前面，`build/content/app.js:101`），都是【文字】 | `data.json` 的 `raw` |
| `sources.json` | 兩篇原文的出處（頁尾用） | `data.json` 的 `sources` |
| `aliases.json` | 別名：D5 的七處合成一檔 | 見「別名」 |
| `heroes.json` | 官方英雄清單（396 隻；賽姬、倪爾是 12/22 手動補的） | `build/content/official/heroes.json` |
| `derived.json` | 衍生表格要用、但不屬於其他檔的設定 | 見「衍生資料」 |
| `mine/teams.json` | 10 隊陣容，含隊名、副標、打法、出處 | `build/gear_data.py` 的 `TEAMS` ＋陣容卡 |
| `mine/gear.json` | 17 隻角色的配裝與主屬性來源 | `build/gear_data.py` 的 `GEAR`（`MAINS` 已併入） |
| `mine/plan.json` | 養成順序頁的資料 | `build/plan_data.py` |
| `matchups.json` | E7GW 的騎士團戰防守與常用解法，工具產生、不手改 | 見「選對手配陣容」 |
| `mine/counters.json` | 競技場選隊規則、每隻對手的處理方式 | 見「選對手配陣容」 |
| `mine/snapshot.json` | 進度快照：在遊戲裡看到的進度、等級、裝備 | 見「進度快照」 |
| `mine/expires.json` | 會隨進度變錯的句子與過期條件 | 見「會過期的句子」 |
| `icons.json` | 套裝、部位名稱 → 圖檔路徑 | `build/build.py:186-197` 的 `SET_FILES` 與部位對照，見「圖示」 |
| `official/*.json` | 官方 API 原始資料（只換成 `\n` 換行，其他位元組不動） | `build/content/official/stats.json`、`build/data/official/` |
| `legacy.json` | 舊頁的標題、章節與條目資料；網站不顯示，但讀取（`web/vite-content.ts`、`tests/content-load.mjs`）和驗證（`validate.ts`）都要這個檔存在 | 見「legacy.json」 |

格式：UTF-8、`\n` 換行、縮排 2、`ensure_ascii=False`。物件的鍵照原始資料的順序，不排序（`raw`、`entries` 會原樣進 `build/source.html`，順序要對）。連跑兩次 `convert.py` 結果逐位元相同。

## 兩種字串：純文字與行內 HTML

每個字串欄位不是純文字就是行內 HTML，下面每個欄位都會標：

- 【文字】純文字。渲染時要跳脫（舊程式用 Python `html.escape(s, quote=True)`：`& < > " '` 換成 `&amp; &lt; &gt; &quot; &#x27;`）。
- 【HTML】行內 HTML。直接當 HTML 用，不能再跳脫，否則 `&gt;` 會變成字面上的 `&gt;`。內容只能用下面的白名單。

### 行內 HTML 白名單

`convert.py` 會檢查每個【HTML】欄位，白名單以外直接失敗。白名單只列內容裡實際出現的東西：

| 規則 | 寫法 |
| --- | --- |
| `strong` | `<strong>…</strong>`，沒有屬性，裡面可再放白名單 |
| `br` | `<br>`，沒有屬性 |
| `a-internal` | `<a href="#元素id">…</a>`，只有 `href`，值是 `#` 加站內元素 id |
| `team` | `<span class="team"><span>名字</span>…</span>`，外層只能放沒有屬性的 `<span>`，內層 `<span>` 只有文字 |

- 字元參照只有 `&gt;`。其他 `&…;` 都會擋下，文字裡也不能有裸的 `>`。
- 外部連結和灰字（`span.muted`）不在白名單：內容裡的外部連結都在 `web`、`rawQuotes`、原文出處這些區塊裡，灰字只出現在官方出場比重的衍生格子，兩者都由渲染器產生。
- 白名單的規則 id 定義在 `tools/e7blocks.py` 的 `INLINE_RULES`。`convert.py` 會檢查每條規則都寫在這份 README、也都真的用到。

## 章節：`chapters/<id>.json`

`site.json` 的 `chapters` 決定順序。網站有 15 章（含名詞對照）；`build/source.html` 有 15 章，順序在 `legacy.json`。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | 字串 | 章節 id，也是 `<section>` 的 id |
| `num` | 【文字】 | 章號（`一`、`十三`）。空字串表示沒有章號 |
| `short` | 【文字】 | 目錄上的短名 |
| `title` | 【文字】 | 章節標題 |
| `group` | 字串，選填 | `"me"`：「我的」這組章節（`build/build.py` 加的 `data-group`） |
| `wide` | `true`，選填 | 寬版章節 |
| `hideTitle` | `true`，選填 | 標題只給螢幕報讀器（`<h2 class="vh">`） |
| `kind` | `"glossary"`，選填 | 名詞對照章：條目是空的，內容是 `aliases.json` 的同義詞表 |
| `intro` | 區塊陣列，選填 | 章節開頭說明 |
| `items` | 條目陣列 | |

- 名詞對照：舊頁面只列 `from` 是 `build/content/data.json` 和 `build/content/content.py` 的 62 組。`build/build.py` 加的 2 組（木飛盾、柯柯）只進搜尋，不上表。新網站顯示全部的組，這是計畫第 2 節的刻意不同 7。

## 條目（item）

用 `kind` 分兩種。

### `kind: "article"`：一般條目

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | 字串 | 條目 id，深連結 `#id` 用它 |
| `label` | 【文字】，選填 | 搜尋結果與本頁目錄改用的名字（舊頁面的 `data-label`，目前只有 `my-teams`） |
| `title` | 【文字】 | 條目標題 |
| `refs` | 原條目 id 陣列，選填 | 指向 `entries.json`。條目底部的「原文出處」從這裡組；搜尋用的問題與標籤也併入這些原條目的 `questions`、`tags` |
| `webrefs` | 原條目 id 陣列，選填 | 指向 `entries.json`。把這些原條目的 `web` 放在條目底部 |
| `q` | 【文字】陣列，選填 | 額外的搜尋問題 |
| `tags` | 【文字】，選填 | 額外的搜尋標籤，空白分隔 |
| `body` | 區塊陣列 | 正文 |
| `show` | 數字，選填 | `body` 先露出幾塊，其餘連同外部資料、原文出處收進「細節」。不寫時：開頭是 `tldr` 就只露它，否則全露；`0` 整條收起 |
| `web` | 外部資料陣列，選填 | 條目自己的外部資料，欄位同 `web` 區塊（不含 `type`） |

舊頁面怎麼組（`build/content/build.py:165-180`），新網站的搜尋索引要照這個算：

- 搜尋問題 `data-q`：依序取 `refs` 每個原條目的 `questions`，再加上 `q`，去重（保留第一次出現的順序），用一個半形空白接起來。
- 搜尋標籤 `data-tags`：`tags`（沒有就空字串），再加上 `refs` 每個原條目的 `tags`，用空白接起來後去掉頭尾空白。
- 條目底部依序是：`webrefs` 原條目的 `web`，接著條目自己的 `web`，最後是 `refs` 的原文出處（`<details class="refs">`）。
- 原文出處的引句以 `(url, text)` 去重；附圖以 `url` 去重。「原文出處 N 則」的 N 是去重後的引句數。

### `kind: "stages"`：關卡速查（可展開的一組）

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id`、`title` | | 同上 |
| `lead` | 區塊陣列，選填 | 放在關卡列前面（目前都是一個 `lead` 區塊） |
| `stages` | 速查列陣列 | 每列對到一個關卡原條目 |

摘要列顯示「N 關」（`stages` 長度），出處連結取第一列原條目的第一段引文（`who`・`where`）。

### 速查列（stage row）

關卡筆記是從作者原文用正規式拆出來的（`build/content/build.py:69-154`）。拆的結果和原文 id 一起存（D4），之後的檢查要確認它還對得上原文。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `entry` | 原條目 id | 關卡原條目（`stage: true`）。列的 id、`title`、附圖都從它拿 |
| `key` | 【文字】 | 左欄關卡名：原條目 `title` 去掉開頭的「主線／外傳凱隆／深淵／挑戰深淵／回頭打深淵」 |
| `missing` | 【文字】，選填 | 引文開頭「（缺少…）」括號裡的字，顯示成「作者沒達成的條件：…」。有這個鍵但值是空字串，也要顯示 |
| `team` | 物件，選填 | 引文裡認出的隊伍 |
| `team.text` | 【文字】 | 認出的整段隊伍字串，例如 `暗槍+拉斯+暗水奶+水城主(後二人是為了解成就)` |
| `team.stripped` | 布林 | `true`：隊伍寫在某行開頭，已從筆記拿掉；`false`：隊伍夾在句中，筆記原樣保留 |
| `team.members[]` | 物件陣列 | 以括號外的 `+` 切開 |
| `.raw` | 【文字】 | 切開後的原字串，例如 `水城主(後二人是為了解成就)` |
| `.name`、`.note` | 【文字】 | `split_member` 的結果：去掉結尾括號的名字、括號裡的字 |
| `.shown`、`.extra` | 【文字】 | 標籤上顯示的名字與補充（`aliases.json` 的 `teamNames` 對照；沒對照時 `shown = name`、`extra = ""`） |
| `lines` | 【文字】陣列 | 筆記各行（拿掉隊伍後、去掉空行） |

已知問題，照搬沒修：`split_member` 把結尾括號整段當成最後一個人的補充，例如上面的「後二人是為了解成就」掛在水城主身上（`stage-A4-60`）。`raw` 存了原字串，之後可以修。

渲染（`build/content/build.py:112-154`）：

- 每個成員的補充是 `extra`、`note` 兩者中非空的，用「，」接起來，放在 `title` 屬性。
- `stripped` 為真且補充不是空的，名字後面加 `<i>＊</i>`。
- 筆記依序是：`missing` 那行、（`stripped` 時）「＊名字：補充；…」那行、`lines`，用 `<br>` 接。
- 附圖連結寫「附圖 1」「附圖 2」…。

## 區塊（block）

用 `type` 分。每個區塊對到舊程式的一個小工具，HTML 是舊程式產出的樣子（`tools/e7blocks.py` 的 `Renderer.block` 逐字照抄）。

| `type` | 欄位 | 舊程式 | HTML |
| --- | --- | --- | --- |
| `p` | `html`【HTML】 | `h.p` | `<p>…</p>` |
| `lead` | `html`【HTML】 | `c_modes.py:17` | `<p class="lead">…</p>` |
| `h4` | `html`【HTML】 | `h.h4` | `<h4>…</h4>` |
| `ul` | `items`【HTML】陣列 | `h.ul` | `<ul><li>…</li></ul>` |
| `ol` | `items`【HTML】陣列 | `h.ol` | `<ol><li>…</li></ol>` |
| `phase` | `steps`：`{title【HTML】, text【HTML】}` 陣列 | `h.phase` | `<ol class="phase"><li><b>title</b><span>text</span></li></ol>` |
| `tldr` | `k`【HTML】（目前是「重點」或「注意」）、`body` 區塊陣列 | `h.tldr` | `<div class="tldr"><b class="k">k</b>body</div>` |
| `table` | `cls`、`head`【HTML】陣列、`rows` 格子陣列的陣列 | `h.table` | 見下 |
| `cards` | `cards`：卡片陣列 | `h.cards`、`h.card` | 見下 |
| `more` | `summary`【HTML】、`body` 區塊陣列 | `h.more` | `<details class="more"><summary>…</summary>body</details>` |
| `rosterApp` | （無） | `c_roster.py:11` | `<div id="roster-app" class="roster-app"></div>`：角色勾選牆掛載點 |
| `web` | `date`【文字】選填、`html`【HTML】、`url` 選填 | `c_roster.py:95` 寫死的外部資料 | 同條目的外部資料 |
| `rawQuotes` | `ids`：`raw.json` 的 id 陣列 | `c_roster.py:19-22` | 作者原話引用，見下 |
| `teamStats` | （無） | `c_team.py` 的 `STATS_TABLE` | 衍生表格，見「衍生資料」 |

`h.link`、`h.team` 是行內小工具，輸出留在【HTML】字串裡（白名單的 `a-internal`、`team`）。

`table`：

- `cls` 是表格多加的 class。空字串也照樣輸出成 `class="t "`（後面有空白）。
- `cls` 含 `plain`：內容格的文字不做角色名與數字裝飾（同表頭、列標題）；隊伍晶片照常。用在字串含角色名、但不是在講角色的表格（神器名單的「紅丸之刀」「雪花石膏瓶」），以及數值表（面板參考：帶 % 的數字會加粗、純數字不會，整欄不一致）。
- 每列第一格是 `<th scope="row">`，其餘是 `<td>`。
- 格子有三種：
  - 字串【HTML】。
  - `{"html"【HTML】, "cls"}`：帶 class 的格子。
  - `{"officialTop": {...}}`：衍生格子，見下節。

`cards` 的卡片：

- `name`、`meta`【HTML】。
- `pri`【HTML】選填：角標。
- `rows`：`{k【HTML】, v【HTML】}` 陣列。

HTML 是 `<div class="card">[<span class="pri">pri</span>]<h4>name</h4><p class="meta">meta</p><dl><dt>k</dt><dd>v</dd>…</dl></div>`。

`web`（條目的 `web` 欄位也是同一種，另外原條目用 `text`【文字】代替 `html`）：`<aside class="web"><b>外部資料（date）</b>html <a href="url" target="_blank" rel="noopener">來源</a></aside>`。沒有 `date` 就只有「外部資料」，沒有 `url` 就沒有來源連結。

`rawQuotes`：依序把每段原文渲染成 `<blockquote>body<footer><a href="url" …>where</a></footer></blockquote>`（`raw.json` 的欄位都是【文字】），外面是 `<details class="refs"><summary>原文出處 N 則</summary>…</details>`，N 是 `ids` 的長度。

## 衍生資料：`derived.json`

D4 列的衍生表格都在建置時重算，不凍結。輸入是 `content/` 裡的資料加上這個檔的設定。Python 的參考實作在 `tools/e7blocks.py`（`official_top`、`team_stats_table`）和 `build/build.py:84-88,210-222`。

- `officialTop.free`：免費角色（`c_team_items.py:9-10`）。官方出場比重的格子裡，這些名字加粗。
- `officialTop` 格子 `{"officialTop": {"mode", "key", "k"}}`：取 `official/stats.json` 的 `[mode][key].top` 前 `k` 名（每名是 `[名字, 比重]`）。
  - 每名寫成 `名字 <span class="muted">比重%</span>`；名字在 `free` 裡就寫成 `<strong>名字</strong>`。
  - 各名之間用「、」接。
  - 目前 15 格：官方通關統計表 10 格（`k` = 5），討伐表 5 格（`k` = 4）。
- `teamStats`：作者出場統計（`c_team.py`）。
  - `head`、`rows`、各段 `label` 會原樣放進表格 HTML，所以算【HTML】，要過白名單。
  - `segments`：依序取原條目（`stage: true`），`title` 以 `titlePrefix` 任一開頭，而且 `title` 裡第一個整數落在 `floorMin`～`floorMax`（有寫才比）。
  - 每段數每個名字在幾關出現：用 `aliases.json` 裡 `teamNames.names` 中 `stats: true` 的名字做隊伍正規式（同關卡速查，但不含沒寫名字的第四人），在第一段引文 `text` 裡找全部隊伍。
  - 括號外以 `+` 切開成員，去掉括號，經 `statsAs` 換名，同一隊同名只算一次。
  - 表頭是 `head` 加上各段 `label`，`rows` 依序列出要顯示的名字。
  - 格子內容是 `n / 總關數`，0 次顯示「—」。class 規則：`n >= 總關數 * hi` 是 `n hi`，0 次是 `n lo`，其他是 `n`。
- `modeMatrix`：模式對照表（`build/build.py:210-217`）。
  - 起點是 `mine/plan.json` 的 `matrix`。
  - 對每隊（`mine/teams.json`）的每個成員，在 `columns[team.mode]` 欄附加隊名 `short`，已有內容就用「、」接。
  - `skip` 裡的角色不加（隊伍裡放了還沒拿到的角色時用）；目前是空的。
- `farm.extraSets`：刷裝表（`build/build.py:218-222`）。
  - 每隻角色的套裝集合由三個來源合起來：`mine/gear.json` 每隻第一套配裝 `builds[0].sets` 的所有套裝名、`mine/plan.json` 的 `pveSets`、這裡的 `extraSets`（橘雪莉：木飛盾穿競技場商店的反擊套）。
  - `farm` 每個地點的 `who` 是套裝有交集的角色，順序照集合建立的順序：先 `gear` 的順序，再補 `pveSets`、`extraSets` 裡新出現的。
- `asia`：亞服穿戴統計（`build/build.py:82-88`）。
  - 每隻配裝角色取 `official/eq_<code>.json` 的 `value.guide_list` 前 `sets` 名，每名寫成 `[equip_name, specific_gravity]`。
  - 再取 `official/ar_<code>.json` 前 `arts` 名，寫成 `[artifact_name, specific_gravity]`。
  - 統計期間取 `official/last_update.json` 的 `week_start_date～week_end_date`。
- 神器圖示的名字對照用 `official/artlist_zh-TW.json`（`build/build.py:198-206`）。

`tests/baseline/derived.json` 是這些表格的期望輸出。

## 別名：`aliases.json`

D5 列的七處合成一檔。每筆都用 `from` 記出處，因為舊流程在兩個階段各用一部分，重建時要分得開。

- `synonyms`：同義詞，`names[0]` 是代表名。
  - 轉換時的順序：`build/content/data.json` 31 組、`build/content/content.py` 31 組、`build/build.py` 2 組。上線後新增的組沿用 `from: "build/content/content.py"`，放在 content.py 那段，這樣第 2 步的暱稱也會算到它們。
  - 搜尋和名詞對照表都用全部的組（舊的名詞對照表只列前 62 組）。
- `nicknames`：角色暱稱的額外規則。舊頁面英雄陣列的第 6 欄（暱稱）照下面三步算：
  1. `{"name", "nick"}`（`build/content/build.py:231`）：先放這些官方名 → 暱稱。
  2. 依 `synonyms` 順序（只看 `from` 是 data.json、content.py 的組）：組裡有官方名、而且 `names[0]` 不是官方名時，組裡每個官方名的暱稱設成 `names[0]`。會蓋掉第 1 步。
  3. `{"code", "nick"}`（`build/build.py:55`）：依角色代碼補上。這一步遇到已經有暱稱的角色，舊程式會直接中止（`build/build.py:58-59`）。
- `nameCodes`：名字裝飾的強制對照（`build/render.js:93`），隊伍晶片和內文都吃，例如「暗槍」一律對到 `c4035`、「拉斯」對到冒險家拉斯 `c5001`。
- `teamNames`：關卡筆記裡的隊伍寫法。
  - `names` 照 `build/content/build.py:69-71` 的 `ROSTER` 順序。
  - `stage: true`：拿來拆關卡速查。
  - `stats: true`：拿來算作者出場統計（`c_team.py:11-12`）。
  - `display: [顯示名, 補充]`：速查標籤怎麼顯示（`build/content/build.py:73-74`）。
  - `statsAs`：統計時換成的名字（`c_team.py:15`）。
  - 作者出場統計的區段在 `c_team.py:36-40`，轉成 `derived.json` 的 `teamStats.segments`。
  - `anonymous`：沒寫名字的成員，例如「+(我隨便放了一隻空裝三星)」，要怎麼顯示。
  - 隊伍正規式：所有名字按長度由長到短排，後面可接一組半形或全形括號；兩個以上用 `+`（前後可有空白）連起來。速查用的版本後面還可再接一個只有括號的成員。

## 原條目：`entries.json`

`{"dropped": {...}, "entries": [...]}`。`dropped` 是刻意刪除清單（值寫刪除日期與原因；舊程式只看鍵，`build/content/build.py:27`）。每個原條目都要被某個條目的 `refs` 或某列速查的 `entry` 用到，不然就要列在 `dropped`，這是 2.3 的檢查（`build/content/build.py:19-32`）。

原條目欄位（鍵的順序照原檔，關卡條目多一個 `stage`，而且 `quotes` 的位置不同）：

- `id`。
- `chapter`：舊版攻略的章節 id，對到 `legacy.json` 的 `dataChapters`。
- `title`【文字】。
- `questions`、`tags`【文字】。
- `prose`【文字】陣列：舊版的改寫文，兩支舊程式都沒用到。
- `quotes`：引文陣列，`url`、`floor`、`who`、`date`、`where`、`src`、`text` 都是【文字】。
- `web`：`{text【文字】, url}` 陣列。
- `imgs`：`{url, cap【文字】}` 陣列。
- `step`：布林。
- `stage`：只有關卡原條目有，值是 `true`。

## `site.json`

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `title`、`robots` | 【文字】 | `<title>`，`<meta name="robots">` 的 content |
| `brand.name` | 【文字】 | 側欄品牌名 |
| `brand.tagline` | 【HTML】 | 品牌副標（含 `<br>`） |
| `searchPlaceholder` | 【文字】 | 搜尋框 placeholder |
| `examples` | 【文字】陣列 | 「可以這樣問」範例問題 |
| `footer.sourcesBefore` + 出處連結 + `footer.sourcesAfter` | 【HTML】 | 頁尾第一段。出處連結由 `sources.json` 組：`<a href="url" target="_blank" rel="noopener">author〈title〉</a>`，用「、」接 |
| `footer.paragraphs` | 【HTML】陣列 | 頁尾其餘段落（最後一段是 `build/build.py:308-310` 加的圖像來源致謝） |
| `chapters` | 章節 id 陣列 | 網站的章節順序 |

## `mine/`

- `teams.json`：每隊的欄位如下。
  - `id`：隊伍卡的元素 id。
  - `mode`：`gvg` 或 `arena`。
  - `members`：角色代碼，第一個是前排。
  - `front`（可省）：只寫 `false`，表示第一個是不是前排沒有依據，畫面不標站位。
  - `back`（可省）：站最後面的角色代碼。只在有依據時寫，不照陣列順序猜。
  - `order`（可省）：出手順序，角色代碼照先後排，要和 `members` 是同一批人。只在打法真的有先後時寫；速度高不等於先動，不要照速度推。
  - `short`、`sub`【文字】：隊名、副標，`render.js:174` 會跳脫。
  - `play` 一行講一件事，用 `<br>` 分行，行首不要編號（看起來會像順序）。
  - `play`、`src`【HTML】：打法、出處，`render.js:179` 直接當 HTML。

  以前 `build/build.py:90-98` 從舊陣容卡照順序配對，現在直接存在這裡。舊陣容卡上的成員名剛好等於 `heroes.json` 的官方名。
- `gear.json`：`{"g8Date", "gear": [...]}`。
  - `gear` 每項有 `code`、`page`、`builds`、`author`、`mains`。
  - 字串都是【文字】，`render.js` 會跳脫。
  - `asia` 不存，用上一節的規則算。
- `plan.json`：
  - `plan_data.py` 的對照：`progress`=`PROGRESS`、`plan`=`PLAN`、`modes`=`MATRIX_MODES`、`matrix`=`MATRIX`、`resources`=`RESOURCES`、`farm`=`FARM`、`pveSets`=`PVE_SETS`、`notShown`=`NOT_SHOWN`、`steps`=`NEXT_STEPS`。`STATUS_DATE`、`STATUS` 和每個模式的 `now` 搬到 `snapshot.json` 了。
  - 字串都是【文字】。
  - `src` 類欄位是條目 id（站內跳轉）或 `http` 開頭的網址（`build/plan.js:7-9`）。
  - `progress` 每個模式 `{mode, next}`；目前進度在 `snapshot.json`。`next` 每條 `{k, at?, text, src}`。`at` 是「進度到這裡就算已到」，寫法同快照裡該模式的 `now`（`第 40 階`、`81 層`、`EP3 第 10 章`）；只有 `web/src/content/progress.ts` 的 `SCALES` 列的模式能寫。網站用 `now` 算「已到」或「再 N 階」，所以 `text` 不寫「再 11 階」「你已經過了」這類相對說法，推進時只改快照。「打贏 80 層才開放」這種寫 `81 層`。有刻度的模式至少要留一條寫了 `at` 還沒到的，全部到了建置會失敗，提醒補新節點；後面真的沒有了，就在快照該模式標 `done`。
  - `steps`、`plan` 的說明文字不寫現況（等級、裝備、進度數字）：那些在快照裡，首頁的「先補誰的裝備」和進度卡會自己算。

## 進度快照：`mine/snapshot.json`

在遊戲裡截圖讀到的現況，一個事實只放這裡。更新進度只改這個檔，`npm test` 過了，首頁的進度卡、「先補誰的裝備」、養成順序頁的等級、章節的「你在這」都跟著變。

```json
{
  "date": "2026-12-09",
  "progress": { "繼承者之路": { "now": "第 40 組", "date": "2026-12-02" } },
  "heroes": {
    "c1170": {
      "lv": "Max",
      "plus": 15,
      "gear": {
        "slots": { "weapon": true, "helmet": true, "armor": true, "neck": true, "ring": true, "boots": false },
        "artifact": false,
        "spd": 140,
        "sets": ["貫穿"]
      }
    }
  }
}
```

- `date`：這次截圖的日期（`YYYY-MM-DD`）。首頁頁首寫「進度照你 … 截圖」。
- `progress`：`plan.json` 的每個模式都要有，也不能多；`now` 寫法見上面 `progress`，有刻度的模式要讀得出數字。`date` 是讀到這個值的日期，這次沒看的模式留舊值和舊日期；早於 `date` 時首頁進度卡標「M/D 的資料」。
  - `done`【文字】選填：寫了 `at` 的節點全到、後面也沒有新節點時才寫，值是畫面上顯示的字（`已通關`、`最後一組`）。標了以後不再要求補節點，速查關卡全算打過，「先補誰的裝備」也不再算這個模式的關卡。還有節點沒到就標 `done`，建置會失敗；之後出了新內容，補節點時一起拿掉。
- `heroes`：角色代碼（要在 `heroes.json`）→ 現況，只列看過的角色。
  - `lv`：`"Max"`、`"5"`、`"1"`…；讀不清楚寫 `null`。`plus`：清單上的 +N；讀不清楚寫 `null`。
  - `gear`：有開角色詳情頁才寫。`slots` 六格（武器、頭盔、鎧甲、項鍊、戒指、鞋子）有穿 `true`、空的 `false`；`artifact` 有沒有帶神器；`spd` 速度（讀不清楚 `null`）；`sets` 看到的套裝名。
- 三態不能混：沒列的角色、沒有 `gear` 欄＝這次沒看，不能當成「全空」，也不能當成「沒缺」。

首頁「先補誰的裝備」（`web/src/content/priority.ts`）照這份排，`plan.json` 的 `plan` 有列的角色才排：

1. `tier`：done → now → next → later。done＝PVE 主力、裝備夠用了；會進排序代表又空了格子，所以最前。`need`（選填）寫先補到多少，只寫目標、不寫現在的數值，首頁和養成順序都顯示。
2. 有缺的在前：缺＝裝備格 `false`、`artifact: false`、`lv` 不是 Max（`null` 不算）。
3. 往後用到次數多的在前：往後看的速查關卡數＋`teams.json` 有她的隊數。往後看：深淵是分段總表裡含目前層那一段不低於目前層的速查關卡，加下一段全部；主線是目前 Episode 不低於目前進度的速查關卡，加下一個 Episode 全部。速查表沒列的樓層（預設隊）不算。關卡隊伍的名字用隊伍晶片那套對照（`names.ts` 的 `teamCodes`）。
4. 缺得多的在前：`false` 格數＋沒神器＋沒 Max。

沒有已知的缺、裝備又沒看的角色不排，另列「沒看過裝備」；沒缺的不列。`tier: now` 的一律露在外面、照 `plan` 的順序、寫 `need`；其餘照上面的排序收在「其他有空格或沒練滿的」，只寫缺什麼。

## 選對手配陣容：`matchups.json`、`mine/counters.json`

`ch-matchup` 那頁用的資料，查詢規則在 `web/src/content/matchup.ts`。

- `matchups.json`：`python -I -X utf8 tools/fetch_e7gw.py <空資料夾>` 重抓（約 5 分鐘）。`d` 是三隻防守，`n` 總場數，`hold` 守住的百分比（只有前 50 名有），`at` 那頁紀錄的日期，`a` 每列是三隻進攻角色、場數、勝場。每種防守只有最常用的十隊；E7GW 標未驗證的列不收。
- `mine/counters.json`
  - `arena.rules`：由上往下第一條符合的決定用哪隊，隊裡有人會被對面妨礙（`clash`）就看下一條（`team` 是 `mine/teams.json` 的 id，沒寫＝先換對手），`swap` 是［換下, 換上］。最後一條 `foes` 是空的。和 `ch-pvp` 的 `arena-pick` 選隊表要一致，改一邊另一邊也要改，`npm test` 會比。
  - 頁面的順序：四隻全同的 `records` → 三隻相同的 `records` → `arenaTeams` 用四隻的 `notes.use` 一起排。`rules` 只剩兩個用途：沒寫 `team` 的（先換對手）會擋下排隊，四隻都沒有對策可用時照它選隊。
  - `arena.clash`：不能排在一起的。`who` 在場會妨礙 `hurts`，對面有 `who` 時也不排 `hurts`；`foeOnly` 是只有 `who` 在對面時才算。
  - `arena.records`：有打贏紀錄的四對四。
  - `notes`：每隻對手的特點（`does`）、對策（`answer`）、可用的角色（`use`）、技能出處（`src`）。
  - `guess: true`：照技能說明推的，沒有對戰紀錄，畫面標「推論」。
- 練好＝`mine/snapshot.json` 裡滿等、裝備至少五件，所以練好新角色要更新快照，這頁才會推薦他。

## 會過期的句子：`mine/expires.json`

寫著「現在的你」的句子（「天秤之主目前 1 等」「你在第 29 階」）推進後會變錯。每條是 `{text, until}`：

- `text`：句子的一段原文，要能在 `chapters/`、`mine/plan.json`、`mine/teams.json`、`mine/gear.json` 的某個字串裡找到；找不到（已經改寫）建置會失敗，提醒刪掉這條。
- `until`：條件陣列，任一條成立就算過期，建置失敗並列出要重寫的句子。條件都比 `snapshot.json`。
  - `{"mode", "now"}`：寫的時候這個模式是 `now`，快照的進度改了就過期。
  - `{"mode", "at"}`：這個模式推到 `at`（同上一節的寫法）就過期。
  - `{"status"}`：照這次截圖寫的（值是快照的 `date`），快照的 `date` 換了就過期。

推進後永遠成立的句子（「你已經拿到專武」）不用列。能從快照算出來的（等級、空格、還差幾階）不要寫成句子，讓頁面算；這裡應該只剩很少幾條。重寫句子後，照新的寫法更新這條的 `text` 與條件，或不再會變錯就刪掉。

## 圖示：`icons.json`

`{"set": {套裝名: 路徑}, "slot": {部位名: 路徑}}`，順序照 `build/build.py`。

- 路徑相對於圖示資料夾，現在是 `web/public/assets/icons/`，例如 `"速度": "sets/setspeed.png"`、`"項鍊": "sets/gearnecklace.png"`。
- `convert.py` 從 `build/build.py` 讀出對照，再拿每張圖和舊程式嵌進頁面的 data: 網址比對，同一個檔才寫出。
- 下面這些圖不在 `icons.json`，由規則找檔：
  - 神器：`arts/<artifact_code>.webp`，名字用 `official/artlist_zh-TW.json` 對（`build/build.py:198-206`）。
  - 小頭像：`webp/<角色代碼>.webp`。
  - 截圖辨識的補充頭像：`face/<角色代碼>.webp`，從遊戲截圖裁的，只有辨識用，不顯示。
  - 大頭像：`w112/<角色代碼>.webp`，陣容成員和配裝角色都要有（`build/build.py:72-76`）。

## id 與連結

- 元素 id 只有一個命名空間：章節 id、條目 id、速查列的原條目 id（例如 `stage-A4-60`）、隊伍 id（`team-gvg-d1`）。另外還有 `render.js`／`plan.js` 執行時產生的 id，例如 `gear-<code>`、`plan-now`。
- 行內 `<a href="#id">` 與 `plan.json` 的 `src` 都指到這些 id。
- `refs`、`webrefs`、速查列的 `entry` 指到 `entries.json` 的 `id`。
- `rawQuotes.ids` 指到 `raw.json` 的 `id`。
- `members`、`code`、`nicknames[].code`、`nameCodes[].code` 指到 `heroes.json` 的 `code`。
- 角色勾選牆用的英雄是 `heroes.json` 去掉 `c0` 開頭的兩筆（劇情用的玫勒賽德絲，和 `c1005` 重複），共 394 隻（`build/content/build.py:222-237`）。

## `legacy.json`

原本給 `tools/roundtrip.py` 重建 `build/source.html` 用：舊內容裡被 `build/build.py` 換掉或拿掉、網站不再顯示的東西。網站不顯示它，但 `web/vite-content.ts`、`tests/content-load.mjs` 會讀、`validate.ts` 會檢查它的格式，刪了建置就失敗，所以階段 6 刪舊流程時留下來。要刪得連這三處一起改。

- `title`、`h1`、`sub`【文字】：`build/source.html` 的網頁標題、大標、副標。
- `footerParagraphs`：`build/source.html` 的頁尾只有 `site.json` 頁尾段落的前幾段。
- `chapters`：`build/source.html` 的章節順序。
- `chapterItems`：`build/source.html` 裡條目和網站不同的章節。字串是沿用網站同一章同 id 的條目，物件是只在舊頁面的條目。
  - 目前只有 `ch-roster`：舊頁面的 `my-teams` 是原本的陣容卡版本，含 7 張陣容卡、「裝備方向」一段、舊的柯柯那一條。網站版在 `chapters/ch-teams.json`。
- `dataChapters`：`data.json` 的 `chapters`。這是舊版攻略的章節清單，沒有東西會顯示它；原本存著是為了逐位元重建 `data.json`，現在沒有程式比對它（原條目的 `chapter` 照慣例仍填這份清單裡的 id）。

## TypeScript 檢查（計畫 2.3、2.4、2.6）

`npm test` 跑三組，`npm run typecheck` 跑 `tsc --noEmit`：

| 測試 | 內容 |
| --- | --- |
| `tests/content-checks.test.mjs` | 2.3：zod 格式加上取代舊建置中止條件的規則，一條規則一個測試，規則清單與對應的舊程式行號在 `validate.ts` 的 `RULES` |
| `tests/content-derived.test.mjs` | 2.4：衍生表格和 `tests/baseline/derived.json` 逐筆相同（`tables` 四張表、`mine`、`avatars`；`heroTitles` 是 D3 的名字裝飾，階段 3 做） |

程式在 `web/src/content/`，是純 TypeScript，不讀檔、不碰 React，階段 3 的網站直接 import：

- `schema.ts`：各檔的 zod 格式。【HTML】欄位在格式檢查時一起過白名單。
- `validate.ts`：`validateContent(內容, 圖示)` 回傳問題清單。
  - 檔案由呼叫端讀好傳進來（`tests/content-load.mjs`）。
  - 圖示只透過 `Assets` 介面問「有沒有這個檔、開頭幾個位元組」，圖示資料夾現在是 `web/public/assets/icons/`。
  - 任何一檔格式或白名單沒過，就不跑後面的規則。
- `derived.ts`：衍生表格。`stage.ts`：關卡筆記拆解。`inline.ts`：白名單。`py.ts`：Python 相容的小工具。

## 給 TypeScript 單元的注意事項

- 四捨五入：
  - 官方出場比重用 Python `f'{g:.0f}'`，是對二進位值做四捨六入五成雙。`official/stats.json` 裡深淵 120 層布里克是 44.5，頁面上顯示 `44%`。
  - JS 的 `(44.5).toFixed(0)` 是 `"45"`，要自己實作成雙。
  - `n >= total * hi` 用浮點數比，照抄即可。
- 正規式：
  - Python 的 `\d`、`\s` 認 Unicode，JS 的 `\d` 只認 ASCII。目前標題和引文的數字都是半形，但移植時要用明確的字元集，不要依賴 `\d` 的範圍。
  - 已移植的程式數字一律用 `[0-9]`。`validate.ts` 會擋下關卡標題與第一段引文裡的非半形數字，兩邊結果才會相同。
  - 空白用 `py.ts` 的 `WS`，範圍同 Python `str.isspace()`：比 JS 的 `\s` 多 `\x1c-\x1f`、`\x85`，少 `﻿`。`strip()` 也用這個範圍，不用 `String#trim`。
  - Python 的 `.` 只不吃 `\n`；沒開 MULTILINE 的 `$` 也會停在結尾的換行前。
  - 「隊伍在行首 6 字內」的位置是 Python 的字元數，要算 code point（`py.ts` 的 `pyLen`）。
  - 隊伍名單按長度排序時，長度是 Python 的字元數；名單都是 BMP 字元，和 JS 的 `length` 相同。
- 跳脫：要和 Python `html.escape(quote=True)` 相同，單引號是 `&#x27;`。
- 去重：搜尋問題用 `dict.fromkeys`，保留第一次出現的順序。
- 白名單：zod 檢查【HTML】欄位時用上面的白名單。React 解析器只需要支援這四條規則加 `&gt;`。
- `dropped` 和刻意刪除清單不影響輸出，逆向檢查驗不到，要靠 2.3 的檢查。
- zod 解析後的物件，鍵照 schema 的欄位順序排，和 JSON 檔不一定相同（例如 `gear` 的 `warn`、`mains`）。要照檔案順序就用原始 JSON。
- 速查列的拆解結果是凍結的（D4：存結果、檢查時對原文）。`aliases.json` 的 `teamNames` 改了，速查列不會自動跟著變。`roundtrip.py` 的 (b) 會用 `teamNames` 重拆一次，和 (a) 的凍結結果互相驗證。
