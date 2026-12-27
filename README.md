# 心海獸｜心理測驗收藏館

以原創心理測驗為入口，收藏不同時間的回答與理解。使用者可以在站內作答、主動分享結果，登入後自動保存，並選擇紀錄匯出給自己的 AI。

- 網站：https://heartsea-cloud-preview.blackdog14.chatgpt.site/
- 原始碼：https://github.com/Amemiyaminto/heartsea-mindseabeast
- 報告入口：[完成指南](docs/FINAL-SUBMISSION-GUIDE.md) · [五分鐘 Demo](docs/FINAL-DEMO.md) · [專案說明書](docs/report/PROJECT-REPORT.md) · [部署流程](docs/DEPLOYMENT.md) · [技術與合規答辯](docs/DEFENSE.md) · [FAQ](docs/FAQ.md) · [上傳檢查表](docs/REPORT-CHECKLIST.md)

**存取狀態：網站已依擁有者要求設為 Public；匿名 HTTPS 首頁與素材回傳 200，匿名讀取測驗紀錄回傳 401。GitHub 倉庫仍為 private，老師的原始碼讀取權須另行處理。** Google 已啟用；Email 仍為團隊信箱的登入連結測試。

## 專案目標與使用者

面向喜歡在社群分享心理測驗、又想保留結果的使用者，解決結果散落於不同頁面、容易遺失、重測難比較的問題。第一階段只做站內原創測驗，不自動抓取外站結果、不串接付費 AI 分析。

這是課程與品牌體驗原型，題庫尚未經信效度、常模或心理專業審查；結果供自我探索，不作醫療診斷、能力評選、人格定論或感情配對率。

## 功能與內容

| 分類 | 測驗 | 規則 |
| --- | --- | --- |
| 關係互動 | 你會怎麼，把一個人放進心裡？ | 18 道原創情境題、六種靠岸故事，保留同分 |
| 個性人格 | 個性與行為探索 | 12 題，保留原有計分與歷史 |
| 情緒壓力 | 情緒與壓力覺察 | 12 題，非臨床篩檢 |
| 關係互動 | 人際互動偏好 | 12 題、四個偏好面向 |
| 戀愛探索 | 戀愛相處偏好 | 12 題，單身也可回答，不計配對率 |
| 價值優勢 | 核心價值觀探索 | 12 題，不由價值推論能力 |
| 工作興趣 | 工作環境偏好 | 12 題，不作職業適任評估 |

首頁與測驗館目前顯示七份心理探索（harbor、self、emotions、relationships、romance、values、work）。心海默契朋友遊戲暫時隱藏。後端保留十份不可覆寫發布內容，其中兩份為舊版歷史；朋友遊戲不納入匿名心理測驗統計。十二心源的新作答入口已撤下；舊結果、草稿與版本不因改版刪除或重算。

- 首頁與測驗館都直接顯示全部七份測驗；分類／搜尋涵蓋完整清單。頁首五個入口（首頁、心理測驗、自我覺察、我的紀錄、帳號），手機提供折疊選單與三項底部導覽。
- 作答可返回或略過，缺答不當零分；完成後保存題目、答案、結果及題庫／計分／文案版本。重測新增一筆。
- 登入後自動載入本人結果並保存新作答，所有結果使用同一份本人紀錄，可從「我的帳號」小卡或「我的紀錄」回看。
- 分享入口預設不附私人結果；結果圖／文字由本人操作，分享不包含 Email、帳號或逐題答案。
- 選取紀錄下載 AI 可閱讀的 Markdown／JSON；預設不附每題答案，不自動傳給外部 AI。
- 自我覺察列於主選單，花園保留於次要入口，角色提供品牌陪伴；不影響測驗計分。

## 系統拓撲圖

```mermaid
flowchart TD
  U[手機／電腦瀏覽器：原生前端]
  L[裝置暫存與 PNG／Markdown／JSON 輸出]
  W[Sites／Cloudflare Worker：靜態檔與同來源代理]
  A[Supabase Auth：會員驗證與權杖]
  G[Google OAuth／Email Magic Link]
  E[Supabase Edge Function：權限與後端計分]
  R[固定操作 RPC v4：原子交易與版本保護]
  P[(Supabase PostgreSQL：heartsea 私有資料表與 RLS)]
  U <-->|暫存與主動匯出| L
  U -->|HTTPS API 與會員權杖| W
  U <-->|登入| A
  A <-->|外部驗證／寄信| G
  W -->|固定目的地代理| E
  E -->|驗證身分| A
  E -->|伺服器專用憑證| R
  R --> P
```

