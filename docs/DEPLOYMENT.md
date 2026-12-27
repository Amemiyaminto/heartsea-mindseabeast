# 心海獸目前的部署流程

更新與查核：2026-12-27。本文件先說明目前實際採用的發布順序，再保留環境、資料庫、驗收與維護的完整說明。參考 JoinX〈網頁開發實戰手冊：從前端技術到網站部署的完整流程〉的開發生命週期，以心海獸實際設定重寫；未複製文章正文，也不代表原作者替本專案審查或背書。

參考文章：https://joinx.co/article/web-development-in-practice/

網站：https://heartsea-cloud-preview.blackdog14.chatgpt.site/

原始碼：https://github.com/Amemiyaminto/heartsea-mindseabeast

**目前網站已公開，GitHub 倉庫仍為私人。** 本次 Sites 原生查詢確認狀態 active、access_mode=public，第 43 版部署 succeeded；該版本來源為 `bfbaa46920e5f28cd49f51a09550dd70b167f180`。後續報告文件有更新，並不等於重新發布了網站程式。本次只產生文件與執行唯讀查驗，沒有重建資料庫、重部署後端或修改公開範圍。

需要可複製的命令與參數時，請另看 [部署指令速查](DEPLOYMENT-COMMANDS.md)。

## 目前流程總覽：由修改到公開上線

```text
Codex Cloud 修改程式
  → 檢查與測試
  → Git 提交並推送 GitHub
  → 用同一個 commit 建置網站／封裝
  → 必要時更新 Supabase 後端或追加遷移
  → 同步同一份來源到 Sites
  → Sites 儲存版本並部署到既有 Public 網站
  → 確認部署成功、公開存取與會員功能
  → 保存版本紀錄，準備課堂展示
```

上線後的服務路徑是「使用者瀏覽器 → Sites／Cloudflare Worker → Supabase Auth／Edge Function → RPC／PostgreSQL」。自己的電腦和 Codex Cloud 開發伺服器都不需要持續開著充當正式主機。

### 步驟 1：取得來源並確認本次修改範圍

在 Codex Cloud 的 /workspace/heartsea-mindseabeast 工作。首次取得專案才 clone、npm ci；已有工作區先檢查 git status，保留未提交內容。既有 Supabase 專案繼續沿用，不為每次發布重新建表。

### 步驟 2：執行檢查與測試

執行 npm run check、npm test，先修正失敗項目。前端版面可用 npm run dev 預覽；這個靜態預覽沒有正式會員 API。真人 Google 登入、手機與跨裝置回看仍要在完整服務環境驗收。

### 步驟 3：提交程式並推送 GitHub

檢查差異，只加入本次要發布的來源檔，提交後推送 main。保留完整 commit SHA；GitHub 是原始碼倉庫，push 不會自動更新 Sites，現階段也沒有 GitHub Actions 自動部署。

### 步驟 4：從已提交來源建置並封裝

確認工作目錄乾淨後執行 npm run build，再將 outputs/deploy 封裝成 outputs/heartsea-site.tar.gz。建置後再次確認已追蹤來源未改動，讓 commit、產物與待發布版本一致。確切命令見第十節。

### 步驟 5：依變更決定是否更新 Supabase

| 本次改動 | 需要的發布動作 | 注意事項 |
| --- | --- | --- |
| README、PDF、報告文件 | 更新 GitHub／交付檔案即可 | 不必為文件改動重發正式網站 |
| 前端文字、圖片、CSS、互動或 Sites Worker | 建置封裝，更新 Sites | 沿用現有 Auth 與資料庫 |
| Supabase Edge API 邏輯 | 額外 build:supabase，再部署 heartsea-api | verify_jwt=true；確認 ACTIVE |
| 資料結構、固定題庫或 RPC | 評估相容性後追加遷移／發布新版本 | 保留舊資料與結果，不覆寫已發布題庫 |

互相依賴的後端與前端應先規劃相容性，通常先部署相容的新增後端，再發布使用它的前端；不能假設一次 Sites 發布就會同步更新資料庫。

### 步驟 6：同步 Sites 來源並儲存版本

使用已授權的 Sites 來源工具同步第四步同一個 commit；再以 sites.save_site_version 傳入原 project_id、完整 commit_sha 與 archive 絕對路徑，取得 version_id。平台工具參數不是 Bash 指令，短期憑證不寫入程式或報告。

### 步驟 7：正式發布並確認 succeeded

