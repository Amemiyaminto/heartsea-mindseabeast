# 測驗雲端保存

現行報告請以 [README](../README.md)、[部署流程](DEPLOYMENT.md) 與 [技術答辯](DEFENSE.md) 為準：目前七份主要測驗、九份固定發布內容，Google 已啟用，紀錄統一於同一入口。本文含分階段開發與 D1 舊模式紀錄，不代表所有段落都是現行架構。

2026-12-06 更新：以下 D1 說明是保留的舊模式。本次私人驗收版本使用 Supabase 全資料後端與預設 Email 登入連結，真人登入、跨裝置與 Google 仍待驗收；請先看 [真實建置進度](SUPABASE-MIGRATION.md)。Supabase 模式不使用共享統計快取，管理者改由私人 `heartsea.administrators` 允許清單控制，不能沿用 Sites 管理名單當作已完成授權。

沿用原生前端與私人 Sites。舊模式 Worker 使用平台身分與 D1；目前私人驗收版本改由 Supabase 驗證身分，保存五種發布測驗。沒有 AI API、獨立密碼系統或自行維運的主機。Google／Email 會員整合使用託管 Supabase Auth；未設定前沿用私人 Sites 身分，設定後只接受向 Supabase 驗證成功的會員權杖。詳見 [手機設定步驟](MEMBERSHIP-SETUP.md)。

## 資料與操作

- `users`：網站內穩定身分 ID、建立時間、雲端與統計選擇。不複製 email 至作答表。
- `test_versions`、`result_templates`：已發布的題目、選項與結果模板。由伺服器內的已審閱 catalog 初始化內容，與 schema 遷移分開；已存在的版本不覆寫，內容不一致時拒絕新計分。
- `attempts`：本人身分、提交編號、伺服器接收時間、題庫版本、來源、提交指紋、完整結果快照。
- `answers`：每次作答的十二個選項與題目編號，與作答透過同一 batch 原子寫入。
- `consents`：保存與統計說明版本、選擇與時間。
- `statistics_cache`：每小時的彙整結果。刪除資料及變更統計選擇時失效。

## API

| 路徑 | 行為 |
| --- | --- |
| GET /api/session | 登入、資料庫可用狀態、本人保存選擇、是否可讀統計 |
| POST /api/preferences | 新測驗保存設定及獨立統計選擇；統計預設關閉 |
| POST /api/attempts | 新答案後端重算，或標記未驗證的本機快照匯入 |
| GET /api/attempts | 本人紀錄摘要，每頁二十份，游標分頁 |
| GET /api/attempts/:id | 本人完整結果與答案 |
| DELETE /api/attempts/:id | 刪除本人單份紀錄、答案與統計快取 |
| DELETE /api/test-data | 僅刪除本人逐次測驗、答案與測驗保存選擇，不移除完整備份 |
| DELETE /api/account-data | 刪除本人全部雲端作答、完整備份、統計同意及快取；保留最小身分與停止備份設定，避免自動重建 |
| GET /api/admin/statistics | 僅允許管理者讀取彙整統計 |

寫入須登入、同來源 Origin、JSON 格式、測驗請求最多 64 KiB，完整同步最多 2 MiB，並以 X-Mindsea-Account 確認瀏覽器仍是同一帳號。所有資料擁有者由伺服器判定：未配置外部會員時使用 Sites 注入的 oai-authenticated-user-id；Supabase 模式每次向 Auth User API 驗證 bearer，使用獨立的 supabase:UUID 身分，不採信瀏覽器填入的 userId。私人 Worker 僅透過 Sites dispatch 服務，不能另開允許訪客偽造這些標頭的直接來源。

新作答只使用答案、題庫版本與提交編號，不採信前端分數、類型或結果文字。伺服器完成時間與接收時間可信；開始時間是使用者裝置提供的參考。每次重測使用新編號；同一提交重送回原紀錄，不同內容使用相同編號回 409。每帳號每分鐘最多二十筆新保存，超過可稍後重試。

## 本機與雲端

本機四種測驗、反思及花園保持原本資料鍵。完成後先保存本機；登入後自動備份設定完成、帳號與裝置綁定確認且未暫停時，將新完成的測驗放入按帳號區分的待上傳佇列 `mindsea-cloud-queue-v1`。網路失敗會保留佇列；重新連線或手動重試，不以失敗回應宣稱成功。

本機舊紀錄需主動確認，每次最多十份。保留原本已知或未知日期與文字，來源 local-import 永遠排除統計；未知版本另存為不參與計分的私人快照。雲端匯出可用既有本機匯入工具讀取。備份沒有私有所有者權限標記，重新上傳依當前登入帳號保存且視為未驗證匯入。

關閉保存停止自動上傳，不移除既有雲端資料。刪除全部雲端資料同時移除該帳號待上傳佇列，避免下一次連線自動復原。清除本機不代表刪除雲端；兩個入口都有提示。

## 管理者與統計

runtime 的 `ADMIN_USER_IDS` 為穩定管理者身分 ID 的逗號分隔允許清單；`ADMIN_EMAILS` 可用於初期依平台驗證 email 限定網站擁有者。此值只放 Sites runtime，以 secret 保存，不加入前端、Git 或 hosting manifest。未設定時不開放統計；不採用第一位註冊者自動成為管理者。

