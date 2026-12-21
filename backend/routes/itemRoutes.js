/**
 * 商品 API
 * GET /api/items、GET /api/items/:id、POST /api/items、PUT /api/items/:id
 * PATCH /api/items/:id/status、DELETE /api/items/:id
 */
const express = require('express');
const mongoose = require('mongoose');
const Item = require('../models/Item');
const Comment = require('../models/Comment');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

const TICKET = '演唱會門票';
const CATEGORIES = ['演唱會門票', '官方周邊', '二手書'];
const STATUSES = ['販售中', '洽談中', '已售出'];

// ---------- 工具函式 ----------

/** 把使用者輸入的搜尋字串轉成安全的正規表達式（避免 regex 注入） */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 價格欄位轉成數字；不合法回傳 NaN */
function toPrice(value) {
  if (value === '' || value === null || value === undefined) return NaN;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

/** 門票防黃牛：轉售價不可高於票面原價。通過回傳 null，否則回傳錯誤訊息 */
function checkTicketPrice(category, price, originalPrice) {
  if (category === TICKET && price > originalPrice) {
    return `門票轉售價（NT$ ${price}）不得高於票面原價（NT$ ${originalPrice}）`;
  }
  return null;
}

/** 把 Mongoose 驗證錯誤轉成給使用者看的訊息 */
function validationMessage(err) {
  const first = Object.values(err.errors || {})[0];
  return first ? `欄位「${first.path}」格式不正確` : '商品資料格式不正確';
}

function isSeller(item, user) {
  return String(item.sellerId) === String(user.id);
}

// ---------- GET /api/items（公開）----------
router.get('/', async (req, res) => {
  try {
    const filter = {};

    const { category, q } = req.query;
    if (typeof category === 'string' && CATEGORIES.includes(category)) {
      filter.category = category;
    }
    if (typeof q === 'string' && q.trim()) {
      const keyword = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ title: keyword }, { description: keyword }];
    }

    const items = await Item.find(filter)
      .populate('sellerId', 'nickname')
      .sort({ createdAt: -1 });

    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: '讀取商品列表失敗：' + err.message });
  }
});

// ---------- GET /api/items/:id（公開）----------
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: '找不到此商品' });
    }

    const item = await Item.findById(req.params.id).populate('sellerId', 'nickname');
    if (!item) {
      return res.status(404).json({ error: '找不到此商品' });
    }

    res.json({ item });
  } catch (err) {
    res.status(500).json({ error: '讀取商品失敗：' + err.message });
  }
});

// ---------- POST /api/items（需登入）----------
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, category, condition, location, description } = req.body;
    const price = toPrice(req.body.price);
    const originalPrice = toPrice(req.body.originalPrice);

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: '請輸入商品標題' });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: '請選擇正確的商品分類' });
    }
    if (Number.isNaN(price)) {
      return res.status(400).json({ error: '轉售價請輸入 0 以上的數字' });
    }
    if (Number.isNaN(originalPrice)) {
      return res.status(400).json({ error: '原價請輸入 0 以上的數字' });
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ error: '請輸入商品描述' });
    }

    // 防黃牛
    const ticketError = checkTicketPrice(category, price, originalPrice);
    if (ticketError) {
      return res.status(400).json({ error: ticketError });
    }

    // 只收白名單欄位：status、sellerId 一律不接受前端傳入
    const data = {
      title,
      category,
      price,
      originalPrice,
      description,
      sellerId: req.user.id,
    };
    if (condition) data.condition = condition;
    if (location) data.location = location;

    const item = await Item.create(data);
    res.status(201).json({ item });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: validationMessage(err) });
    }
    res.status(500).json({ error: '刊登商品失敗：' + err.message });
  }
});

// ---------- PUT /api/items/:id（僅賣家本人）----------
// 可編輯：標題、價格、原價、狀況、面交方式、描述。分類與交易狀態不可由此修改。
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: '找不到此商品' });
    }

    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: '找不到此商品' });
    }
    if (!isSeller(item, req.user)) {
      return res.status(403).json({ error: '只有賣家本人可以編輯此商品' });
    }

    const { title, condition, location, description } = req.body;

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ error: '商品標題不可為空白' });
      }
      item.title = title;
    }
    if (description !== undefined) {
      if (!String(description).trim()) {
        return res.status(400).json({ error: '商品描述不可為空白' });
      }
      item.description = description;
    }
    if (condition) item.condition = condition;
    if (location) item.location = location;

    if (req.body.price !== undefined) {
      const price = toPrice(req.body.price);
      if (Number.isNaN(price)) {
        return res.status(400).json({ error: '轉售價請輸入 0 以上的數字' });
      }
      item.price = price;
    }
    if (req.body.originalPrice !== undefined) {
      const originalPrice = toPrice(req.body.originalPrice);
      if (Number.isNaN(originalPrice)) {
        return res.status(400).json({ error: '原價請輸入 0 以上的數字' });
      }
      item.originalPrice = originalPrice;
    }

    // 用更新後的價格再檢查一次
    const ticketError = checkTicketPrice(item.category, item.price, item.originalPrice);
    if (ticketError) {
      return res.status(400).json({ error: ticketError });
    }

    await item.save();
    res.json({ item });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: validationMessage(err) });
    }
    res.status(500).json({ error: '更新商品失敗：' + err.message });
  }
});

// ---------- PATCH /api/items/:id/status（僅賣家本人）----------
router.patch('/:id/status', authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: '找不到此商品' });
    }

    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: '無效的交易狀態' });
    }

    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: '找不到此商品' });
    }
    if (!isSeller(item, req.user)) {
      return res.status(403).json({ error: '只有賣家本人可以切換交易狀態' });
    }

    item.status = status;
    await item.save();
    res.json({ item });
  } catch (err) {
    res.status(500).json({ error: '更新交易狀態失敗：' + err.message });
  }
});

// ---------- DELETE /api/items/:id（僅賣家本人）----------
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: '找不到此商品' });
    }

    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: '找不到此商品' });
    }
    if (!isSeller(item, req.user)) {
      return res.status(403).json({ error: '只有賣家本人可以刪除此商品' });
    }

    await Comment.deleteMany({ itemId: item._id });
    await User.updateMany({ favorites: item._id }, { $pull: { favorites: item._id } });
    await item.deleteOne();
    res.json({ message: '商品與相關留言已刪除' });
  } catch (err) {
    res.status(500).json({ error: '刪除商品失敗：' + err.message });
  }
});

module.exports = router;