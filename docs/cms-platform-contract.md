# A：帳號、授權、媒體與紀錄契約

> 現況（2026/11/10）：帳號、授權、內容工作流與媒體服務均已有實作。11/03 已進行主要流程的隔離檢查，11/10 另有匿名 Session 限額與正式模式的隔離安全驗收。實際 Google OAuth 與完整回歸仍待 H。見[總計畫](admin-cms-plan.md)與[資安檢視](security-review.md)。

## 資料模型與邊界

| 模型 | 意義與約束 |
|---|---|
| User | 保留使用者名稱、角色與啟用狀態；新增正整數 `version` 作帳號／授權樂觀鎖。`passwordHash` 可為空，讓未啟用或僅 Google 身分的帳號存在；空值不能以帳密登入 |
| GoogleIdentity | 每個使用者最多一個綁定，Google `subject` 全站唯一；email 僅作資訊，不能自動合併或作為登入主鍵 |
| PasswordToken | `ACTIVATE`／`RESET`、SHA-256 Token 雜湊、有效期限及 `usedAt`；不保存明文 Token |
| CategoryGrant／ActivityGrant | 使用者與分類／活動的唯一配對；一份授權提供該範圍的閱讀、編輯、預覽、送審、撤回與還原能力，不能發布 |
| ActivityCategory | 新增 `version`；管理員修改標籤、順序與精選入口時比對版本 |
| Media | 唯一儲存鍵、原檔名、實際 MIME、大小、尺寸、SHA-256、上傳者及 `PRIVATE`／`PUBLIC`；恰好指定一個活動或分類範圍 |
| MediaReference | 版本 ID＋內容欄位路徑唯一，連到媒體 ID；被引用的媒體不可刪除 |
| AuditEntry | 操作者、動作、目標類型／ID、時間及去除敏感值的 JSON 摘要；使用者移除時保留紀錄並清空操作者關聯 |

這些 migration 保留既有帳號、角色、啟用狀態、Session、聯絡訊息與限速資料。授權及 Google 綁定透過管理流程建立。既有 65 張活動圖片沿用靜態路徑，後台新增的受管媒體則使用 `MEDIA_ROOT`。

## 帳號與 Google 流程

- 不開放公開註冊。管理員透過 `POST /admin/users` 建立使用者名稱及角色，回傳帳號與一次顯示的啟用連結。未設定密碼時，既有帳密登入驗證使用 dummy hash，不能登入。
- 啟用／重設 Token 使用 32 bytes 安全亂數，明文為 64 個十六進位字元；只保存 SHA-256 雜湊，預設 30 分鐘有效。發行新 Token 時作廢同帳號同用途的舊 Token。連結使用同來源 `/#/admin/set-password?token=...`，經既有聯絡方式交付。
- `POST /auth/password/consume` 接受任何非空密碼字串，使用 Argon2id 雜湊後，在同一交易確認連結有效、設定密碼、標記已使用並撤銷該帳號全部 Session。並行使用只能成功一次。未知、過期或重複使用統一回 400。
- `PATCH /admin/users/{userId}` 與 `PUT /admin/users/{userId}/grants` 必須攜帶目前帳號 `version`；成功遞增，過時為 409。管理員停用或降級最後一位啟用中的 ADMIN 回 409，透過 Serializable 交易防止兩位管理員同時繞過檢查。
- `GET /auth/google/start` 發起 OIDC；callback 必須驗證一次性 state、nonce、issuer、audience、授權碼及 PKCE，暫存流程 10 分鐘到期並綁定發起 Session。登入只接受已對應的 `sub`，未知身分不自動建立帳號。
- 綁定從已登入的 `POST /auth/google/link` 主動發起，攜帶 CSRF 後回 `200 { url }`，瀏覽器導向該網址；callback 綁到同一個內部 User；`sub` 已被其他帳號使用回 409。不能因 email 一樣自動合併。回跳網址使用設定的同來源，不接收任意外部 return URL。
- `GET /auth/me` 及帳密登入回傳 `EDITOR`、`GLOBAL_EDITOR`、`REVIEWER` 或 `ADMIN`。SessionGuard、AdminGuard 與 ContentScopeGuard 分別處理 Session、站務權限與內容範圍。活動列表、工作版本與歷史依當前授權過濾。

