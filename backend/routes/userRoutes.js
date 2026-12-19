/**
 * [組員 A 負責] 個人中心與收藏路由 (/api/users)
 */
const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Item = require('../models/Item');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// 此模組底下的所有路由都必須先通過 JWT 驗證
router.use(authMiddleware);

// GET /api/users/me — 取得當前登入者資料、我的刊登與我的收藏
router.get('/me', async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-passwordHash')
      .populate({
        path: 'favorites',
        populate: { path: 'sellerId', select: 'nickname' },
      });

    if (!user) {
      return res.status(404).json({ error: '找不到使用者資料' });
    }

    const myItems = await Item.find({ sellerId: req.user.id })
      .sort({ createdAt: -1 });

    // 過濾掉可能已被賣家刪除的收藏商品（populate 後會變 null）
    const favorites = (user.favorites || []).filter(Boolean);

    res.json({
      user: {
        id: user._id,
        email: user.email,
        nickname: user.nickname,
        favorites: favorites.map((item) => item._id),
        createdAt: user.createdAt,
      },
      myItems,
      favorites,
    });
  } catch (err) {
    console.error('取得個人資料失敗：', err);
    res.status(500).json({ error: '取得個人資料失敗' });
  }
});

// POST /api/users/favorites/:itemId — 新增或取消收藏指定商品（Toggle）
router.post('/favorites/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({ error: '無效的商品 ID' });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ error: '找不到該商品' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: '找不到使用者資料' });
    }

    const alreadyFavorited = user.favorites.some(
      (favId) => favId.toString() === itemId
    );

    if (alreadyFavorited) {
      user.favorites.pull(itemId);
    } else {
      user.favorites.addToSet(itemId);
    }
    await user.save();

    res.json({
      favorited: !alreadyFavorited,
      favorites: user.favorites,
      message: alreadyFavorited ? '已取消收藏' : '已加入收藏',
    });
  } catch (err) {
    console.error('切換收藏失敗：', err);
    res.status(500).json({ error: '操作收藏失敗' });
  }
});

module.exports = router;