[報告拓撲圖 PNG（RPC v4）](docs/report/architecture.png) · [Mermaid 原稿](docs/report/architecture.mmd)；暫藏的邀請流程見 [心海默契](docs/FRIENDSHIP.md)

[獨立系統拓撲圖 SVG](docs/report/system-topology.svg)可另輸出高解析 PNG 與嵌入中文字型的向量 PDF：

```bash
python scripts/build-topology.py \
  --font-dir /path/to/report-fonts \
  --output outputs/topology
```


目前主要資料庫是 Supabase PostgreSQL。manifest 內的 D1 綁定僅保留作回復用途，不在上述正式會員資料請求路徑。

## 技術選擇

| 層級 | 使用技術 | 用途 |
| --- | --- | --- |
| 前端 | HTML、CSS、原生 JavaScript | 單頁路由、互動與響應式 |
| 視覺 | SVG、Canvas、WebP | 海洋裝飾、插畫與分享圖 |
| 原生動態 | CSS keyframes、Web Animations API、requestAnimationFrame | 潮汐／微光、換題、選項波紋、結果展開 |
| 網站託管 | Sites 管理的 Cloudflare Worker | 靜態檔與同來源 API 代理 |
| 會員 | Supabase Auth、Google OAuth、Email link | 託管驗證，不自行保存密碼 |
| 後端／資料 | Supabase Edge Function、PostgreSQL、固定 RPC | 後端計分、本人資料與交易 |
| 開發／驗證 | Node.js、esbuild、Node test、SQLite 測試資料庫 | 封裝與自動化驗證 |

沒有使用 React／Vue 或付費 AI API。esbuild 是建置工具，不是前端 UI 框架。

## 響應式與原生動態

以桌面 1440px、手機 390px 作報告展示基準；CSS 依實際視窗調整導覽、卡片、題目與按鈕。桌面採汐羽寬幅主圖，1100px 以下改成完整插畫在上、文字在下；頁首保留正常文件流。六大分類花邊按鈕、測驗卡片與細金線按鈕採一致間距，手機維持單欄。改版紀錄見 [COLLECTION-REDESIGN.md](docs/COLLECTION-REDESIGN.md)。

背景使用原創緩慢潮汐、漂浮微光與窗邊光線；選項即時波紋，結果圖依序展開。裝飾不攔截點選、不延遲提交。頁尾可暫停背景動態，系統減少動態效果、強制色彩與背景分頁會減少或停止裝飾工作。換題回到新題目，同題保存保留捲動與焦點。

目前有程式／服務端驗證；真實手機畫面、Google 登入往返及原生分享仍待實機驗收，不宣稱已取得完整無障礙認證。

## 資料保存與權限

- 新作答送答案、題庫版本與提交 ID，由後端重算，拒絕採信前端提供的分數或角色名稱。
- Supabase 的 heartsea schema 有十二個受 RLS 保護的資料表，含題庫、結果模板、作答、逐題答案、偏好、完整備份、管理員與刪除標記。
- 後端仍以驗證後的會員 ID 限制查詢。伺服器專用角色能繞過 RLS，所以不能只依賴前端或單靠 RLS 宣稱絕對安全。
- 同一提交重送不重複新增；完整備份採 revision 比對；刪除結果同時清理舊備份並留下最小標記，防止舊裝置重建。
- 佇列依帳號隔離，連線失敗保留內容並有限次重試；收到伺服器確認才顯示成功。匿名使用的結果暫存於裝置。
- 登入前說明自動保存範圍，可停止新記錄或刪除應用資料。統計獨立選擇，新帳號預設關閉。
- 應用管理者只看至少十個不同帳號、另行選擇參與且經小樣本抑制的彙整統計。維運者的技術權限不同，非端對端加密。
- Supabase service-role key 僅在 Edge 平台；不放瀏覽器、Git、報告或簡報。

## 心海默契朋友遊戲（暫時隱藏）

目前首頁、分類、搜尋與建立／分享入口已隱藏，舊 #friend 連結回到測驗館。已保存紀錄仍可查看、匯出與刪除。程式與資料保留，待連線流程確認後再依使用者要求恢復；此調整沒有刪表、撤銷所有邀請或變更網站存取權。

先選出願意分享的日常偏好，再建立有效 30 天的邀請。朋友登入並完成所有選題後，後端才回傳命中題數與答案差異；邀請和作答結果都在原本的「我的測驗紀錄」自動保存。刪除建立者的邀請紀錄會撤銷連結，朋友已保存的結果由本人管理。原始答案不放網址，不提供公開排行榜；命中率不代表友情品質或感情契合度。操作、資料與驗證見 [FRIENDSHIP.md](docs/FRIENDSHIP.md)。