## 授權矩陣與狀態檢查

| 能力 | EDITOR | GLOBAL_EDITOR | REVIEWER | ADMIN |
|---|---|---|---|---|
| 讀取工作內容、歷史、預覽與私有媒體 | 獲授權範圍 | 全站 | 全站 | 全站 |
| 建立活動、儲存草稿、送審及還原 | 獲授權範圍 | 全站 | — | 全站 |
| 撤回送審 | 自己送審且仍有授權 | 自己送審 | — | 全站 |
| 發布、退回、下架 | — | — | 全站 | 全站 |
| 活動分類／精選入口、帳號、授權、收件匣、操作紀錄與圖片緊急撤回 | — | — | — | 可 |
| 上傳圖片 | 獲授權範圍 | 全站 | — | 全站 |
| 刪除未公開且無引用的圖片 | 獲授權範圍內自行上傳 | 自行上傳 | — | 全站 |

每次受保護請求重新讀取角色及範圍，停用、改角色或撤銷範圍於下一次請求生效。逐項授權只對 `EDITOR` 生效。建立活動需要目的分類的編輯權。活動改分類或還原至不同分類，需要原活動與目的分類的編輯權。後台內容資源回傳 `canWithdraw`。既有送審版本若缺送審人欄位，由管理員撤回。

## 媒體與操作紀錄

- `POST /admin/media` 使用 multipart，`file` 與 `activityId`／`categoryId` 二擇一；伺服器檢查實際 JPEG、PNG、WebP 格式，原檔最多 10 MiB，拒絕超過 40MP 的解碼尺寸，重新編碼並將長邊縮到最多 4096px。儲存鍵由伺服器產生，不能使用訪客檔名作磁碟路徑。
- 上傳先為 PRIVATE。私有列表需指定一個活動或分類範圍，讀取檔案走 `/admin/media/{mediaId}/file`；公開檔案走 `/public/media/{mediaId}`，私有或不存在回 404。檔案回應設定正確 MIME 與 `nosniff`；私有回應禁止快取。
- 發布交易驗證所有媒體引用與範圍、建立版本引用並公開對應媒體，再切換公開版本；資料庫與檔案失敗要清理暫存。PUBLIC 媒體不允許刪除，避免破壞歷史公開連結；下架也不能撤回訪客已下載的副本。
- 媒體 `storageKey`、SHA-256 及內部磁碟位置不放入公開 DTO。操作紀錄與業務寫入同一交易建立，涵蓋帳號、授權、送審、發布、下架、還原及媒體操作。紀錄不包含密碼、密碼雜湊、Session、CSRF、OAuth code、Token 或啟用連結。
- `GET /admin/audit-entries` 僅 ADMIN，可用目標類型／ID 篩選，每頁 20 筆，依時間及 ID 最新優先；回傳 `{ items, page, pageSize, total }`。

## 共用介面與驗收責任

共用 DTO 在 `shared/cms-contract.ts`；公開活動型別與實際驗證在 `shared/activity-content.ts`。OpenAPI 是線上介面的來源，DTO 不包含 Prisma 物件、內部儲存鍵或憑證。錯誤為 `{ message, fieldErrors?: [{ path, message }], statusCode?, error? }`；內容驗證 400、未登入／停用 401、角色／範圍／CSRF 不符 403、不存在 404、版本／唯一身分／引用／最後管理員衝突 409、限速 429。

管理端寫入使用 Session 與 CSRF，匿名啟用／重設表單先取得匿名 CSRF。公開聯絡收件沿用獨立限速流程。設密碼另須有效 Token，Google callback 使用 OIDC state 保護。管理 JSON 回應禁止快取。

匿名 CSRF 與 Google start 若需新建匿名 Session，共用每分鐘單 IP 與全站限額，預設為 30／300，可由 `ANONYMOUS_SESSION_IP_LIMIT`／`ANONYMOUS_SESSION_GLOBAL_LIMIT` 調整。有效 Session 會重用，超額回 429 並附 `Retry-After`。[資安驗收](security-review.md)