以 sites.deploy_site_version 發布剛取得的 version_id，沿用 Public。若仍為 pending／building／publishing，就查詢同一個 deployment_id；只有 succeeded 才記為發布成功。失敗時保留版本與錯誤續查，不盲目另發多版。

### 步驟 8：驗收公開網站與會員紀錄

先做匿名首頁、session、私人 API 保護檢查，再以測試帳號完成 Google 登入、整份作答、回看、匯出與分享；確認儲存後換裝置回看。用 1440px／390px 及實體手機確認響應式、按鈕、選單與原生動態。HTTP 成功不等於這些操作都已驗收。

### 步驟 9：記錄發布與課堂交付

保存公開網址、來源 commit、Sites 版本、部署結果與實測證據。老師查 GitHub README 時需要私人倉庫讀取權。若評分後要下線，再另決定取消發布或改私人；目前未排定自動下線，網站下線也不會自動刪除 Supabase 資料。

### 本次查核摘要

| 項目 | 查核結果 | 能證明的範圍 |
| --- | --- | --- |
| Sites 平台 | active、Public，第 43 版 succeeded | 既有站台部署與存取設定 |
| 匿名首頁 | HTTP 200，包含心海獸文字 | 可取得公開 HTML |
| 匿名 /api/session | HTTP 200、signedIn=false | 訪客未被當作會員 |
| 匿名 /api/attempts | HTTP 401 | 會員紀錄未對匿名開放 |

本次不重做會員寫入、真人 OAuth、裝置效能或災難還原測試；下方完整說明中的其他既有查驗，仍以其原始紀錄為準。精簡狀態證據見 [目前部署查核](report/current-deployment-status.json)，常見問題見 [FAQ](FAQ.md)。

## 一、文章的流程如何對應心海獸

| 開發階段 | 心海獸的實際工作 | 可交給老師的成果 |
| --- | --- | --- |
| 釐清需求 | 確定站內測驗、帳號收藏、分享、結果匯出；不自動收集外站結果 | README 的目標、使用者、功能與限制 |
| 原型與架構 | 規劃手機／電腦動線、角色水彩風格、API 與資料歸屬 | 響應式畫面、系統拓撲圖、資料說明 |
| 實作與版控 | 原生前端、固定計分、帳號服務，Git 保存版本 | GitHub 原始碼與 commit 紀錄 |
| 測試與修正 | 自動化邏輯／服務測試，加上待補的真人與裝置測試 | 測試紀錄、1440px／390px 實測與截圖 |
| 發布與維護 | 建置、發布、開放瀏覽、驗收、備份與回復規劃 | 本部署文件、公開網址、FAQ 與下線紀錄 |

這是五個相連的階段。購買網域、使用特定框架或安裝 Nginx 不是每個網站都必須做的事，應以實際架構說明。

## 二、需求、頁面與驗收目標

心海獸提供七份站內原創測驗、六個分類。使用者選擇主題、作答、看結果；登入後保存每次快照，可回看、分享測驗入口、下載結果文字供自己使用的 AI 分析。

主選單是首頁、心理測驗、自我覺察、我的紀錄與帳號。我的帳號採插圖小卡，每次結果有查看、匯出與分享三個操作；帳號設定保留停止記錄與刪除。心海默契目前隱藏，不列為現場連線展示。

驗收應檢查：缺答不當零分、答案可回看、重測另存、舊版本不覆寫、只可讀本人紀錄、匯出與分享不自動附上所有私人答案。原創心理探索尚未經信效度驗證，不能以完成部署宣稱診斷、職涯適任或配對準確率。

## 三、選擇主機與規劃系統架構

![心海獸系統拓撲圖](report/architecture.png)

| 層級 | 實際採用方式 | 部署時負責什麼 |
| --- | --- | --- |
| 前端 | HTML、CSS、原生 JavaScript、SVG、Canvas | 作答、響應式、原生動態、結果與主動匯出 |
| 網站託管 | Sites 管理的 Cloudflare Worker | 發送靜態檔，代理同來源 /api 請求 |
| 會員驗證 | Supabase Auth ＋ Google／Email link | 登入、使用者權杖與身分驗證 |
| 後端 | Supabase Edge Function heartsea-api | 權限檢查、後端計分、固定資料操作 |
| 資料庫 | Supabase PostgreSQL、heartsea schema、RLS | 題庫、逐題答案、快照、偏好、刪除標記 |
| 版本與建置 | GitHub、Node.js、esbuild | 保存原始碼、測試與封裝；不是網站主機 |

