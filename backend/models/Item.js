/**
 * [組員 B 負責] Items 資料表 Schema（關聯 Users）
 */
const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    category: {
      type: String,
      required: true,
      enum: ['演唱會門票', '官方周邊', '二手書'],
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    condition: {
      type: String,
      required: true,
      trim: true,
      default: '九成新',
    },
    status: {
      type: String,
      enum: ['販售中', '洽談中', '已售出'],
      default: '販售中',
    },
    location: {
      type: String,
      trim: true,
      default: '校內面交／超商寄送',
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Item', itemSchema);