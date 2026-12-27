# 報告資料的驗證範圍

查核日期：2026-12-27。

- 網站功能來源：`bfbaa46920e5f28cd49f51a09550dd70b167f180`；Sites 已發布版本 43。
- 本次重整部署文件與報告，沒有修改測驗、會員資料、重新部署後端或變更現在的 Public 範圍。
- Sites 原生查詢回報：Public，發布版本 43；擁有者已在前一回合明確要求公開。本次匿名首頁／Logo HTTP 200，session 未登入，attempts HTTP 401，未知路徑 HTTP 404。詳見 public-deployment-check.json。
- GitHub 原生查詢回報：Amemiyaminto/heartsea-mindseabeast，private=true，main 分支。教師尚需獲得讀取權或依課程要求公開。
- Node.js：v24.22.3。
- `npm run check`：成功，前端 JavaScript 與素材可讀。
- `npm test`：18 個測試檔全部通過。測試含純邏輯、控制器與模擬／暫存資料庫檢查，不等於真人 Google 登入或手機驗收。
- PDF 使用嵌入的 Noto Sans TC 字型；七份 PDF 均可讀回中文字；說明書與完整部署流程另有可開啟的 Word 稿。
- 已目視檢查說明書封面與架構圖頁，沒有把概念圖當成網站實機截圖。

尚未完成：老師條件下的真人瀏覽器操作／GitHub 存取、真實 1440px／390px 與手機操作、Google 登入往返、示範帳號回看、原生分享、截圖、錄影及四分鐘計時排練。請以實際證據補上，不能將本文件當作已通過所有驗收。

資料包只含明確列出的報告文件，不含環境設定、私密憑證、資料庫匯出或真實會員資料。沒有排定自動下線；成績確認後的下線需另行決定。