瀏覽器的會員請求帶自己的權杖，經 Worker 固定代理到 Edge API，再由驗證後的會員身分與固定 RPC v4 操作資料庫；v4 沿用既有 v3／v2／v1 行為。瀏覽器不持有資料庫服務角色金鑰。

manifest 保留 D1 綁定作回復用途，目前會員請求走 Supabase。不要將測試用 SQLite 畫成正式資料庫，也不要把部署產物中的 wrangler.json 說成另外自行架設了一台主機。

## 四、準備開發環境與取得原始碼

本專案需要 Node.js 22.13 以上，目前使用 Node 24.22.3。可在 Codex Cloud 的專案終端執行，不需要讓自己的電腦一直連線當主機。GitHub 為私人，須先用有讀取權的帳號取得來源。

```bash
git clone https://github.com/Amemiyaminto/heartsea-mindseabeast.git
cd heartsea-mindseabeast
npm ci
```

npm ci 依 package-lock.json 安裝版本，便於重現。若專案已存在，先確認 git status 與目前分支，保留未提交修改；不要重複 clone 到現有資料夾或任意重設 HEAD。

```bash
node --version
git status
git log -1 --oneline
npm run dev
```

開發預覽預設為 http://localhost:5173。它只提供前端，不包含正式登入 API；因此開發預覽不能代替會員驗收。停止這個開發伺服器不會讓已發布的 Sites 網站下線。

## 五、前後端開發與版本控制

前端將路由、題目、插畫、閱讀內容與會員介面分開；CSS 負責響應式，原生 details、Web Animations API 與 CSS 產生互動。沒有採用 React／Vue；esbuild 是建置工具。

新作答由後端固定發布題庫重算，不能相信瀏覽器傳來的分數。結果保留題目、答案、計分版本與快照；新題庫需另發版本，不覆寫已發布內容。閱讀指南另標版本，不寫回舊結果。

小幅修改可依目前 main 流程提交；較大功能建議開分支並檢查差異。現階段沒有配置 GitHub Actions 自動部署，不要把手動推送說成已建立 CI/CD。

```bash
git diff --check
git status
```

檢查後只加入實際修改的程式與文件，不加入 .env、權杖、私人備份或 outputs。提交及發布範例見第十節。

## 六、測試、除錯與建置

先執行自動化檢查：

```bash
npm run check
npm test
```

check 驗證前端來源與素材；test 涵蓋計分、缺答、歷史、控制器、帳號隔離與服務端等項目。部分使用模擬環境或暫存 SQLite，不會寫入正式會員資料，也不代表真實手機／OAuth／心理效度已驗證。

僅網站修改時：

```bash
npm run build
```

需要更新 Supabase 後端時，另外建置：

```bash
npm run build:supabase
```

| 產物 | 用途 |
| --- | --- |
| outputs/deploy/dist/client | 網站 HTML、CSS、JavaScript 與插畫 |
| outputs/deploy/dist/server/index.js | Sites Worker 入口 |
| outputs/deploy/.openai/hosting.json | 既有 Site 身分與綁定 |
| outputs/deploy/dist/server/wrangler.json | 建置產生的 Worker 資產設定 |
| outputs/supabase/heartsea-api.mjs | 需更新後端時使用的 Edge 封裝 |

建置成功只是產生檔案。GitHub 推送成功是保存來源；兩者都不能單獨當成正式部署成功。

## 七、正式資料庫與會員驗證設定

目前 Supabase 資料表、RPC 與固定題庫已建立，**既有環境不應為了報告刪表或重新初始化**。程式保留十份發布內容，包含七份現行測驗、兩份舊版與隱藏朋友遊戲；正式 schema 已有十二張 RLS 資料表。

全新環境才按追加遷移順序套用：

1. 20261204034008_heartsea_members_data.sql：初始資料與操作。
2. 20261204085217_heartsea_learning_consent_rpc.sql：設定、學習與相容操作。
3. 20261212152217_heartsea_unified_records.sql：統一紀錄與刪除標記。
4. 20261221064419_heartsea_friend_invites.sql：邀請相容與 RPC v4。

新環境還須以專案的固定發布流程核對題庫／結果模板與原始碼一致。遷移與題庫是不同層；不可把本地測試 SQLite 直接匯入 PostgreSQL。套用前依變更內容評估備份與相容性，套用後確認 RLS、服務專用權限與必要操作，再接正式流量。