## 本機啟動與檢查

需要 Node.js 22.13 以上，建議使用已驗證的 Node 24.x。

```bash
git clone https://github.com/Amemiyaminto/heartsea-mindseabeast.git
cd heartsea-mindseabeast
npm ci
npm test
npm run check
npm run dev
```

開啟 http://localhost:5173。npm run dev 是靜態前端預覽，沒有正式會員 API；登入與跨裝置功能需在已設定的正式服務驗收。後端測試使用暫時 SQLite 與測試身分，不寫正式會員資料。

## 建置與部署流程

目前流程為「Cloud 修改 → 檢查測試 → GitHub 提交 → 同一 commit 建置封裝 → 必要時更新 Supabase → Sites 儲存版本並發布 → 驗收」。完整逐步說明見 [目前部署流程](docs/DEPLOYMENT.md)，可直接複製的 Bash 與平台參數見 [部署指令速查](docs/DEPLOYMENT-COMMANDS.md)。Sites 發布是平台工具流程，不是 npm run deploy。

先確認修改已提交；以下只做測試與封裝，後端有變更才另執行 npm run build:supabase：

```bash
set -e
test -z "$(git status --porcelain)"
npm run check
npm test
git push origin main
npm run build
test -z "$(git status --porcelain)"
tar -czf outputs/heartsea-site.tar.gz -C outputs/deploy .
git rev-parse HEAD
```

命令用途：檢查測試後同步已提交的來源，建置並封裝網站，最後顯示來源 SHA；它們不會自行完成網站發布。文件更新不必重發網站或後端。

實際平台發布依序為：

1. 需要更新後端時，以 Supabase 部署工具發布 outputs/supabase/heartsea-api.mjs，維持 verify_jwt=true。
2. 以已授權 Sites 來源工具同步相同 commit；既有 project_id 與存取範圍保留。
3. 平台儲存相同 commit 與封裝檔，執行符合目前存取範圍的部署流程，直到回傳 succeeded。
4. 核對部署版本與程式來源，在不帶維運憑證的瀏覽器檢查正式網址；另做教師存取與會員驗收。

完整設定、實際工具參數、首次資料庫遷移注意事項及下線方式見 [DEPLOYMENT.md](docs/DEPLOYMENT.md)。現行會員設定與限制見 [MEMBERSHIP-SETUP.md](docs/MEMBERSHIP-SETUP.md)；不要把建置成功、GitHub 推送成功或擁有者可存取當成已公開部署完成。

## 專案結構

```text
dist/                       前端、樣式、插畫、分享圖程式
  story-core.js             18 題原創情境與計分規則
  story-ui.js / story.css    靠岸故事互動與結果
  collection-*.js            測驗館、分類與選擇性匯出
  test-history-*.js          不可變結果快照
  member-*.js                驗證、完整備份與帳號綁定
  sea-motion.*               原生海洋動效與資源清理
server/                     驗證、API、後端計分、固定 RPC adapter
supabase/                   Edge Function 入口與追加遷移
drizzle/                    D1 回復模式的結構／遷移
scripts/                    建置、檢查與固定題庫發布工具
tests/                      前端控制器、計分、HTTP 與資料保護測試
docs/                       部署、來源、報告與排錯文件
```

輸出、密鑰、.env、私人備份與會員資料不進 Git。新增題庫要追加發布版本，不覆寫舊題庫或凍結結果。裝置資料鍵維持相容。

## 報告時的操作路由

| 畫面 | 路由 |
| --- | --- |
| 首頁、測驗館 | #home、#tests |
| 靠岸故事說明、作答、結果 | #story/intro、#story/play、#story/result |
| 舊測驗說明、作答、結果 | #intro/romance、#play/romance、#result/romance 等 |
| 心海默契（暫藏） | 舊 #friend 連結回到 #tests |
| 我的紀錄、單份快照 | #self-map/tests、#test-record/紀錄編號 |
| 帳號收藏、帳號設定、隱私說明 | #member、#member/settings、#privacy |
| 自我覺察、花園 | #awareness、#garden |

四分鐘不用答完 18 題。現場演示兩題、響應式與動效，再明確切到報告前完成的示範結果，避免把兩題說成完整計分；詳見 [五分鐘排練稿](docs/FINAL-DEMO.md)。

## 常見排錯 FAQ

已整理 35 種情境，包含現象、可能原因、排查步驟與恢復判準，另附 8 項演練計畫與問題回報範本。情境推演不代表已在正式站執行故障測試。

