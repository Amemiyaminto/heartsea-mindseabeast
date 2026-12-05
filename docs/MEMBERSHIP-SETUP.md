# 用手機完成心海獸 Email／Google 登入

資料庫與新版登入 API 已替你建立完成（2026-12-05 更新），**不用再建立專案或提供任何密鑰**。目前正式網站保留原有登入與 D1，等待以下設定完成後一起切換到 Supabase。

專案：`Amemiyaminto's Project`／`awikcjgkfmfqrywaceic`，組織 `heartsea-members`，已確認 Free 方案。手機畫面太窄時，可開啟瀏覽器選單的「電腦版網站」。

## 先完成 Email 的兩項設定

### 1. 回跳網址

開啟 [這個專案的 URL Configuration](https://supabase.com/dashboard/project/awikcjgkfmfqrywaceic/auth/url-configuration)。

Site URL 填入：

```text
https://heartsea-cloud-preview.blackdog14.chatgpt.site
```

Redirect URLs 加入以下兩筆並儲存：

```text
https://heartsea-cloud-preview.blackdog14.chatgpt.site/
https://heartsea-cloud-preview.blackdog14.chatgpt.site/#member
```

### 2. 登入驗證碼信件

開啟 [Email Templates](https://supabase.com/dashboard/project/awikcjgkfmfqrywaceic/auth/templates)。若介面名稱不同，從 Authentication → Email／Email Templates 找到。

在 **Magic Link** 與 **Confirm Signup** 兩個模板的內容都放入：

```html
<h2>心海獸登入驗證碼</h2>
<p>請回到心海獸會員中心，輸入以下驗證碼：</p>
<p><strong>{{ .Token }}</strong></p>
<p>如果不是你提出的要求，可以忽略這封信。</p>
```

兩份都按 Save。網站採驗證碼登入，不需要設定會員密碼。Email provider 已確認開啟，Google 尚未開啟。

完成這兩項後，回覆「Email 設定好了」，即可接續啟用、實際測試寄信與保存。先使用 Supabase 組織團隊成員的信箱；內建寄信有收件人與寄送量限制。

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

## 讓一般訪客也能收信

公開測試前，需在 Authentication 的 SMTP Settings 設定自己的寄信服務。Supabase 內建寄信僅供受限測試，不能視為面向一般會員的寄信服務；寄信方案與網域費用由你另行選擇，不會自動替你購買。

參考：[SMTP 說明](https://supabase.com/docs/guides/auth/auth-smtp)、[Email 模板](https://supabase.com/docs/guides/auth/auth-email-templates)。

## 設定完成後由程式端啟用

以下由開發端處理，你不用在手機上找程式碼：

| Sites runtime 設定 | 值 |
| --- | --- |
| MEMBER_AUTH_PROVIDER | supabase |
| MEMBER_DATA_PROVIDER | supabase |
| SUPABASE_URL | https://awikcjgkfmfqrywaceic.supabase.co |
| SUPABASE_PUBLISHABLE_KEY | 已連接專案的 publishable key，由工具取得，不需貼在對話 |

兩個 provider 旗標一起啟用並部署，才真正讓登入與全部新資料集中 Supabase。服務端管理金鑰由 Supabase Edge 平台注入，不能填入 Sites 或前端。

你先前明確指定的管理員 Email 已加入私人允許清單；其他管理員仍需另外明確指定。沒有「第一位會員自動變管理員」的機制；管理者介面只提供經同意、樣本足夠的整體統計，不提供逐人日記、原始答案或題目編輯。

## 手機驗收

1. 從 [會員中心](https://heartsea-cloud-preview.blackdog14.chatgpt.site/#member) 測試 Email 驗證碼、Google、重整與登出。
2. 明確啟用完整同步；先下載本機備份，再選擇本機或雲端版本。統計需另外同意。
3. 保存測驗、心情、日記、花園及草稿；第二台裝置登入本人帳號並明確載入雲端，核對內容與成長值。
4. 同時修改時，舊 revision 應回報衝突並停止覆寫；下載兩份備份後自行選擇版本。
5. 切換帳號不可讀取或自動上傳前一會員的內容；刪除雲端資料後重新讀取確認。

目前網站仍是私人站。完成 Google／Email 不會自動讓其他人進入，公開分享需另行決定。同步要在頁面開啟且有網路時運作，完整備份上限約 2 MiB；關閉頁面前請確認成功保存。

完整進度與驗證範圍：[Supabase 建置紀錄](SUPABASE-MIGRATION.md)。