| 設定名稱 | 放置位置與規則 |
| --- | --- |
| MEMBER_AUTH_PROVIDER=supabase | Sites 執行環境 |
| MEMBER_DATA_PROVIDER=supabase | Sites 執行環境，與 Auth 模式一致 |
| SUPABASE_URL | Sites 使用的 Supabase 專案網址 |
| SUPABASE_PUBLISHABLE_KEY | 用戶端可用的公開金鑰，仍需正確權限 |
| MEMBER_EMAIL_MODE=link | 現站使用登入連結，不是 OTP |
| MEMBER_EMAIL_TEST_ONLY=true | 現行 Email 收件仍為團隊測試範圍 |
| SUPABASE_GOOGLE_ENABLED=true | 已設定的 Google 入口 |
| SUPABASE_SERVICE_ROLE_KEY | 僅由 Supabase Edge 平台注入；不放前端或 Git |

Supabase 專案網址是 https://awikcjgkfmfqrywaceic.supabase.co 。Google OAuth 的 callback 使用該專案的 /auth/v1/callback，實際值以 Dashboard 顯示為準；Supabase Site URL 與 Redirect URLs 要允許正式網站及 /#member 返回位置。Google 若仍是測試狀態，另確認示範帳號被允許。

公開網站不會解除 Google OAuth 的測試限制，也不會讓 Supabase 預設 Email 自動變成任意收件者的正式寄信服務。後續若擴大 Email 登入，另處理 SMTP、寄件者與網域驗證。

## 八、發布 Edge API：只在後端有修改時執行

目前採已授權 Supabase 部署工具，不是把下列工具名稱貼進 Bash。讀取已建置的 heartsea-api.mjs，以完整程式內容送出：

```json
{
  "project_id": "awikcjgkfmfqrywaceic",
  "name": "heartsea-api",
  "entrypoint_path": "index.mjs",
  "files": [{"name": "index.mjs", "content": "完整建置程式內容"}],
  "verify_jwt": true
}
```

工具為 supabase.deploy_edge_function；content 是替換欄位，不是可直接執行的中文字。確認平台回傳 ACTIVE、JWT 檢查維持啟用。既有部署紀錄為 v12；本次沒有重發 Edge，也沒有重新查核所有後端交易。只有樣式或文件變動時不必重發後端。

## 九、網域、DNS、HTTPS 與伺服器環境

目前使用平台提供的 heartsea-cloud-preview.blackdog14.chatgpt.site。它是固定發布網址，不是要求自己電腦持續開機的本機預覽。

- 網域與 DNS：現有網址由平台提供，不需額外購買網域，也不需要虛構主機 IP 或自行設定 A 紀錄。
- HTTPS：平台管理憑證與 TLS 連線，本次匿名 HTTPS 讀取首頁成功。沒有自行安裝 Let's Encrypt 或執行 Nginx 憑證命令。
- 伺服器配置：由 Sites 管理 Worker，由 Supabase 管理 Edge／PostgreSQL。沒有本專案自行維護的 Apache、Nginx、VPS 或 Docker 主機。
- 若日後要自訂網域：先取得網域並透過 Sites 的自訂網域工具綁定，再依平台實際回傳的 DNS 紀錄設定、驗證憑證；不要套用不適合此託管平台的固定伺服器 IP 範例。更換網域後需同步更新 OAuth 返回位置與正式分享網址。

## 十、同步來源、封裝並發布 Sites

若更換公開網域，除了 Auth 返回網址與分享網址，還須更新 server/supabase-edge.mjs 的固定 SITE_ORIGIN 並重新部署相容後端。網域綁定方式以平台當時實際支援能力為準。

以下是 Bash 命令範例。git add -u 只加入已追蹤檔案的修改；新增檔案須檢查後個別加入。若沒有變更，不必為了報告硬做一次空提交。

```bash
git status
git diff --check
git add -u
# 新增檔案請經檢查後個別 git add。
git diff --cached --stat
git commit -m "Prepare Heartsea release"
git push origin main
```

已提交修改後再建置封裝。下面檢查只會停止流程，不會刪除尚未提交的內容；若建置改動了已追蹤來源，先確認並提交，再重新建置。

```bash
set -e
test -z "$(git status --porcelain)"
npm run build
test -z "$(git status --porcelain)"
tar -czf outputs/heartsea-site.tar.gz -C outputs/deploy .
git rev-parse HEAD
realpath outputs/heartsea-site.tar.gz
```

然後在 Codex 已授權的 Sites 工具中完成發布：

