# Supabase 集中式資料庫：實際進度

更新：2026-12-07。使用者已選擇 Supabase 負責 Google／Email 登入與全部網站資料。


## 2026-12-12：六分類站內測驗收藏館

前端主軸改為站內測驗、個人歷史、選擇性分享及本機 AI 檔案匯出，沒有外站測驗或 AI API。新發布 relationships、romance、work 三份 12 題原創偏好探索，四面向 0–4 平均，不強迫分型。沿用 test_versions、result_templates 與固定 RPC，不增加資料表或擴大權限；五份舊版本不變。心源新作答入口撤下，歷史與待傳資料保留相容。

新舊會員完整備份必須同時接受新答案 ID 與 preference 歷史 mode；Edge API 第 9 版已確認 ACTIVE、verify_jwt=true；三份新題庫的 SHA-256 與程式包逐一相符，資料表 RLS 保持開啟。全套 12 個測試檔及打包檢查通過。工程測試不代表心理信效度驗證；真人 Google 登入後跨裝置驗收仍需本人確認。


## 2026-12-09：登入後預設自動備份

- 依本次產品指示移除「啟用完整同步」與十二心源單次上傳勾選。登入頁告知範圍，使用者資料仍可暫停或刪除；不把預設設定記成明確同意。統計獨立選擇，新帳號預設關閉，私人文字與完整備份不納入。
- 設定版本改為 `2026-12-09-auto-backup-v1`。沒有設定時 GET 回傳預設值但不寫資料，前端通過帳號歸屬檢查後自動配置。既有暫停設定保留；暫停完整備份也停止新測驗保存並撤回統計。
- 新帳號自動保存本機進度；空白或未修改裝置自動載入雲端。有雙邊修改、未保存輸入或其他帳號資料時先保留，再請本人選擇，不靜默覆寫。完整刪除留下最小會員身分與停止備份設定，避免下次登入重建。
- `heartsea-api` 第 8 版部署確認為 ACTIVE、`verify_jwt=true`。沿用固定 RPC 與原子版本檢查，無須新增資料表或搬移使用者內容；遠端再次確認 10 張表全開 RLS。
- `npm test` 全部 11 個測試檔與 `npm run check` 通過，會員控制器含 16 個情境，涵蓋預設保存、恢復、跨裝置載入、未保存輸入、衝突、斷線、暫停與刪除。Sites 與 Edge 打包通過。
- 工程測試不代表真人 Google 登入後跨裝置驗收。本次無可用的共享瀏覽器，仍須由本人確認登入後出現備份成功時間，以及另一台裝置能接續。頁面開啟且有網路才可上傳，不能承諾關閉瀏覽器後背景備份。


## 已完成

- 已連接你現有的 `heartsea-members` 組織與專案，沒有另建付費專案或升級方案。
- Project reference：`awikcjgkfmfqrywaceic`，東京 `ap-northeast-1`，API URL：`https://awikcjgkfmfqrywaceic.supabase.co`。
- 已在遠端 PostgreSQL 的私人 `heartsea` schema 建立九張業務資料表，加上一張管理員允許清單 `administrators`。所有資料表啟用 RLS；一般會員只有本人資料的 SELECT 權限，不能直接寫入已驗證作答。
- 已載入五份不可覆寫的發布題庫／固定結果，包含新版十二心源 36 題；遠端題庫與結果內容逐份核對一致，不串接付費 AI。
- 已部署 `heartsea-api` Edge Function 第 8 版，啟用 JWT 驗證，並再次向 Auth 驗證會員與 Email。管理金鑰只使用 Supabase 平台注入的伺服器環境值，不存入 Sites、前端或 Git。
- 多表保存透過僅限 service-role 執行的固定操作 RPC，在單次交易內完成。不接受任意 SQL。
- 已完成前端同來源 API 代理與資料庫適配器；保留既有回應格式、後端計分、同意、提交重送與完整同步版本規則。
- 第一版 Supabase 統計採即時計算，不使用共享統計快取；`statistics_cache` 保留相容結構。撤回同意後下次查詢直接反映。

## 驗證與清理

- 原有及新增的十一個測試檔、來源檢查、Sites 建置與 Edge 建置通過。
- `supabase/tests/membership.sql` 已更新為 v2，並於 2026-12-05 在真實遠端 PostgreSQL 執行通過：兩個合成帳號的 36 題心源作答、私人 learning 區塊往返、同步同意版本讀取、RLS、禁止會員呼叫特權 RPC／直接寫入、批次原子回復、版本比較、暫停及刪除隔離。整份測試使用 BEGIN／ROLLBACK；執行後確認兩個測試 Auth 帳號、應用會員及作答均為零筆。
- 曾以合成帳號驗證真實 Auth token 與 session；當時保存測試發現平台禁止沒有 WHERE 的快取清除。現已改為不寫入統計快取，相關適配器測試通過。
- 臨時高權限測試端點被自動審核阻擋後，已停用為固定 410，並恢復 JWT 驗證；不再建立或呼叫這類端點。
- 尚未完成本人的真實 Email 登入連結、Google OAuth 或手機跨裝置端到端驗收，不能宣稱已可供一般會員使用。

