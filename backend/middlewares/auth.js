const jwt = require('jsonwebtoken');
const { loi } = require('../config/helpers');
const { JWT_SECRET } = process.env;

function xacThuc(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.user = jwt.verify(token, JWT_SECRET);
  } catch {
    return next(loi(401, 'Bạn cần đăng nhập'));
  }
  next();
}
const chiQuanTri = [xacThuc, (req, res, next) =>
  next(req.user.vai_tro === 'quan_tri' ? undefined : loi(403, 'Bạn không có quyền'))];

module.exports = { xacThuc, chiQuanTri };
