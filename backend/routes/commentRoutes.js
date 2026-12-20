/** 商品留言問答 CRUD API */
const express = require('express');
const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const Item = require('../models/Item');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/items/:id/comments => 讀取商品所有留言（免登入）
router.get('/items/:id/comments', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: '無效的商品 ID' });
    }

    const comments = await Comment.find({ itemId: req.params.id })
      .populate('authorId', 'nickname')
      .sort({ createdAt: 1 }); // 留言照時間從舊到新排列

    res.json({ comments });
  } 
  
  catch (err) {
    res.status(500).json({ error: '讀取留言失敗：' + err.message });
  }
});

// POST /api/items/:id/comments => 發布新留言（需登入）
router.post('/items/:id/comments', authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: '無效的商品 ID' });
    }

    const { content } = req.body;
    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ error: '留言內容不可為空白' });
    }

    const trimmed = content.trim();
    if (trimmed.length > 500) {
      return res.status(400).json({ error: '留言內容最多 500 個字元' });
    }

    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: '找不到該商品' });
    }

    const comment = await Comment.create({
      itemId: item._id,
      authorId: req.user.id,
      content: trimmed,
    });

    const populated = await comment.populate('authorId', 'nickname');
    res.status(201).json({ comment: populated });
  } 
  
  catch (err) {
    res.status(500).json({ error: '發布留言失敗：' + err.message });
  }
});

// DELETE /api/comments/:commentId => 刪除留言（僅限留言本人）
router.delete('/comments/:commentId', authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.commentId)) {
      return res.status(400).json({ error: '無效的留言 ID' });
    }

    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ error: '找不到該則留言' });
    }
    if (comment.authorId.toString() !== req.user.id) {
      return res.status(403).json({ error: '權限不足：只能刪除自己的留言' });
    }

    await comment.deleteOne();
    res.json({ message: '留言已刪除' });
  } 
  
  catch (err) {
    res.status(500).json({ error: '刪除留言失敗：' + err.message });
  }
});

module.exports = router;