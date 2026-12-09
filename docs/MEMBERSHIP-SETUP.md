# 用手機完成心海獸 Email／Google 登入

更新：2026-12-07。你目前沒有自訂網域或寄信服務，因此目前支援 Google 登入與 **Supabase 預設 Email 登入連結**進行私人測試，不要求先購買網域、設定 SMTP 或修改模板。資料庫仍為 Free。

專案：`Amemiyaminto's Project`／`awikcjgkfmfqrywaceic`，組織 `heartsea-members`。網站維持僅擁有者可存取，不開放一般會員註冊測試。

## 先測 Google 登入

Google provider 已啟用，網站 Google 按鈕也已開啟。從會員中心按「使用 Google 繼續」，選取測試帳號。Google Cloud 若仍為 Testing，該 Gmail 須在 Audience → Test users 內。2026-12-07 已觀察到成功的 Google 授權，應用連線修正版需重新整理後驗收；不需重做 Google 憑證。

## Email 連結測試

1. 在一般瀏覽器開啟 [心海獸會員中心](https://heartsea-cloud-preview.blackdog14.chatgpt.site/#member)。
2. 輸入**註冊 Supabase 的專案團隊信箱**，按「寄送登入連結」。內建寄信拒絕非專案團隊信箱，並有低量寄送限制；管理員允許清單和 Supabase 團隊是不同清單。
3. 查看收件匣與垃圾郵件。首次信件可能是 **Confirm email address**，後續是 **Sign in**；點信中的連結，不需要輸入驗證碼。
4. 請在申請登入的同一台裝置、同一個瀏覽器開啟連結。PKCE 驗證資料保存在該瀏覽器；手機郵件 App 若另開內建瀏覽器，請複製連結貼回原本瀏覽器。
5. 返回會員中心後應顯示已登入的 Email。連結過期可重新寄送，不會因失效連結把登入表單永久鎖住。

不需把密碼、登入連結或驗證碼貼到對話。網站目前沒有實際替你寄測試信；請本人在會員中心提出登入要求。

## 已確認的回跳網址

2026-12-06 使用者提供的控制台截圖已確認以下值。除非網站網址變更，這頁不需再改。

Site URL：

```text
https://heartsea-cloud-preview.blackdog14.chatgpt.site
```

Redirect URLs：

```text
https://heartsea-cloud-preview.blackdog14.chatgpt.site/
https://heartsea-cloud-preview.blackdog14.chatgpt.site/#member
```

## 目前不要改信件模板

控制台顯示 **Set up custom SMTP to edit templates**，代表未接自訂 SMTP 時無法編輯模板。先前「直接貼上驗證碼信件」的步驟漏掉這個前提，已由本文件更正。

目前保留預設信件即可。若曾打開 Enable custom SMTP 但沒有填入有效寄信服務，請 Cancel，不要儲存空白設定。公開給一般會員前，再選擇寄信服務與完成其寄件身分驗證；不會自動購買方案或升級 Supabase。

## 再設定 Google 登入

1. 在 [Google Cloud Console](https://console.cloud.google.com/) 建立或選擇自己的專案，開啟 Google Auth Platform。
2. 設定 Branding／Audience／Data Access；若處於 Testing，加入自己的 Google 帳號為測試使用者。
3. 在 Clients 建立 OAuth Client，類型選 **Web application**。
4. Authorized JavaScript Origins 填：`https://heartsea-cloud-preview.blackdog14.chatgpt.site`。
5. Authorized redirect URIs 填 Supabase callback：

```text
https://awikcjgkfmfqrywaceic.supabase.co/auth/v1/callback
```

6. 到 [Supabase Providers](https://supabase.com/dashboard/project/awikcjgkfmfqrywaceic/auth/providers)，選 Google，貼上 Google 產生的 Client ID 與 Client Secret、啟用並儲存。
7. Client Secret **只填 Supabase**，不要貼在對話、GitHub 或網站前端。

官方說明：[Google 登入](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)。

## 未來改為驗證碼或一般會員收信

設定有效自訂 SMTP 後，才能修改 **Magic link or OTP** 與 **Confirm sign up** 模板。若要以驗證碼取代登入連結，兩份信件都包含 `{{ .Token }}`，並由開發端一起設定 `MEMBER_EMAIL_MODE=otp` 後部署。僅修改前端文字不會改變寄出的信件內容。

參考：[SMTP 說明](https://supabase.com/docs/guides/auth/auth-smtp)、[Email 密碼以外登入](https://supabase.com/docs/guides/auth/auth-email-passwordless)。

## 程式端設定與驗收範圍

本次私人測試版本使用以下 Sites runtime；公開設定不包含 service-role 或 Google Client Secret。

| 設定 | 值 |
| --- | --- |
| MEMBER_AUTH_PROVIDER、MEMBER_DATA_PROVIDER | supabase，兩個一起啟用 |
| SUPABASE_URL | https://awikcjgkfmfqrywaceic.supabase.co |
| SUPABASE_PUBLISHABLE_KEY | 工具取得的公開金鑰，不需使用者貼在對話 |
| MEMBER_EMAIL_MODE | link |
| MEMBER_EMAIL_TEST_ONLY | true |
| SUPABASE_GOOGLE_ENABLED | true；runtime revision 3 已啟用 |

資料庫保存、RLS、衝突與刪除已完成工程測試；**真實收信、點連結返回、跨裝置保存仍待本人操作驗收**，不能以單元測試代替。

## 登入後確認保存

1. 登入後預設自動保存測驗、草稿、花園、日記、心情、自我整理及練習，不必再按啟用。會員中心顯示備份成功時間。
2. 帳號沒有雲端進度時會備份本機內容；新裝置或本機沒有新修改時自動載入雲端。有雙邊修改或其他帳號資料時，先保留並請本人選擇，不依 Email 合併身分。
3. 另一台裝置登入同一會員即可接續。可在會員中心暫停／恢復或刪除；刪除後保留停止備份設定，避免重建。統計另外選擇，新帳號預設關閉。
4. 同時修改應拒絕舊 revision，保留兩邊備份；切換帳號不得自動上傳前一位的內容。
5. 你先前指定的管理員已在私人允許清單內。應用後台只看經同意且至少十個不同帳號的匿名統計，不提供逐人私人文字或題目編輯。

完整備份上限約 2 MiB；同步須在頁面開啟且有網路時進行。網站私人存取邊界維持不變，完成 Email 或 Google 都不會自動公開。

完整進度：[Supabase 建置紀錄](SUPABASE-MIGRATION.md)。