A 驗收模型、migration、唯一性／引用約束與契約完整性；C 驗收 Token 競爭、Google 綁定及即時授權；D 驗收審核交易與紀錄；E 驗收實際影像解碼、檔案存取及引用清理。未完成服務不能僅因模型／契約存在就標為可用。


## C 補充介面與設定（2026/11/03）

- `GET /admin/users/grant-options` 僅限管理員，回傳 `{ categories: [{ id, label }], activities: [{ id, title }] }`，供帳號授權選單獨立載入。
- `POST /auth/password/change` 使用登入 Session、CSRF、`currentPassword` 與 `password`，新密碼 12–1024 字元。成功回 `{ ok: true }`，撤銷所有裝置的 Session 及未使用密碼連結。此為可選操作，不強制首次改密碼。
- `APP_ORIGIN` 為固定前端來源，正式環境須 HTTPS；不接受請求中的外部 return URL。Google callback 固定為 `${APP_ORIGIN}/api/v1/auth/google/callback`；只有同時設定 GOOGLE_CLIENT_ID 與 GOOGLE_CLIENT_SECRET 才啟用 Google 流程。
- GoogleAuthFlow 保存 state 雜湊、nonce 雜湊、PKCE verifier、發起 Session、綁定目標及版本，10 分鐘到期、callback 一次性消耗。Session 刪除會連帶作廢所有流程。ID Token 交由 Google 官方 google-auth-library 驗證，另檢查 nonce。
- 最後管理員保護同時要求替代管理員已具密碼或 Google 綁定，避免待啟用帳號造成鎖死。停用帳號同時撤銷 Session 及未使用的密碼連結，角色與範圍變更於下一次請求生效。
- 後台活動與分類的 GET 已加入，歷史版本另檢查各版本分類；帳號授權選單不依賴這些內容 API。D／E 已於業務交易／檔案路由呼叫 ContentAccess，不能只依靠前置 Guard。

本次未執行測試、建置或 migration，不能據此宣稱已完成驗收或上線。OIDC 實作參考 [Google 官方 OpenID Connect 文件](https://developers.google.com/identity/openid-connect/openid-connect)。


## D／E 接入紀錄（2026/11/03）

ActivityWorkflow、CategoryService 與 MediaService 已接入真實活動及媒體路由；Multipart 檔案超過 10 MiB 可回 413。實際解碼格式白名單為 JPEG／PNG／WebP，額外拒絕動畫，統一輸出 WebP。磁碟儲存使用 MEDIA_ROOT，Docker 為 media_data volume；公開檔案與私有檔案均走 API。

儲存及發布會在同一交易檢查媒體所屬活動／分類並更新引用；發布時把受管圖片改為公開 URL 並將媒體設為 PUBLIC。刪除只能在 PRIVATE 且無任何版本引用時進行，編輯者還需是上傳者。

本輪未執行測試、建置、migration 或服務更新，不能將程式碼狀態當作正式部署及驗收通過。


### 後續簡單驗證結果（2026/11/03）

使用者後續同意簡單驗證。前後端編譯、隔離 PostgreSQL 全新 migration 與 47 項主要 HTTP 流程檢查通過；取代本次實作初期的未驗證狀態。未跑完整測試、瀏覽器及實際 Google OAuth，未變更目前網站資料庫或更新容器。細項見 admin-cms-plan.md 第 14 節。


## 系學會／系隊擴充

共同 DTO 及表單規格見 `shared/organization-content.ts`，完整規格見 [Organization CMS 契約](organization-cms-contract.md)及 [OpenAPI](organization-cms.openapi.json)。EesaOverview、Department、Team 各自保存資源、版本與媒體引用；共用原 Session、CSRF、工作流狀態及 AuditEntry。

帳號授權增加 departmentIds、teamIds，舊 PUT 若省略新欄位保留原授權；grant-options 增加 departments、teams。媒體上傳／列表 scope 擴為 activityId、categoryId、overviewId、departmentId、teamId 五選一。可讀引用位置由 GET `/admin/media/{id}/references` 提供，刪除保護涵蓋全部版本引用表。
