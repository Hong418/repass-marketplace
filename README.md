# 轉手 RE:PASS — 初始專案骨架（main）

本專案採用前後端分離架構（Express + MongoDB Atlas + Vanilla JS ES Modules），此為 3 人分工開發的初始共同骨架。

## 本機環境建置
```bash
cd backend
npm install
cp .env.example .env
# 請將群組提供的 MONGO_URI 與 JWT_SECRET 填入 backend/.env
npm run dev
```
啟動後開啟瀏覽器造訪 `http://localhost:3000`，若畫面顯示「後端與資料庫連線正常」，即可切出各自的功能分支開始開發。

## 開發分工（待透過 PR 合併）
- **組員 A**：會員註冊/登入、JWT 驗證、個人中心與收藏
- **組員 B**：市集首頁、分類篩選、商品 CRUD 與門票防黃牛檢核
- **組員 C**：商品詳情、交易狀態切換、留言問答、種子資料與 Render 部署
