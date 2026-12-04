# 心海獸會員登入：手機設定步驟

**2026-12-04 方向更新：使用者已改選 Supabase 同時負責登入與全部資料。** 以下舊步驟原為 Auth-only 架構；正式網站仍使用 D1，尚未完成遷移。最新範圍與實際進度請看 [Supabase 集中式遷移](SUPABASE-MIGRATION.md)。

這版已提供會員中心、完整資料同步與唯讀統計後台。網站與資料繼續使用現有 Sites + D1；Supabase 只負責 Google／Email 身分驗證，不需要把題庫或私人內容搬到 Supabase 資料庫。

目前尚未建立你的 Supabase 專案，因此 Google／Email 登入尚未啟用。網站保留原本的私人存取與網站帳號測試方式。設定完成後，還需要實際測試兩個會員帳號及手機／電腦跨裝置操作。

## 1. 用手機建立自己的 Supabase 專案

1. 用 Chrome 或 Safari 開啟 [Supabase 控制台](https://supabase.com/dashboard)，註冊並登入你自己的帳號。
2. 建立 Organization 與 New project，名稱可填 `heartsea-members`。可先從當下提供的免費方案開始；資料庫密碼由你產生並自行保存，不必提供給我。
3. 選擇合適地區，等專案建立完成。畫面太窄時可開啟手機瀏覽器的「電腦版網站」。
4. 從 Project Settings / API 或 Connect 面板，找到 Project URL 與 **Publishable key**。Project URL 類似 `https://專案代號.supabase.co`。
5. 你可以先只回覆 Project URL，讓我接續確認配置。Publishable key 不是管理密鑰，但仍建議透過 Sites 的 runtime 設定欄填入，避免和 secret key 混淆。

不要把資料庫密碼、`sb_secret_...`、`service_role`、Google Client Secret、SMTP 密碼貼在對話或 GitHub。

## 2. 設定網站回跳網址

在 Supabase 的 Authentication / URL Configuration：

- Site URL：`https://heartsea-cloud-preview.blackdog14.chatgpt.site`
- Additional Redirect URLs：`https://heartsea-cloud-preview.blackdog14.chatgpt.site/`
- 若該控制台要求完整回跳路徑，另加入 `https://heartsea-cloud-preview.blackdog14.chatgpt.site/#member`。

只填實際網站網址，不使用開放的萬用字元。Google 登入由 Supabase 的 PKCE 流程回到首頁，再進入會員中心。

## 3. 先設定 Email 驗證碼登入

1. 在 Authentication / Sign In / Providers 啟用 Email，允許新會員註冊。
2. 在 Email Templates 的 Magic Link 與 Confirm Signup 模板，放入驗證碼欄位 `{{ .Token }}`，例如「你的心海獸登入驗證碼：{{ .Token }}」。會員會直接在網站輸入驗證碼，不需要設定密碼。
3. 先用自己的信箱測試寄送、驗證及登出。
4. 要讓一般訪客收信前，設定 Custom SMTP。Supabase 內建寄信服務只適合測試，預設只寄給專案團隊地址，且有嚴格寄送限制；不能直接當成公開會員服務。SMTP 設定與密碼留在 Supabase 控制台。

官方說明：[Email 模板](https://supabase.com/docs/guides/auth/auth-email-templates)、[SMTP 限制與設定](https://supabase.com/docs/guides/auth/auth-smtp)。寄信服務、網域與用量費用依實際方案確認，不保證永久零成本。

## 4. 再啟用 Google 登入

1. 開啟 [Google Cloud Console](https://console.cloud.google.com/)，建立或選擇你擁有的專案。
2. 設定 Google Auth Platform 的品牌／同意畫面及測試使用者。
3. 建立 OAuth Client，類型選 **Web application**。
4. Authorized JavaScript Origins 填網站 origin：`https://heartsea-cloud-preview.blackdog14.chatgpt.site`。
5. Authorized redirect URIs 填 **Supabase Google Provider 畫面給你的 callback URL**，通常是 `https://專案代號.supabase.co/auth/v1/callback`。不是心海獸網站的 `/callback`。
6. 把 Client ID 與 Client Secret 填入 Supabase 的 Google Provider 設定並啟用。Client Secret 只放 Supabase。
7. 先在測試使用者名單測試。若 Google 專案仍處於 Testing，一般訪客不一定能登入；公開前按 Google 畫面完成發布與需要的驗證。

官方說明：[Supabase Google 登入設定](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)。

## 5. 接上現有網站

在此網站的 Sites runtime 環境變數設定，不寫入 Git 或前端原始碼：

| 名稱 | 設定內容 |
| --- | --- |
| `MEMBER_AUTH_PROVIDER` | `supabase` |
| `SUPABASE_URL` | 第 1 步的 Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | 第 1 步的 Publishable key；也接受原有 anon key，禁止 service-role key |
| `ADMIN_EMAILS` | 你實際驗證的管理者 Email，延用現有 secret 設定；不要填其他會員 |

這三項登入設定需一起完成後再發布相同版本。缺少設定時，外部會員驗證會拒絕操作，不會偷偷切回舊帳號。

設定完成前，現有私人站仍用網站帳號測試。Supabase 會員 ID 和原本的 Sites ID 是不同帳號；相同 Email 不會自動合併私人內容。切換之前先下載本機與雲端完整備份，之後由本人選擇把本機版本同步到新會員帳號。舊的逐次測驗雲端紀錄需另行匯出／匯入，不會憑 Email 移轉。

網站目前仍只允許擁有者進入。完成外部驗證不會改變 Sites 存取權；公開給一般訪客前，再決定是否調整網站分享範圍。開放公開頁面後，會員資料 API 仍須驗證登入與本人權限。

## 6. 用手機驗收

1. 開啟 [會員中心](https://heartsea-cloud-preview.blackdog14.chatgpt.site/#member)，測試 Google 登入與 Email 驗證碼登入；重整後確認仍可讀取帳號。
2. 啟用完整同步，明確選擇本機或雲端版本。這也啟用新測驗的後端保存，但不開啟統計。統計可從雲端測驗紀錄頁另外選擇。
3. 留下一份測驗、花園成長、日記、心情、自我整理及未完成草稿。確認會員中心顯示成功同步。
4. 第二台裝置登入同一會員，先下載原本本機備份，再載入雲端版本；確認文字與成長值一致，不重複領獎勵。
5. 兩台裝置同時修改，後送出的舊版本應顯示衝突並停止覆寫；下載兩邊備份後再選擇版本。
6. 登出後，該裝置的會員內容與待上傳佇列應清除。不同會員不能看見前一會員的雲端內容，也不能自動上傳前一會員的本機內容。
7. 管理者只能看彙整統計與下載彙整 JSON，不提供題目編輯或逐人內容；樣本不足時顯示「樣本不足」，不是假資料。

完整同步只在此頁開啟且有連線時運作，離線或關閉頁面前需留意同步狀態；失敗時會保留本機內容。完整備份最大約 2 MiB，超過時請先下載備份、減少舊紀錄。這是個人同步功能，不能取代資料庫維運備份。
