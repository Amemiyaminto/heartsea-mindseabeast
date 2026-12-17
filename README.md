# 心海獸｜心理測驗收藏館

以心理測驗為入口，收藏不同時間的回答與理解。登入後自動保存，使用者可自行分享結果，選擇紀錄匯出給自己的 AI。

目前預覽：https://heartsea-cloud-preview.blackdog14.chatgpt.site/

網站仍為擁有者私人預覽；一般朋友取得連結後仍需有網站存取權。Google 已啟用，Email 為專案團隊信箱的連結登入測試；不因這次改版而公開網站。

## 本次版本：原創靠岸故事

- Logo 靠左；首頁、心理測驗、我的紀錄、登入帳號一起靠右，使用一致的金色角飾按鈕。手機有折疊選單和底部導覽。
- 全部測驗都在站內作答，不提供外站測驗或外站結果補登。
- 十二心源的新作答入口已撤下，舊網址返回測驗館；過往紀錄、題目、分數、草稿與固定版本仍保留。
- 原會員自動備份、版本衝突保護、暫停／刪除功能保留；統計另行選擇，新帳號預設關閉。
- 自我覺察與花園保留於次要入口，角色提供品牌陪伴。

## 六個分類與測驗

| 分類 | 測驗 | 規則 |
| --- | --- | --- |
| 個性人格 | 個性與行為探索 | 原有 12 題，計分與歷史不變 |
| 情緒壓力 | 情緒與壓力覺察 | 原有 12 題，計分與歷史不變 |
| 關係互動 | 你會怎麼，把一個人放進心裡？ | 新增 18 道情境題，六種靠岸故事，可並列 |
| 關係互動 | 人際互動偏好 | 12 題，四個重要程度面向 |
| 戀愛探索 | 戀愛相處偏好 | 新增 12 題，單身也可作答，不算配對率 |
| 價值優勢 | 核心價值觀探索 | 原有 12 題，不由價值推論能力 |
| 工作興趣 | 工作環境偏好 | 新增 12 題，只探索環境條件，不作職業適任評估 |

三份新探索各面向三題，以 0–4 重要程度取平均，呈現完整輪廓，不強迫選出類型。可略過並保留草稿，答完才產生結果。所有內容均為原創探索，尚未經信效度驗證，非心理診斷。

本次沒有登入台灣雲端書庫或引用書中題庫。[內容與來源](docs/TEST-COLLECTION.md)。

## 紀錄、分享與 AI 匯出

- 完成測驗即保存凍結題目、答案、結果、完成日期及題庫／計分版本；重測新增紀錄，不覆寫舊結果。
- 資料先保存於瀏覽器，會員預設自動備份。頁面開啟且有網路時才能上傳；換裝置可載入同帳號進度，雙邊修改時先保留再選擇。
- 分享入口預設沒有私人結果；在分享頁或歷史紀錄中自行勾選，才加入所選結果文字或分數。分享不包含帳號 Email 或每題原始答案。
- 在我的紀錄選擇數份紀錄，下載 AI 可閱讀的 Markdown 或 JSON。預設不包含題目／每題答案，需另外勾選。網站不串接付費 AI，也不會自動把資料送給 AI。
- AI 匯出不包含花園日記、心情整理或登入資料；完整備份與可合併匯入的歷史 JSON 仍保留原功能。匯出資料可能包含私人資訊，請自行保管。
- 管理者只讀另行選擇參與統計的彙整結果；至少十個帳號且隱藏小格，不提供逐人答案或題目編輯。

## 路由

| 畫面 | 路由 |
| --- | --- |
| 首頁／分類搜尋 | #home 或 #tests |
| 測驗說明、作答、結果 | #intro/romance、#play/romance、#result/romance 等 |
| 靠岸故事說明、作答、結果 | #story/intro、#story/play、#story/result |
| 分享與 PNG 下載 | 舊測驗 #share/測驗代碼；靠岸故事從結果頁開啟分享卡 |
| 我的紀錄／單份結果 | #self-map/tests、#test-record/紀錄編號 |
| 登入／帳號設定 | #member |
| 我的測驗紀錄（統一入口） | #self-map/tests |
| 自我覺察／練習 | #awareness、#awareness/practices |
| 花園／品牌／隱私 | #garden、#about、#privacy |

