/** 商品留言問答 CRUD API */

const express = require('express');
const Comment = require('../models/Comment');
const Item = require('../models/Item');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/items/:id/comments => 讀取商品所有留言(不用登入)
router.get('/items/:id/comments', async (req, res) => {
  try {
    const comments = await Comment.find({ itemId: req.params.id })
      .populate('authorId', 'nickname email')
      .sort({ createdAt: 1 }); //留言照時間從舊到新排列

    res.json({ comments });
  }

  catch (err) {
    res.status(500).json({ error: '讀取留言失敗：' + err.message });
  }
});

// POST /api/items/:id/comments => 發布新留言（要登入）
router.post('/items/:id/comments', authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: '留言內容不可為空白' });
    }

    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: '找不到該商品' });
    }

    const comment = await Comment.create({
      itemId: item._id,
      authorId: req.user.id,
      content: content.trim(),
    });

    const populated = await comment.populate('authorId', 'nickname email');
    res.status(201).json({ comment: populated });
  }

  catch (err) {
    res.status(500).json({ error: '發布留言失敗：' + err.message });
  }
});

// DELETE /api/comments/:commentId => 刪除留言(僅限留言本人)
router.delete('/comments/:commentId', authMiddleware, async (req, res) => {
  try {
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