| 問題 | 先檢查 |
| --- | --- |
| 老師打不開網站 | 是否使用正確公開網址；Sites Public 狀態與無痕視窗存取 |
| 老師看不到 README | GitHub private 狀態與教師讀取權 |
| git push 後沒更新 | 是否完成 Sites 來源同步、相同 commit 的建置與正式部署 |
| 本機會員 API 失敗 | npm run dev 僅為靜態前端預覽 |
| Google callback 錯誤 | OAuth URI、Supabase Site URL、允許返回網址與測試帳號 |
| Email 沒收到驗證碼 | 現站採登入連結，預設寄信仍限團隊測試 |
| 換題後選項不在眼前 | 新版題目識別與捲動邏輯；重新整理但不清除私人資料 |
| 背景沒有動 | 頁尾暫停、系統減少動態效果或分頁不可見 |
| 儲存失敗 | 網路、帳號、provider 設定、服務狀態與版本衝突；先保留佇列 |
| 換裝置沒有紀錄 | 是否同一會員 ID、原裝置是否已收到伺服器儲存確認 |
| 裝置儲存空間不足 | 先保留分頁並匯出可見結果，未確認前不清除網站資料 |
| health 回 401 | 現行匿名受保護端點的預期行為；另驗證公開首頁與會員讀寫 |
| 手機分享失敗 | 改用 PNG 下載或長按預覽；正式報告前實機測試 |

完整原因與處理方式見 [FAQ.md](docs/FAQ.md)。

## 來源、AI 協作與使用限制

- 題目、故事和計分展示為 Codex 輔助撰寫的原創探索。參考社群測驗的體驗形式，不複製 Gravity Check 的題庫、角色名稱、素材或原型公式。
- Logo／角色設定由專案提供，插畫有 AI 延伸紀錄；不因列出來源就代表已完成全部授權確認。公開前需確認素材使用權及課程的 AI 揭露規定。
- 本次沒有登入台灣雲端書庫或引用其書籍題庫，不把未讀過的書列成來源。
- 參考與創作紀錄：[測驗內容與來源](docs/TEST-COLLECTION.md)、[原創故事](docs/STORY-QUIZ-CONCEPT.md)、[品牌素材](docs/brand/README.md)、[插畫提示紀錄](docs/ILLUSTRATION-PROMPTS.json)。
- 尚未指定本專案的開源授權。可查閱原始碼不代表可以任意重製品牌素材或商業使用；依個別素材與套件授權處理。
- 沒有正式信效度／常模、完整心理專業審查、法遵或資安認證，不宣稱百分之百安全、臨床有效或永久零費用。

## 驗證狀態與下一步

程式自動化、來源檢查、兩端建置與服務端題庫／交易檢查曾通過；它們不等於真人瀏覽器、公開存取或跨裝置驗收。上傳資料包會附本次命令與版本驗證紀錄。

報告前尚須親自完成：公開網站的真人瀏覽器驗收、GitHub 教師讀取權、1440px／390px 和手機實測、Google 登入與回看、示範截圖／短錄影、素材與 AI 揭露。未完成項目不可填成通過。

## 評分後維護

確認老師不再需要查驗後，可改回私人或取消網站發布，保留報告與指定 commit。不要把網站下線誤當成資料庫與所有已下載資料已刪除；是否刪除會員資料另行處理。


## 測驗解讀與互動更新

七份原創測驗附三十個面向的生活解讀、確認提問與三步小實驗。作答可查看章節與真實完成題數、點題號回看；未答不作零分。計分、題庫與歷史快照維持原樣。自選 AI 匯出另附有版本的閱讀指南，預設不含逐題答案。

- [內容審查、來源、介面參考與後續驗證規劃](docs/QUIZ-CONTENT-REVIEW.md)
- [本輪公開頁面查核紀錄](docs/QUIZ-RESEARCH-SOURCES.json)
- 網站入口：`#test-methods`。心理學概念參考不代表本測驗已通過信效度驗證。


## 依 JoinX 文章整理的完整部署流程

[完整流程](docs/DEPLOYMENT.md)涵蓋五個開發階段與實際上線、網域／HTTPS、資料遷移、公開發版、驗收、效能、備份監控、回復與 SEO。現有 Sites 平台已提供網域／憑證，不需為本專案自行架設 VPS／Nginx。公開站更新採 save_site_version → deploy_site_version，保留目前 Public 範圍。

目前保留 noindex,nofollow，未配置自動備份／外部監控／GitHub Actions 自動部署，尚未做負載及真人效能測試；這些是後續計畫，不能列為已完成。[匿名查驗紀錄](docs/report/public-deployment-check.json)只涵蓋唯讀 HTTP，不等於完整會員與實機驗收。