1. sites.get_site 取得原 project_id、目前瀏覽範圍與站台資訊。
2. sites.create_source_repository_write_credential 取得短期來源寫入權限；憑證只留記憶體並經隱藏 stdin 使用，不放 Git、檔案、命令列或報告。
3. 透過 Sites 來源工具同步同一個完整 commit SHA 至站台來源分支。GitHub origin 與 Sites 來源是兩個位置，不能只推一邊。
4. sites.save_site_version 送出 project_id、完整 commit_sha 與封裝檔的絕對路徑，取得 version_id。
5. sites.deploy_site_version 送出同一個 project_id 與 version_id，沿用目前 Public 範圍。
6. 若回傳 pending／building／publishing，查詢該 deployment_id；直到 succeeded 或 failed。失敗時使用既有版本／部署資訊續查，不盲目重複發版。

目前 project_id：appgprj_6ae429f1e6408191a5782ec60242d899。

```json
{
  "project_id": "appgprj_6ae429f1e6408191a5782ec60242d899",
  "commit_sha": "本次完整 Git commit SHA",
  "archive": "/專案絕對路徑/outputs/heartsea-site.tar.gz"
}
```

上例對應 save_site_version。部署時改用其回傳的 version_id，不把 commit SHA 當成 version_id。所有產物必須出自同一份已提交來源。

目前是公開站，後續發版不要誤用專供 owner-private 的部署流程。文件更新本身可只推 GitHub；沒有網站程式變動時不需為了改 PDF 另行重部署。

## 十一、公開瀏覽與 GitHub 教師查驗

擁有者已明確要求網站公開。Sites 存取設定為 access_mode=public，網址不變；會員資料依舊需要登入。若未來需要重新設定，使用 sites.update_site_access 指定原 project_id 與 Public 範圍，不要因此修改會員權限。

GitHub 目前仍是私人。若老師接受授權讀取，可依課程規則邀請老師的 GitHub 帳號並確認接受；若要求公開原始碼，另經擁有者決定，檢查 Git 歷史、密鑰及素材授權後再改倉庫可見性。網站公開與原始碼公開不會互相自動變更。

## 十二、上線後驗收與本次實際查驗

本次以未帶帳號 Cookie、Authorization 或維運跳過憑證的 HTTPS GET 查驗：

| 位置 | 實際結果 | 能證明的範圍 |
| --- | --- | --- |
| 首頁 / | HTTP 200，回傳心海獸 HTML | 匿名可取得公開首頁；非完整瀏覽器操作驗收 |
| Logo 靜態檔 | HTTP 200 | 公開素材可取得 |
| /api/session | HTTP 200、signedIn=false | 匿名訪客未被誤認為會員 |
| /api/attempts | HTTP 401 | 匿名讀取測驗紀錄受阻擋 |
| /api/auth/config | HTTP 200 | Supabase 啟用，Google 入口啟用，Email link／team test |
| /api/health | HTTP 401 | 現行代理也要求身分，不適合作為匿名 200 健康端點 |
| 不存在的路徑 | HTTP 404 | 錯誤狀態正確；未宣稱有品牌自訂 404 頁 |

後端 API 的 401 不代表公開失敗，不應把驗證關掉換成 200。以上唯讀查驗不能代替會員登入、寫入、帳號隔離與真人跨裝置驗收。

報告前還要實測：

- 1440px 與 390px：選單、卡片、題號回看、返回／缺答、沒有橫向溢出；另用實體手機操作。
- 專用示範帳號：Google 登入、完整答題、重新整理、換裝置回看；不使用真實私人心事當投影內容。
- 結果三個操作：查看、匯出可閱讀文字、分享正確測驗入口；取消分享不造成重複儲存。
- 設定與可及性：停止新記錄、背景暫停、系統減少動態效果與鍵盤操作；刪除驗收只用可丟棄的示範紀錄。
- 記錄日期、來源 SHA、發布版本、瀏覽器、尺寸、預期與實際結果；附真正的畫面，不能用概念圖代替。

## 十三、效能與承載測試

文章提到載入效能與高流量，它們需要分開驗證。先用 Lighthouse／PageSpeed Insights 記錄載入、可及性與最佳實務，再依需求建立可接受的效能目標；本次沒有產生分數或完成真實手機效能量測。

若要負載測試，使用有授權的獨立測試環境、合成帳號與有限請求，先設停止條件並查看免費額度。不要把測速工具分數當作併發容量，也不要為報告直接對正式會員寫入 API 大量灌資料。本次未做壓力測試，不能宣稱能承受特定人數同時上線。