七份主要測驗代碼：harbor、self、emotions、relationships、romance、values、work。舊八型與十二心源的歷史保留原版本，不換算。

## 開發

Node.js 22.13 以上，依鎖定套件安裝。

- npm test：計分、歷史、會員、雲端、集合搜尋、選擇性匯出與互動測試。
- npm run check：前端編譯、引用檔案與角色素材檢查。
- npm run dev：本機／Cloud 開發服務。
- npm run build：Sites Worker 與前端輸出至 outputs/deploy。
- npm run build:supabase：Supabase Edge API 輸出。

新增題庫發布用 scripts/publish-story-catalog.mjs 或 scripts/publish-preference-catalog.mjs 追加固定版本，不修改既有發布內容。輸出、資料庫、使用者備份與密鑰不進 Git。GitHub 推送與 Sites 部署是不同步驟。

## 主要檔案與資料

- dist/collection-core.js、collection-ui.js、collection.css：收藏館介面、分類搜尋、結果分享和 AI 匯出。
- dist/story-core.js、story-ui.js、story.css：18 題原創情境故事、六種結果、PNG／原生分享、草稿接續。
- dist/data.js：原有三份探索。dist/preference-data.js：三份新探索。
- dist/test-history-core.js、test-history-ui.js：不可變歷史快照與備份。
- dist/member-data.js、member-ui.js：帳號進度綁定、自動備份與衝突處理。
- server/definitions.mjs、published-catalog.json：九份固定發布內容，含兩份保留歷史版本。
- server/worker.mjs、postgres-db.mjs、supabase-edge.mjs：驗證、固定 RPC、後端計分與本人資料權限。

資料鍵 mindsea-v2、mindsea-test-history-v1、mindsea-garden-v3、mindsea-reflection-v1、mindsea-learning-v1 皆保持相容。

[會員設定](docs/MEMBERSHIP-SETUP.md) · [Supabase 建置進度](docs/SUPABASE-MIGRATION.md) · [後端架構](docs/BACKEND.md) · [心理學研究與限制](docs/PSYCHOLOGY-IMPLEMENTATION.md)

### 帳號紀錄流程（2026-12-12）

登入後自動載入帳號結果；完成站內測驗即自動保存，不再區分本機與雲端列表，也沒有手動上傳或同步按鈕。「我的測驗紀錄」統一提供分類、結果詳情、分享、刪除與自選 AI 匯出。舊的 #cloud-tests、#cloud-record 路由只保留相容導向。

瀏覽器暫存和待儲存佇列屬內部容錯機制。離線結果保留在該帳號佇列，連線／返回頁面後重試，僅收到伺服器確認才顯示已儲存。帳號完整備份中的舊結果自動整理為未驗證歷史，不重新計分、不參與統計。換帳號不會自動採用前一個人的內容；匿名統計保持獨立選擇。

Supabase 使用新增的 record_deletions 與服務專用 v3 RPC，單筆刪除也清理完整備份，舊裝置不能把已刪結果加回來。保留已有的停止記錄與刪除設定。其他領域的真正版本衝突仍需保留兩份再確認，避免覆寫私人草稿。


### 原創靠岸故事

參考社群分享型測驗的情境、結果與分享動線，新撰 18 題及六種故事。保留同分與完整六面向，不作人口排名、心理診斷或配對率。結果卡使用現有核准的汐羽插畫與原創海洋線稿圖案，不含帳號識別或逐題答案。

已登入完成即自動保存；未登入先保留在裝置，登入後由既有所有權檢查與自動收藏處理。重測追加紀錄。後端使用不可變 harbor-2026-12-13-1／q1-af56e40／story-1，沿用現有資料表與 v3 RPC，沒有新增資料表或付費 AI。

完整內容及設計理由見 docs/STORY-QUIZ-CONCEPT.md。自動化涵蓋 18 題互動、略過補答、重開接續、六類可達、同分、錯誤答案、完整快照、分享隱私與後端保存；真實手機瀏覽器及 Google 登入往返仍待驗收。
