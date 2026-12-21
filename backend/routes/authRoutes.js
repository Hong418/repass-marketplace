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

    if(await User.findOne({ nickname: nickname })){
      return res.status(409).json({ error: '此 nickname 已經被使用了' });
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

// POST /api/auth/login — 支援 Email 或暱稱 + 密碼登入
router.post('/login', async (req, res) => {
  try {
    // 前端欄位可以統一傳 identifier（或是相容舊版的 email / nickname）
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({ error: '請輸入 Email / 暱稱與密碼' });
    }

    const account = String(identifier).trim();
    const user = await User.findOne({
      $or: [
        { email: account.toLowerCase() },
        { nickname: account },
      ],
    });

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