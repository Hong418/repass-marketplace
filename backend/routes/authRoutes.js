/**
 * [組員 A 負責] 會員註冊與登入路由 (/api/auth)
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

// 簽發 JWT 的共用函式
function signToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      nickname: user.nickname,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// 統一格式化回傳給前端的使用者物件（排除 passwordHash）
function formatUser(user) {
  return {
    id: user._id,
    email: user.email,
    nickname: user.nickname,
    favorites: user.favorites || [],
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register — 註冊新帳號並核發 JWT
router.post('/register', async (req, res) => {
  try {
    const { email, password, nickname } = req.body;

    if (!email || !password || !nickname) {
      return res.status(400).json({ error: '請填寫 Email、密碼與暱稱' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: '密碼長度至少需要 6 個字元' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: '此 Email 已經被註冊過了' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      email: normalizedEmail,
      passwordHash,
      nickname: String(nickname).trim(),
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (err) {
    console.error('註冊失敗：', err);
    res.status(500).json({ error: '註冊失敗，請稍後再試' });
  }
});

// POST /api/auth/login — 驗證帳號密碼並回傳 JWT
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: '請輸入 Email 與密碼' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: '帳號或密碼錯誤' });
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: '帳號或密碼錯誤' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: formatUser(user),
    });
  } catch (err) {
    console.error('登入失敗：', err);
    res.status(500).json({ error: '登入失敗，請稍後再試' });
  }
});

module.exports = router;