## 私人 Email 登入測試版本

2026-12-06 使用者提供控制台截圖確認 Site URL 與兩筆 Redirect URLs 已設定正確。因沒有網域與寄信服務，本次採預設登入連結，保留原始信件，不再要求先修改 OTP 模板。

本次版本使用 runtime revision 2：Auth／Data provider 一起改為 Supabase，Email mode 為 link，Google 隨後於 runtime revision 3 啟用按鈕，頁面提示只用專案團隊信箱測試。這是擁有者私人驗收階段，尚未完成真人登入與跨裝置驗收，也沒有開放網站分享範圍。

2026-12-06 再次檢查舊 D1 的 users 為零筆，沒有雲端會員內容需要搬移。D1 綁定與舊模式保留作回復用途，本機 localStorage 依目前自動備份規則處理；登入後自動保存，雙邊衝突才選擇版本，不能依相同 Email 合併身分。

Email provider 已啟用、Google provider 現已啟用。控制台目前要求接自訂 SMTP 才可修改模板；現有工具不支援修改 Auth 的回跳、模板或 SMTP，本次沒有繞過限制。登入使用已配置的預設連結與 PKCE，同一瀏覽器接收回跳，失效連結可重新申請。

管理員已有一筆明確授權；它不等於 Supabase 組織團隊名單。內建 SMTP 僅寄給專案團隊信箱，無法用一般訪客信箱驗收。

## 待完成的本人驗收

1. 從會員中心申請登入信、在相同瀏覽器點信中連結，確認已登入 Email。
2. 登入後確認自動備份成功；另一台裝置登入相同會員，自動載入自己的進度。測試暫停、衝突與刪除不重建；Email 需在申請連結的原瀏覽器返回。
3. 驗收版本衝突、登出、帳號隔離與刪除。若服務異常，停止測試並回復舊 runtime／部署，保留本機備份。
4. 驗收明確指定的管理員只讀匿名統計；不足十個不同帳號不顯示分布。
5. Google 已啟用，應用保存、跨裝置、自訂寄信與一般訪客使用仍待驗收，不能把預設 SMTP 私人測試視為正式對外寄信服務。

## 維護

- 已套用的遠端 migration 由原生工具記錄版本；本地 SQL 檔由 CLI 3.5.0 的 `migration new` 建立，內容保留在 `supabase/migrations/`，不要改寫已套用 SQL。遠端服務生成的版本號可能與本地建立時間不同，勿重複套用初始化 migration。
- `server/postgres-operations.mjs` 是固定操作清單；`server/postgres-db.mjs` 只讓伺服器選取清單內的操作。新增路徑必須同步審查 SQL、交易及權限。
- 修改 Edge 來源後執行 `npm run build:supabase`；部署 `outputs/supabase/heartsea-api.mjs`，維持 `verify_jwt=true`。
- Supabase 的資料維護者技術上仍可存取資料；RLS 保護應用會員權限，不等於端到端加密。私人自由文字不加入管理者統計、不送給 AI。


## 十二心源／探索旅程已接入資料庫

- 已套用 `20261205133221_heartsea_learning_consent_rpc`；對應本地 CLI 建立的 `supabase/migrations/20261204085217_heartsea_learning_consent_rpc.sql`。此前未成功套用的長版已縮小為新增同步同意版本讀取，其餘固定操作沿用原本已驗證的 v1 交易函式；不刪表、不搬移或覆寫會員內容。
- v2 為 SECURITY INVOKER，固定 search_path，只有 service_role 可執行。會員及匿名角色不可直接呼叫。所有固定操作仍在同一次 RPC 交易中執行；任一失敗整批回復。
- 新增 `heartsource-2026-12-04-1` 題庫與固定結果；原有四份發布內容保持不變。
- 新版 Edge API 已部署為 ACTIVE 第 7 版，對應最新 `outputs/supabase/heartsea-api.mjs`，`verify_jwt=true`。本次前端啟用私人 Email 連結驗收；真人登入與跨裝置驗收仍待完成。
- 安全檢查沒有 ERROR／WARN；四張僅供伺服器使用的題庫、模板、統計快取與管理員表因刻意沒有會員政策而顯示 INFO。這是預設拒絕，不開放客戶端寫入來消除提示。

## 直接查看後端

