# Supabase 集中式資料庫：實際進度

更新：2026-12-05。使用者已選擇 Supabase 負責 Google／Email 登入與全部網站資料。

## 已完成

- 已連接你現有的 `heartsea-members` 組織與專案，沒有另建付費專案或升級方案。
- Project reference：`awikcjgkfmfqrywaceic`，東京 `ap-northeast-1`，API URL：`https://awikcjgkfmfqrywaceic.supabase.co`。
- 已在遠端 PostgreSQL 的私人 `heartsea` schema 建立九張業務資料表，加上一張管理員允許清單 `administrators`。所有資料表啟用 RLS；一般會員只有本人資料的 SELECT 權限，不能直接寫入已驗證作答。
- 已載入五份不可覆寫的發布題庫／固定結果，包含新版十二心源 36 題；遠端題庫與結果內容逐份核對一致，不串接付費 AI。
- 已部署 `heartsea-api` Edge Function 第 6 版，啟用 JWT 驗證，並再次向 Auth 驗證會員與 Email。管理金鑰只使用 Supabase 平台注入的伺服器環境值，不存入 Sites、前端或 Git。
- 多表保存透過僅限 service-role 執行的固定操作 RPC，在單次交易內完成。不接受任意 SQL。
- 已完成前端同來源 API 代理與資料庫適配器；保留既有回應格式、後端計分、同意、提交重送與完整同步版本規則。
- 第一版 Supabase 統計採即時計算，不使用共享統計快取；`statistics_cache` 保留相容結構。撤回同意後下次查詢直接反映。

## 驗證與清理

- 原有及新增的十一個測試檔、來源檢查、Sites 建置與 Edge 建置通過。
- `supabase/tests/membership.sql` 已更新為 v2，並於 2026-12-05 在真實遠端 PostgreSQL 執行通過：兩個合成帳號的 36 題心源作答、私人 learning 區塊往返、同步同意版本讀取、RLS、禁止會員呼叫特權 RPC／直接寫入、批次原子回復、版本比較、暫停及刪除隔離。整份測試使用 BEGIN／ROLLBACK；執行後確認兩個測試 Auth 帳號、應用會員及作答均為零筆。
- 曾以合成帳號驗證真實 Auth token 與 session；當時保存測試發現平台禁止沒有 WHERE 的快取清除。現已改為不寫入統計快取，相關適配器測試通過。
- 臨時高權限測試端點被自動審核阻擋後，已停用為固定 410，並恢復 JWT 驗證；不再建立或呼叫這類端點。
- 尚未完成真實 Email OTP、Google OAuth 或手機跨裝置端到端驗收，不能宣稱一般會員現在已可登入。

## 尚未切換正式網站

正式 Sites 仍使用現有 Sites 身分與 D1，保留可用流程與私人分享範圍。新的 Supabase 連接程式已準備好，但不在 Email 設定完成前啟用。

2026-12-05 再次檢查舊 D1 的 users 為零筆，沒有既有雲端會員內容需要搬移。本機 localStorage 保留；之後由本人明確啟用同步。不能把相同 Email 當成舊 Sites 身分與新 Supabase 身分的合併依據。

目前一般 Email provider 已啟用、Google provider 未啟用。現有工具不支援修改 Supabase Auth 的回跳、寄信模板、Google Client Secret 或 SMTP；這些需你用控制台完成，詳見 [手機設定步驟](MEMBERSHIP-SETUP.md)。

管理員已依使用者明確指定的 Email 完成一筆授權並驗證；不自動將網站擁有者或第一位註冊者提升權限。

## 完成手機設定後的啟用步驟

1. 確認 Site URL／Redirect URLs 與驗證碼模板；先測本人 Email，Google 可稍後另行完成。
2. Sites runtime 一起設定 `MEMBER_AUTH_PROVIDER=supabase`、`MEMBER_DATA_PROVIDER=supabase`、`SUPABASE_URL`、`SUPABASE_PUBLISHABLE_KEY`，重新部署相同已保存版本。這是實際切換點，不能只設 URL 就宣稱資料已搬遷。
3. 確認本人 Email／Google 登入與兩個會員的實際保存、跨裝置、衝突、刪除；若失敗不切換或回復原 runtime，保留本機資料。
4. 私有管理員允許清單已完成一筆明確授權；切換後驗收該帳號的只讀彙整統計。樣本至少十個不同帳號；任何正數小格不足十時隱藏整組分布。
5. 公開給其他人前，另行決定 Sites 分享範圍並完成寄信服務。沒有自行改為公開。

## 維護

- 已套用的遠端 migration 由原生工具記錄版本；本地 SQL 檔由 CLI 3.5.0 的 `migration new` 建立，內容保留在 `supabase/migrations/`，不要改寫已套用 SQL。遠端服務生成的版本號可能與本地建立時間不同，勿重複套用初始化 migration。
- `server/postgres-operations.mjs` 是固定操作清單；`server/postgres-db.mjs` 只讓伺服器選取清單內的操作。新增路徑必須同步審查 SQL、交易及權限。
- 修改 Edge 來源後執行 `npm run build:supabase`；部署 `outputs/supabase/heartsea-api.mjs`，維持 `verify_jwt=true`。
- Supabase 的資料維護者技術上仍可存取資料；RLS 保護應用會員權限，不等於端到端加密。私人自由文字不加入管理者統計、不送給 AI。


## 十二心源／探索旅程已接入資料庫

- 已套用 `20261205133221_heartsea_learning_consent_rpc`；對應本地 CLI 建立的 `supabase/migrations/20261204085217_heartsea_learning_consent_rpc.sql`。此前未成功套用的長版已縮小為新增同步同意版本讀取，其餘固定操作沿用原本已驗證的 v1 交易函式；不刪表、不搬移或覆寫會員內容。
- v2 為 SECURITY INVOKER，固定 search_path，只有 service_role 可執行。會員及匿名角色不可直接呼叫。所有固定操作仍在同一次 RPC 交易中執行；任一失敗整批回復。
- 新增 `heartsource-2026-12-04-1` 題庫與固定結果；原有四份發布內容保持不變。
- 新版 Edge API 已部署為 ACTIVE 第 6 版，對應最新 `outputs/supabase/heartsea-api.mjs`，`verify_jwt=true`。前端正式切換仍等待登入設定及端到端驗收。
- 安全檢查沒有 ERROR／WARN；四張僅供伺服器使用的題庫、模板、統計快取與管理員表因刻意沒有會員政策而顯示 INFO。這是預設拒絕，不開放客戶端寫入來消除提示。

## 直接查看後端

已建立並實際執行通過 [心海獸後端總覽](https://supabase.com/dashboard/project/awikcjgkfmfqrywaceic/explorer/notebook/4ef3ce7b-0470-4992-a0ca-04cf87912c59)。登入你的 Supabase 專案後，可查看資料表保護、已發布題庫及經隱私門檻處理的保存概況；不包含 Email、原始作答或私人文字。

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
