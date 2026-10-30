# 心海獸 MindSeaBeast

八家族、八種心海靈譜與三階段角色養成的繁體中文網站。這是完整可修改的網站原始檔，包含 40 張透明角色立繪。

## 開始開發

需要 Node.js 20 以上，不需安裝執行期套件，也不需 API 金鑰。

```sh
npm test
npm run check
npm run dev
```

開啟 http://localhost:5173。修改 dist/ 內的檔案並儲存後，預覽會自動重新整理。在 Codex Cloud 使用平台提供的連接埠／預覽功能開啟 5173；不要把 localhost 網址直接傳到手機。

## Codex Cloud 設定

1. 在 ChatGPT 網頁或桌面版選擇 Work in → Cloud → 建立環境。
2. 選取 Amemiyaminto/heartsea-mindseabeast，環境名稱可用「心海獸 Heartsea」。
3. 使用 Node.js 20 以上；此專案沒有必填的環境變數、API 金鑰或第三方套件。
4. 準備／檢查指令：node --version && npm test && npm run check。
5. 檢查結果後發布雲端環境；進入雲端任務時以 npm run dev 啟動預覽。

發布「開發環境」不等於把網站公開上線。本 repo 的 README 不代表環境已建立；請以 Codex 畫面顯示的實際狀態為準。

## 換電腦接著工作

使用相同 ChatGPT 與 GitHub 帳號，選擇這個雲端環境。重要修改請提交到儲存庫，讓其他雲端任務也能拿到。你可以對 Codex 說：

> 繼續心海獸專案。先讀 AGENTS.md 和 docs/DESIGN.md，執行 npm test 與 npm run check，再啟動 npm run dev 讓我預覽。

## 功能

- 八家族：鯤、九尾狐、玄鳥、麒麟、應龍、白澤、白虎、玄武。
- 8 張神獸、16 張男女 QQ 人、16 張男女人型，共 40 張立繪。
- 心海靈譜 12 題、三組傾向、八種原創類型；同分保留多個可能。
- 神獸 → 80 點 QQ 人 → 200 點人型；每日招呼、日記與測驗可累積成長值。
- 原有價值觀／情緒／個性測驗、分析與鯤品牌 PNG 分享卡。
- 中央夥伴、答題角落陪伴、圖鑑、JSON 養成備份匯入匯出。

## 資料與隱私

角色進度、日記與測驗答案保存在瀏覽器本機，與本開發環境及 GitHub 儲存庫分開。換網址或裝置時請先從花園匯出 JSON 備份；此版本沒有雲端玩家帳號或同步資料庫。測驗為原創探索工具，尚未經信效度驗證，非心理診斷。

## 專案結構

- dist/：可直接部署的靜態網站。
- scripts/：零套件開發伺服器與來源檢查。
- tests/：跨平台 Node 自動檢查。
- docs/DESIGN.md：家族／人格／養成設定。
- docs/ILLUSTRATION-PROMPTS.json：內建 ImageGen 的最終生成提示與參考圖檔名。

原始美術由使用者提供並經其指示延伸生成。本專案不額外授予公開素材授權。
