/**
 * [共同骨架] Express 伺服器進入點、MongoDB Atlas 連線與前端靜態資源託管
 * 各組員透過 PR 新增路由檔案後，請取消對應區塊的註解。
 */
require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// ========== 待各組員透過 PR 解除註解 ==========
// [組員 A] const authRoutes = require('./routes/authRoutes');
// [組員 A] const userRoutes = require('./routes/userRoutes');
// [組員 B + C] const itemRoutes = require('./routes/itemRoutes');
// [組員 C] const commentRoutes = require('./routes/commentRoutes');
// =============================================

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// 骨架健康檢查 API（用來確認伺服器與 MongoDB Atlas 連線狀態）
app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.json({
    status: 'ok',
    dbConnected: dbReady,
    dbName: mongoose.connection.name || null,
    message: dbReady ? 'RE:PASS 後端與資料庫連線正常' : '後端已啟動，但資料庫尚未連線',
  });
});

// ========== 待各組員透過 PR 掛載 API 路由 ==========
// [組員 A] app.use('/api/auth', authRoutes);
// [組員 A] app.use('/api/users', userRoutes);
// [組員 B + C] app.use('/api/items', itemRoutes);
// [組員 C] app.use('/api', commentRoutes);
// =================================================

// 託管前端靜態網頁（讓 http://localhost:3000 可直接開啟）
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: '找不到對應的 API 路徑（該模組可能尚未合併）' });
  }
  res.sendFile(path.join(frontendPath, 'index.html'));
});

async function startServer() {
  if (!process.env.MONGO_URI) {
    console.error('錯誤：請先在 backend/.env 設定 MONGO_URI');
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Atlas 連線成功（資料庫：${mongoose.connection.name}）`);
    app.listen(PORT, () => {
      console.log(`RE:PASS 骨架伺服器已啟動：http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('MongoDB 連線失敗：', err.message);
    process.exit(1);
  }
}

startServer();
