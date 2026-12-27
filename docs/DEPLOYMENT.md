# 部署流程與指令

本文件描述目前真正採用的流程：原生前端 → Sites／Cloudflare Worker → Supabase Edge Function → PostgreSQL。GitHub 用來保存原始碼；推送 GitHub 不等於網站上線。以下不把 npm run build 說成部署指令。

## 1. 取得與檢查原始碼

需要 Node.js 22.13 以上；本專案已使用 Node 24.x 執行檢查。私人倉庫需先取得 GitHub 讀取權。

```bash
git clone https://github.com/Amemiyaminto/heartsea-mindseabeast.git
cd heartsea-mindseabeast
npm ci
npm test
npm run check
```

前端開發預覽：

```bash
npm run dev
```

預設 http://localhost:5173，僅供前端靜態預覽。此開發伺服器不提供正式會員 API；登入與雲端保存必須使用已設定的正式網站。HTTP API 測試使用 Node SQLite 暫時測試資料，不會寫入正式會員資料。

## 2. 建置兩端產物

```bash
npm run build:supabase
npm run build
```

- outputs/supabase/heartsea-api.mjs：已封裝的 Supabase Edge Function。
- outputs/deploy/dist/client：網站靜態檔、插畫、前端程式。
- outputs/deploy/dist/server/index.js：Sites Worker 入口。
- outputs/deploy/.openai/hosting.json：原 Site 身分與既有綁定。
- outputs/deploy/dist/server/wrangler.json：產物內的 Worker 設定，由建置程式產生。

既有 D1 綁定保留作回復用途，現行會員資料使用 Supabase；不要把 D1 畫成目前主要資料庫。

## 3. 會員與資料庫設定

現行 Supabase 專案已完成 schema 與固定 RPC；勿為報告重複初始化或刪表重建。新專案才需要依 supabase/migrations 的初始、v2、v3、v4 順序套用遷移，並以平台查驗確認。

| 設定 | 用途與放置位置 |
| --- | --- |
| MEMBER_AUTH_PROVIDER=supabase | Sites 執行環境設定 |
| MEMBER_DATA_PROVIDER=supabase | Sites 執行環境設定，與驗證模式一致 |
| SUPABASE_URL | Supabase 專案網址，非秘密但必須正確 |
| SUPABASE_PUBLISHABLE_KEY | 前端可公開的專案金鑰；仍需要伺服器權限與 RLS |
| MEMBER_EMAIL_MODE=link | 使用登入連結，現階段不是 OTP 驗證碼 |
| MEMBER_EMAIL_TEST_ONLY=true | 現行 Email 限團隊信箱的測試說明 |
| SUPABASE_GOOGLE_ENABLED=true | 顯示已設定的 Google 登入入口 |
| SUPABASE_SERVICE_ROLE_KEY | 僅由 Supabase Edge 平台注入；禁止加入前端、Sites 原始碼或 Git |

Google OAuth 的授權重新導向 URI 使用 Supabase 提供的 callback；Supabase Site URL／允許返回網址要涵蓋正式網站。Google 專案若還在測試階段，另確認示範帳號被允許。不要把用來保護 API 的 JWT 或資料表 RLS 關掉來處理登入問題。

## 4. 發布 Supabase Edge Function

目前使用已授權的 Supabase 平台部署工具；這不是一般終端機命令。將 outputs/supabase/heartsea-api.mjs 的完整內容作為 index.mjs 上傳：

```json
{
  "project_id": "awikcjgkfmfqrywaceic",
  "name": "heartsea-api",
  "entrypoint_path": "index.mjs",
  "files": [{"name": "index.mjs", "content": "完整已建置的 mjs 內容"}],
  "verify_jwt": true
}
```

工具：supabase.deploy_edge_function。上例的 content 是檔案內容欄位，不是把那句中文字當成程式發布。確認平台回傳 ACTIVE 與 verify_jwt=true。現行已確認的版本為 v12（加入心海默契；維持 JWT 檢查）。沒有更動後端程式時，不需為每次 CSS 修改重複發布此函式。

## 5. 同步原始碼並封裝 Sites 產物

```bash
git status
git add README.md docs
# 若修改了程式，另外加入實際修改檔案；不要加入密鑰或使用者備份。
git commit -m "Update project documentation"
git push origin main
git rev-parse HEAD
npm run build
tar -czf outputs/heartsea-site.tar.gz -C outputs/deploy .
```

上述 git add 僅為文件更新範例。正式發布須確認所有本次程式碼均已提交，建置產物對應到同一個完整 commit SHA。

接著在已授權的 Sites 工具介面：

1. sites.get_site 查閱原 project_id、目前存取範圍。
2. sites.create_source_repository_write_credential 取得短期來源倉庫權限；憑證僅透過記憶體／隱藏 stdin 使用，不放命令列參數、檔案或 Git。
3. 以 Sites 來源工具將相同 HEAD 推送到原 Site 的來源分支。GitHub 與 Sites 的來源同步是兩個步驟。
4. 確認私有存取時，sites.save_version_and_deploy_private 指定原 project_id、完整 commit_sha 與封裝檔絕對路徑；若屆時已公開，改走平台支援的一般儲存版本／部署流程，不把公開權限改回私人。
5. 等待平台回傳 succeeded；核對網站版本的 source.commit_sha，並在不帶維運憑證的瀏覽器開啟實際網址。

目前 Site：appgprj_6ae429f1e6408191a5782ec60242d899。網站網址：https://heartsea-cloud-preview.blackdog14.chatgpt.site/ 。原始碼與資產可提交 Git，outputs、憑證與私人備份不進 Git。

## 6. 報告用公開網址與 GitHub 查驗

目前網站為 custom 私人預覽，GitHub 倉庫亦為 private；尚不能視為老師可匿名查驗完成。

- 網站：在 Sites 的分享／存取設定將網站瀏覽範圍改為 Public／知道連結的人可開啟。此步驟需要擁有者明確決定；本文件不會自動更改權限。
- GitHub：若課程要求公開原始碼，先確認來源與素材可公開、沒有密鑰或個人資料，再於 GitHub Settings → General → Change repository visibility 設定 Public。若老師接受受邀讀取，也可依課程規定給老師讀取權。
- 無痕驗收：未登入 ChatGPT 的視窗可開首頁、測驗館及故事作答，沒有平台存取阻擋；同樣確認老師能開 GitHub README。不要使用維運跳過憑證來代替這項驗收。
- 公開網站不等於公開會員資料：未登入的私人資料 API 仍應回 401，不要修改此保護。

## 7. 評分後下線

先保留報告、指定原始碼版本與自己的匯出檔。依老師要求的保存期間，在成績確認且無補驗需求後，把網站改回私人或使用平台取消發布。GitHub 是否繼續公開依課程與素材授權決定。停止網站公開與刪除資料庫是不同操作，不需為下線而刪除正式會員內容。本文件沒有設定自動下線日期。


## 8. 產生期末上傳文件（與網站部署分開）

環境需 Python 的 reportlab、python-docx、Pillow，以及可嵌入的繁中字型 NotoSansTC-regular.ttf／NotoSansTC-bold.ttf 和 OFL.txt。提供字型所在目錄後執行：

```bash
python scripts/build-final-report.py --font-dir /path/to/report-fonts --output outputs/final-report
```

輸出 PDF、可編輯 Word、架構圖，以及 outputs/Heartsea_Final_Report.zip。原稿在 docs；個資欄位留白，由學生填妥後再次匯出繳交。報告圖是架構示意，網站桌面／手機截圖和操作錄影仍須實測補上。此命令不會公開網站或修改 GitHub 存取權。