目前已使用 WebP、響應式圖片尺寸與懶載入等措施；它們是實作措施，不是已達到某個效能分數的證據。

## 十四、備份、監控、版本回復與下線

會員自動保存不是獨立災難備份。不能因採用 Supabase Free 就宣稱已有每日自動備份或時間點還原；方案權益、可下載性與保存期限須查當時平台設定。

可採以下維運計畫，但要有執行證據才列成完成：

- 資料：依保存政策在受控位置建立必要的資料備份，不放 Git／公開下載；用測試環境做還原演練。使用者的 Markdown 結果匯出不是完整資料庫備份。
- 來源：保存 Git commit、套件鎖檔、遷移與發布紀錄；已發布題庫不覆寫。
- 監控：公開首頁的 HTTP 狀態與預期內容可作匿名網站探測；登入／寫入另做安全的受權限探測。不要以匿名 /api/health 的 401 當網站掉線，也不要為此暴露金鑰。
- 告警：明確指定誰接收、哪些狀態觸發、怎麼處理。本次未安裝外部監控、寄送通知或建立排程。
- 回復：先查服務／發布版本與錯誤，再將相容的已保存站台版本沿目前 Public 範圍重新部署；先確認 API 與 schema 相容。舊程式回復不等於資料庫倒退，不直接逆向刪表。
- 評分後：確認老師不再補驗，保存報告、來源與自己的必要匯出後，才改回私人或取消發布。GitHub 與資料刪除分開處理，本次沒有排定自動下線。

## 十五、SEO、收錄與隱私

目前 HTML 保留 noindex,nofollow；網站雖已 Public，並不等於要求 Google 收錄。期末作品可先保留這個設定，仍然能用網址現場展示。

尚未建立正式 Sitemap、Search Console 查驗或完整 canonical／結構化資料，也沒有宣稱搜尋排名。雜湊路由的 #後內容不等於各自可收錄的獨立 URL，不把 #member、私人結果或每個測驗答案加入公開 Sitemap。

未來若正式經營：先決定可公開的內容頁與真實 URL，處理語意、速度、標題、canonical、需要時的預先渲染，再視情況移除公開內容的 noindex、建立 Sitemap 並提交 Search Console。會員頁仍維持身分驗證；robots 與 noindex 都不是資料保護機制。

## 十六、部署排錯與交付清單

| 問題 | 排查與處理 |
| --- | --- |
| 老師打不開首頁 | 先核對目前 Public 設定與網址，再用無登入瀏覽器測試；不要拿自己的維運憑證當證據 |
| 老師看不到 README | GitHub 仍私人，另確認教師讀取權 |
| 推 GitHub 後沒更新 | 檢查 Sites 來源、完整 SHA、同份建置產物與發布 succeeded |
| 本機登入失敗 | 開發伺服器只發前端，正式 API 需配置好的服務 |
| OAuth callback 錯誤 | 核對 Google callback、Supabase Site URL、返回位置與測試帳號 |
| Email 沒收到 | 現行是 team test 的登入連結；PKCE 需回原瀏覽器，非任意收件者 OTP |
| 匿名 API 回 401 | 私人端點的預期保護；先辨識測的是首頁還是會員 API |
| 已登入仍 503／409 | 先保留資料與佇列，查後端服務、provider、身分或真正版本衝突 |
| 網址可開但搜不到 | noindex 尚保留，公開不等於已收錄 |
| 公開後朋友仍無法登入 | 網站瀏覽權與 Google／Email 供應者限制不同，分別驗收 |

交付內容包括：README、此文件、架構圖、發布與版本紀錄、唯讀查驗、真人／尺寸證據、FAQ、素材與 AI 協作說明。沒有完成的備份、效能、OAuth 與監控項目，應列待辦，不能勾成完成。

## 十七、產生報告檔與參考來源

報告產檔與網站部署是兩個動作。環境需 reportlab、python-docx、Pillow 及可嵌入的繁中字型，使用：

```bash
python scripts/build-final-report.py \
  --font-dir /path/to/report-fonts \
  --output outputs/final-report
```

會產生 PDF、可編輯 Word、架構圖與 outputs/Heartsea_Final_Report.zip。個人封面與真實截圖仍由學生補上。完整逐步排練見 FINAL-SUBMISSION-GUIDE.md。

文章查閱日期為 2026-12-27；本文依實際工具、原始碼與本次 HTTP 查驗重寫，沒有因參考文章而聲稱採用其中所有產品、SEO 服務或資訊安全認證。