已建立並實際執行通過 [心海獸後端總覽](https://supabase.com/dashboard/project/awikcjgkfmfqrywaceic/explorer/notebook/4ef3ce7b-0470-4992-a0ca-04cf87912c59)。此筆記的文字說明是 2026-12-05 建置快照，現行登入階段以本文件為準。登入你的 Supabase 專案後，可查看資料表保護、已發布題庫及經隱私門檻處理的保存概況；不包含 Email、原始作答或私人文字。

Table Editor 上方的 schema 請選 **heartsea**；只看 public 會是空的。

| 資料表 | 用途 |
| --- | --- |
| users | 會員身分關聯、保存與統計同意 |
| test_versions、result_templates | 不可覆寫的題庫版本與固定結果 |
| attempts、answers | 每次完成測驗及逐題作答，限本人讀取 |
| consents | 同意說明與選項紀錄 |
| member_preferences、member_states | 完整同步開關、版本及私人備份 |
| statistics_cache | 保留相容結構；目前統計即時計算 |
| administrators | 私有管理員允許清單 |

這個總覽供專案維護者使用，和網站的會員中心／只讀匿名統計頁不同。Supabase 專案維護者有資料庫管理權限；應用管理員不因此取得逐人私人資料的瀏覽功能。

## 2026-12-07：登入後連線修正

Auth 紀錄已顯示成功的 Google Login，但 Sites 的帶憑證 `/api/session` 在 0 ms 回傳 503。根因是網站固定 Cloudflare 相容日期 `2026-12-01`，`fetch(...,{redirect:'error'})` 需 `fetch_redirect_error` 旗標，或到 `2026-12-22` 才預設支援；未登入的 session 不向外請求，因此此前匿名健康檢查沒覆蓋此路徑。

修正為 `redirect:'manual'`，代理明確拒絕 3xx，不跟隨重新導向、不將 Bearer 或伺服器金鑰送往其他主機。Auth 與 RPC 的非成功回應仍拒絕。未關閉 JWT／RLS、未改 Google 憑證、未建立高權限測試端點。Edge API 第 7 版仍 `verify_jwt=true`。

新增舊版 Cloudflare 行為模擬的帶憑證 session 測試、上游重新導向拒絕測試及 RPC 金鑰不跟隨重新導向測試；十一個測試檔、來源檢查與雙端建置通過。完整應用會員讀取與保存仍須本人重新整理驗收。維護端 service token 同時帶 Authorization 的請求被 Sites 存取層回絕，不能當成應用端到端成功證據。

參考：[Cloudflare Request redirect](https://developers.cloudflare.com/workers/runtime-apis/request/)。


## 2026-12-12：統一帳號測驗紀錄

- 新增 private heartsea.record_deletions（共十一表，均啟用 RLS），與 service_role 專用 public.heartsea_backend_v3(jsonb)。既有 v1/v2 保留，未更動登入憑證、Google/Email 設定或付費方案。
- 對應本地 CLI 建立 migration：supabase/migrations/20261212152217_heartsea_unified_records.sql。遠端 apply_migration 確認成功；固定操作新增刪除標記、備份清理及舊路由相容查詢。server/postgres-db.mjs 改呼叫 v3。
- 所有結果統一在「我的測驗紀錄」。自動讀取全部分頁與帳號完整備份歷史，去重後顯示；新測驗送答案由後端計分，舊快照自動整理但不計入統計。沒有一般使用者的本機／雲端切換或手動上傳步驟。
- 單筆刪除同時清除 attempts/answers 和 member_states 中該結果，保留不含答案的最小刪除標記。v3 在同一交易使用帳號 advisory lock，避免刪除與舊裝置上傳／完整備份寫入競態。舊備份再次送出時會濾除已刪結果。
- Edge API 已部署為 v10，ACTIVE、verify_jwt=true。實際服務角色交易測試涵蓋 marker read、410 拒絕重建、失敗整批回滾、state write 濾除及 prune；測試交易全部 ROLLBACK，未留下測試內容，且 anon/authenticated 均無 v3 執行權。
- Security advisor 既有的 private service-only 表無 client policy 是預期的拒絕存取；密碼外洩保護提示是既有 Auth 設定，本次未更動。網站採 Google／Email link，未引入密碼登入。
- Node 控制器與 HTTP/SQLite 測試、來源檢查及兩端建置通過；尚無真實瀏覽器登入後的跨裝置驗收。保留 owner-private Sites audience。


## 原創 18 題靠岸故事

新增不可變題庫 harbor-2026-12-13-1（q1-af56e40）與 story-1 結果模板，透過現有服務專用 v3 RPC 寫入；回讀確認 18 題、六面向，definition／template 與來源逐字相符，後端題庫合計九份。前八份不變。沒有 schema、RLS、登入服務、方案或 API 權限變更。

Edge heartsea-api v11 已確認 ACTIVE，verify_jwt=true；新增 story 模式計分與快照驗證，會員備份接受 harbor 的 18 題作答。故事結果快照包含當次文案版本與完整內容，帳號隔離、原子備份、刪除標記及最低樣本統計繼續沿用。真實瀏覽器登入仍未驗收。

實際 Supabase v3 交易另驗證一份完整故事快照與 18 筆 answers 的原子寫入及本人回讀，確認故事文案欄位完整；交易全部 ROLLBACK，未留下測試紀錄。