只納入目前同意統計且來源為 completed 的測驗。每帳號、每題庫版本取最近一份；每個版本至少十個不同帳號。各題與結果分布若有任何正數小格低於十，整組分布隱藏，避免由總數推回隱藏格。固定全期間分組，每小時更新，不提供逐人資料、任意日期、交叉篩選或逐人匯出。

結果以並列組合為互斥分類，另列並列／單一情況，避免重複計數讓百分比失真。日後公開邀請前仍需檢視重複帳號、刷答及持續觀察的辨識風險；樣本門檻降低風險但不保證真正匿名。資料庫維護者在技術上仍可讀原始資料，不能宣稱端對端加密或完全無法存取。

## 建置與遷移

1. npm ci 安裝建置及 schema 工具；npm test 與 npm run check。
2. 修改 schema 後 npm run db:generate，檢查並提交新增 SQL、journal 與 snapshot。已套用遷移不可修改；不能在請求時 CREATE TABLE。
3. 固定題庫在 server/published-catalog.json。要變更題庫或結果內容先建立新 release，執行 scripts/create-catalog.mjs 後審閱版本與差異，不沿用舊發布編號。現有資料庫版本不可覆寫。
4. npm run build 產出 outputs/deploy，包含 dist/client、dist/server/index.js、wrangler 設定、hosting manifest 及 drizzle 遷移。
5. 沿用既有 project_id 與存取範圍，推送完全相同的 commit，封裝 outputs/deploy 後由 Sites 發布並確認部署結果。

本機 API 測試使用 Node 內建 SQLite 的暫時資料庫與測試身分，不連正式 D1。正式 D1 由 Sites 配置 DB 綁定；正式與本機資料庫分開。若 DB 或 schema 不可用，API 回 unavailable/503，網站仍保存本機結果，不自動改用另一個外部資料庫。

## 保留限制

- 現站私人存取，只讓現有允許的帳號進入；登入功能不會自行開放給所有人。
- 登入後預設自動備份心情、生活主題、花園、日記、測驗歷史、練習與草稿；登入前告知保存範圍，可暫停／刪除。私人備份不納入統計，不以預設設定偽造明確同意紀錄。
- 結果為探索線索，非診斷、經驗驗證的人格量表或職業適任判斷。
- 沒有完整內容編輯後台、逐題離開事件或完成率追蹤；不顯示虛構的完成率。
- 使用者匯出只保護自己的紀錄，不能取代正式資料庫的維運備份與還原演練。平台備份與保留條件需依部署帳戶確認。
- runtime、D1 與流量仍有平台用量限制；不宣稱永久零費用。本次沒有新增付費 AI 服務。


## 完整會員同步

新增 member_preferences（本人完整同步選擇、說明版本與時間）及 member_states（本人完整快照、單調遞增版本與更新時間）。已完成的測驗仍經原 attempts API 後端計分；完整快照只用於本人跨裝置恢復，不能成為統計樣本或可信成長證明。

GET/POST /api/member/preferences 管理本人自動備份設定（2026-12-09-auto-backup-v1）。未設定的 GET 回傳 enabled=true、configured=false，讀取不寫資料；前端確認歸屬後 POST 設定，另行保存快照。既有暫停仍保留；啟用時同時開啟新測驗保存，不開啟統計；暫停則停止完整備份與新測驗保存並撤回統計。預設備份設定不寫入明確同意紀錄。GET/POST/DELETE /api/member/state 只可讀寫本人完整快照，POST 必須提供已讀取的 revision。首次建立用 INSERT ON CONFLICT DO NOTHING，後續用條件 UPDATE 原子比對版本；舊版本回 409，前端停止自動覆寫並提供兩邊備份。單獨刪除快照留下 tombstone，防止舊分頁重建舊版本。

同一瀏覽器綁定一個會員的完整資料，切換會員時停止自動上傳。空白或沒有新修改的裝置會自動載入雲端；雙邊修改先保留並請本人選擇，未保存的表單輸入也阻止自動覆寫。本人可在歸屬衝突時選擇雲端、空白開始，或確認本機內容歸屬後轉存；不以相同 Email 自動連結平台與外部身分。載入完整快照時驗證四個資料區塊，localStorage 寫入失敗嘗試還原，成功後重載頁面以同步既有控制器狀態，不增加獎勵。

前端以 1.8 秒去抖傳送已成功本機保存的變更；傳送中再編輯會於成功後補送，失敗不無限重試。另一分頁更改本機資料時停用同步，需重整。登出前明確提示下載未同步備份，確認後清除此裝置會員內容及該帳號待上傳佇列。

外部設定需 MEMBER_AUTH_PROVIDER=supabase、SUPABASE_URL 與 SUPABASE_PUBLISHABLE_KEY，Google secret／SMTP 設定只放 Supabase。前端只得到公開驗證設定，伺服器拒絕 secret/service-role key；外部配置不完整或權杖無效時不降級使用 Sites 身分。既有 Sites 私人存取邊界保留。Supabase 真實專案與資料庫工程驗證已完成，Email 連結與跨裝置仍待本人驗收，不能以單元測試宣稱已可公開使用。
