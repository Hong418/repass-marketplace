# 轉手 RE:PASS — 演唱會門票 / 官方周邊 / 二手書交易平台

## 1. 專案簡介

**轉手 RE:PASS** 是一個專門為學生和同好設計的二手交流平台，聚焦於**演唱會門票**、**官方周邊**與**二手書**三大品項。平台採用前後端分離架構（Vanilla JS ES Modules + Node.js / Express + MongoDB Atlas），解決社群貼文交易資訊零散、交易狀態不透明與黃牛哄抬票價的問題。

### 核心功能亮點
* **三大分類與即時搜尋**：支援依「演唱會門票」、「官方周邊」、「二手書」分類篩選，並可透過關鍵字搜尋標題與商品描述。
* **門票防黃牛原價檢核**：刊登演唱會門票時自動比對「轉售價格」與「票面原價」，符合原價或低於原價轉讓者自動標示「原價讓票」認證標章。
* **完整交易狀態流轉**：賣家可於商品詳情頁即時切換 `販售中`、`洽談中`、`已售出` 狀態，避免買家重複詢問。
* **商品留言問答板**：買賣雙方可針對座位排數、商品細節與面交地點留言互動，系統自動標示「賣家」身分，並限制僅留言本人可刪除留言。
* **會員驗證與個人中心**：採用 JWT（JSON Web Token）進行登入狀態與權限控管，提供「我的刊登」管理與「我的收藏」追蹤清單。

### 團隊分工表

姓名／學號 | 負責模組 | 主要負責檔案 |
| :--- | :--- | :--- |
**陳威任/01457035** | 會員系統、JWT 權限驗證與個人中心 | `User.js`, `authMiddleware.js`, `authRoutes.js`, `userRoutes.js`, `api.js`, `auth.js`, `profile.js`|
**陳廷宥/01457017** | 市集首頁、搜尋篩選與商品 CRUD | `Item.js`, `itemRoutes.js`, `style.css`, `home.js`, `itemForm.js` |
**陳宥宏/01457001** | 商品詳情、狀態切換、留言問答、假資料與部署 | `Comment.js`, `commentRoutes.js`, `seed.js`, `itemDetail.js`, `itemRoutes.js`, `comments.js`, `README.md` |
---

## 2. 系統架構圖

本系統採用三層式全端架構，前後端部署於 **Render**，資料庫託管於 **MongoDB Atlas**：

![轉手 RE:PASS 系統架構圖](./docs/architecture.png)

### 資料表關聯設計（MongoDB Collections）
1. **Users**：儲存會員基本資料（`email`、`passwordHash`、`nickname`）及收藏商品的 ObjectId 陣列（`favorites` → ref `Item`）。
2. **Items**：儲存商品標題、分類、轉售價、原價、交易狀態與賣家關聯（`sellerId` → ref `User`）。
3. **Comments**：儲存留言內容與時間戳記，並關聯所屬商品（`itemId` → ref `Item`）與留言者（`authorId` → ref `User`）。

---

## 3. 環境設定與啟動步驟

### 事前準備
* 安裝 **Node.js**（建議 v18 以上版本）
* 準備 **MongoDB Atlas** 連線字串（`MONGO_URI`）

### 本機安裝與啟動
1. **下載專案並進入後端資料夾**
   ```bash
   git clone <本專案 GitHub Repo 網址>
   cd repass-marketplace/backend
   ```

2. **安裝後端相依套件**
   ```bash
   npm install
   ```

3. **設定環境變數（`.env`）**
   複製範本檔案並填入實際連線資訊（`.env` 已列入 `.gitignore`，不會上傳至 GitHub）：
   ```bash
   cp .env.example .env
   ```
   開啟 `backend/.env` 並設定以下欄位：
   ```env
   PORT=3000
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/Secondhand?retryWrites=true&w=majority
   JWT_SECRET=請填入自訂的隨機加密字串
   ```

4. **匯入初始測試假資料（Seed）**
   ```bash
   npm run seed
   ```
   * **預設測試帳號 1**：`lin@repass.tw` / `password123`（林安可）
   * **預設測試帳號 2**：`chen@repass.tw` / `password123`（陳冠宇）

5. **啟動開發伺服器**
   ```bash
   npm run dev
   ```
   啟動成功後，打開瀏覽器造訪 `http://localhost:3000` 即可使用（後端已內建託管 `frontend/` 靜態網頁）。

### 雲端部署說明（Render + MongoDB Atlas）
* **線上部署網址**：（待功能整合完畢後由 陳宥宏 上線並補上 Render 網址）
* **部署設定重點**：
  1. **MongoDB Atlas**：於 Network Access 加入 `0.0.0.0/0` 允許 Render 伺服器連線。
  2. **Render Web Service（後端）**：Root Directory 設為 `backend`，Build Command 為 `npm install`，Start Command 為 `npm start`，並於 Environment Variables 設定 `MONGO_URI` 與 `JWT_SECRET`。
  3. **Render Static Site（前端）**：Publish Directory 設為 `frontend`，並將 `frontend/js/api.js` 內的正式環境 API 位址指向 Render 後端網址。

---

## 4. API 文件摘要

> 註：以下為本組約定之 RESTful API 規格，目前已實作 `/api/health` 骨架，其餘 routes 正由3個組員各自開branch開發中。

| 模組 | Method | Endpoint | 權限需求 | 功能說明 |
| :--- | :--- | :--- | :--- | :--- |
| **系統** | `GET` | `/api/health` | 公開 | 檢查 Express 伺服器與 MongoDB 連線狀態 |
| **會員** | `POST` | `/api/auth/register` | 公開 | 註冊新帳號（密碼經 `bcryptjs` 雜湊加密）並核發 JWT |
| **會員** | `POST` | `/api/auth/login` | 公開 | 驗證帳號密碼並回傳 JWT Token 與使用者資訊 |
| **個人** | `GET` | `/api/users/me` | 需登入 | 取得當前登入者資料、我的刊登列表與我的收藏列表 |
| **個人** | `POST` | `/api/users/favorites/:itemId` | 需登入 | 新增或取消收藏指定商品（Toggle 切換） |
| **商品** | `GET` | `/api/items` | 公開 | 取得商品列表（支援 `?category=` 分類與 `?q=` 關鍵字篩選） |
| **商品** | `GET` | `/api/items/:id` | 公開 | 取得單一商品詳細資訊與賣家資料 |
| **商品** | `POST` | `/api/items` | 需登入 | 刊登新商品 |
| **商品** | `PUT` | `/api/items/:id` | 僅賣家本人 | 編輯商品標題、價格、原價、狀況與描述 |
| **商品** | `PATCH` | `/api/items/:id/status` | 僅賣家本人 | 更新商品交易狀態（`販售中` / `洽談中` / `已售出`） |
| **商品** | `DELETE` | `/api/items/:id` | 僅賣家本人 | 刪除商品並連動清除該商品底下所有留言 |
| **留言** | `GET` | `/api/items/:id/comments` | 公開 | 取得特定商品的所有留言列表（依時間正序排列） |
| **留言** | `POST` | `/api/items/:id/comments` | 需登入 | 於指定商品下發布新留言 |
| **留言** | `DELETE` | `/api/comments/:commentId` | 僅留言本人 | 刪除自己發布的留言 |

---

## 5. AI 工具使用說明

本專案的程式骨架和初期架構規劃由 **Google Gemini** 作為協作輔助工具，協助團隊建立統一的開發地基和模組切分標準；後續各項功能實作、細節調整與雲端部署，則由三位組員各自切出 Feature Branch 進行開發、人工審查與整合測試。