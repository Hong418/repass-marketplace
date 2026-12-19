/**
 * [組員 A 負責] JWT 權限驗證 Middleware
 */
const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '請先登入（缺少授權 Token）' });
  }

  const token = authHeader.split(' ')[1];
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('錯誤：缺少 JWT_SECRET 環境變數');
    return res.status(500).json({ error: '伺服器設定錯誤' });
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      nickname: decoded.nickname,
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: '登入已過期或 Token 無效，請重新登入' });
  }
}

module.exports = authMiddleware;