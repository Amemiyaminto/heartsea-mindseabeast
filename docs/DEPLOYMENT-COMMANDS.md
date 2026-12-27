# 心海獸部署指令速查

用途：期末報告與後續更新。以下終端機命令以 Codex Cloud 的 Bash 為準；這次只產生指令文件，沒有執行正式重新部署。

網站：https://heartsea-cloud-preview.blackdog14.chatgpt.site/

站台 ID：appgprj_6ae429f1e6408191a5782ec60242d899。網站維持 Public，GitHub 維持私人。Node.js 需要 22.13 以上，建議 Node 24。

## 1. 第一次取得專案

私人 GitHub 倉庫須先有讀取權。若專案已存在，直接進入原資料夾，不要重複 clone。

```bash
git clone https://github.com/Amemiyaminto/heartsea-mindseabeast.git
cd heartsea-mindseabeast
npm ci
```

Codex Cloud 已有此專案時：

```bash
cd /workspace/heartsea-mindseabeast
node --version
git status
```

## 2. 檢查與測試

```bash
set -e
npm run check
npm test
```

任何一步失敗，先處理錯誤，不繼續發布。只有想看前端開發畫面時才執行 npm run dev；它不是正式會員伺服器。

## 3. 提交本次修改並同步 GitHub

先檢查改動，再加入要發布的檔案。git add -u 只處理已追蹤檔案，新檔案需經確認後個別加入。沒有變更時跳過 commit，不必建立空提交。

```bash
git status
git diff --check
git add -u
# 新增檔案：檢查後執行 git add 實際檔案路徑
git diff --cached --stat
git commit -m "Prepare Heartsea release"
git push origin main
```

不要加入 .env、憑證、私人備份或 outputs。這些命令保存來源，還沒有把網站發布上線。

## 4. 建置網站與封裝

先確認發布來源已全部提交。以下檢查不會清除未提交檔案；若工作目錄不乾淨，會停下來讓你處理。

```bash
set -e
test -z "$(git status --porcelain)"
npm run build
test -z "$(git status --porcelain)"
tar -czf outputs/heartsea-site.tar.gz -C outputs/deploy .
git rev-parse HEAD
realpath outputs/heartsea-site.tar.gz
```

保存最後兩行的完整 commit SHA 與封裝檔絕對路徑。若建置產生已追蹤檔案的差異，檢查並提交後重新建置；來源、建置產物和發布版本必須一致。

## 5. 真正發布 Sites：平台工具，不是 Bash 命令

目前專案沒有 npm run deploy。請在已授權的 Codex／Sites 工具中，依序完成：

1. sites.get_site：確認原站台及目前 Public 存取範圍。
2. sites.create_source_repository_write_credential：取得同一站台的短期來源寫入權限。
3. 透過 Sites 來源工具，把第四步同一個 commit 同步至站台來源分支。這與推送 GitHub 是兩個位置。
4. sites.save_site_version：傳入下面三個欄位，取得 version_id。
5. sites.deploy_site_version：用該 version_id 發布；沿用 Public，不改回私人。
6. 如仍為 pending／building／publishing，查詢該 deployment_id；等 succeeded 才算完成。

save_site_version 參數範本（不是終端機指令）：

```json
{
  "project_id": "appgprj_6ae429f1e6408191a5782ec60242d899",
  "commit_sha": "替換成第四步輸出的完整 SHA",
  "archive": "/workspace/heartsea-mindseabeast/outputs/heartsea-site.tar.gz"
}
```

deploy_site_version 參數範本：

```json
{
  "project_id": "appgprj_6ae429f1e6408191a5782ec60242d899",
  "version_id": "替換成儲存版本工具回傳的 id"
}
```

短期憑證只由工具及隱藏 stdin 處理，不放進命令、Git、PDF 或檔案。不要將 commit_sha 或 deployment_id 當成 version_id，也不要因查詢逾時盲目再發一版。

## 6. 只有後端有變更時，額外更新 Supabase

```bash
npm run build:supabase
```

產物為 outputs/supabase/heartsea-api.mjs。用已授權的 supabase.deploy_edge_function 將完整產物作為 index.mjs 發布，專案 awikcjgkfmfqrywaceic，函式 heartsea-api，保持 verify_jwt=true，確認回傳 ACTIVE。

一般文字、圖片、CSS 或報告修改，不需要重發 Edge Function。資料庫變更另走追加遷移；不可為報告重建現有資料表。詳細工具參數與設定見 DEPLOYMENT.md。

## 7. 發布後匿名查驗

下列只是唯讀 GET，不會提交會員資料：

```bash
curl -sS -o /dev/null -w '%{http_code}\n' \
  https://heartsea-cloud-preview.blackdog14.chatgpt.site/

curl -sS \
  https://heartsea-cloud-preview.blackdog14.chatgpt.site/api/session

curl -sS -o /dev/null -w '%{http_code}\n' \
  https://heartsea-cloud-preview.blackdog14.chatgpt.site/api/attempts
```

預期：首頁 200；session 為 signedIn=false；未登入讀取 attempts 回 401。現行匿名 /api/health 也回 401，不把它當成公開的 200 健康端點。最後用瀏覽器實測 1440px／390px、Google 登入、完整作答、帳號回看、匯出與分享。

## 給 Codex 的發布操作指示

「請檢查心海獸目前來源與測試，將同一個已提交 commit 建置封裝，同步 GitHub 與既有 Sites 來源，儲存版本並發布。保留目前 Public、會員驗證與資料，不重建資料庫；只有後端變更才更新 Supabase。完成後回報 commit、站台版本、網址與驗收結果。」

這段是未來可使用的操作指示，不表示本次已經執行重新部署。完整原理、環境設定與排錯請見 DEPLOYMENT.md。
