// Nguyễn Đức Quang: đăng ký, đăng nhập, users
const router = require('express').Router();
const db = require('../config/db');
const { loi, chuoi, soNguyen, truyVan, laNgay, homNay } = require('../config/helpers');
const { xacThuc, chiQuanTri } = require('../middlewares/auth');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = process.env;

// ---------- 1, 2. Đăng ký, đăng nhập ----------
router.post('/auth/register', async (req, res) => {
  const b = req.body || {};
  const ho_ten = chuoi(b.ho_ten), email = chuoi(b.email).toLowerCase();
  const sdt = chuoi(b.so_dien_thoai), mat_khau = typeof b.mat_khau === 'string' ? b.mat_khau : '';
  if (!ho_ten || !email || !sdt || !mat_khau) throw loi(400, 'Vui lòng nhập đủ thông tin');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw loi(400, 'Email không hợp lệ');
  if (!/^\d{10,11}$/.test(sdt)) throw loi(400, 'Số điện thoại phải có 10-11 chữ số');
  if (mat_khau.length < 6) throw loi(400, 'Mật khẩu tối thiểu 6 ký tự');

  if ((await truyVan('SELECT id FROM users WHERE email = ?', [email])).length)
    throw loi(409, 'Email đã được đăng ký');
  await truyVan(
    `INSERT INTO users (ho_ten, email, so_dien_thoai, mat_khau, vai_tro)
     VALUES (?, ?, ?, ?, 'khach_hang')`,
    [ho_ten, email, sdt, await bcrypt.hash(mat_khau, 10)]);
  res.status(201).json({ message: 'Đăng ký thành công' });
});

router.post('/auth/login', async (req, res) => {
  const email = chuoi(req.body?.email), mat_khau = req.body?.mat_khau;
  if (!email || typeof mat_khau !== 'string' || !mat_khau)
    throw loi(400, 'Vui lòng nhập email và mật khẩu');
  const [u] = await truyVan('SELECT * FROM users WHERE email = ?', [email]);
  if (!u || !(await bcrypt.compare(mat_khau, u.mat_khau)))
    throw loi(401, 'Email hoặc mật khẩu không đúng');
  const token = jwt.sign({ id: u.id, vai_tro: u.vai_tro }, JWT_SECRET, { expiresIn: '1d' });
  const { mat_khau: _, ...user } = u;
  res.json({ token, user });
});

// ---------- Người dùng ----------
const COT_USER = 'id, ho_ten, email, so_dien_thoai, vai_tro, ngay_tao';

router.get('/users/me', xacThuc, async (req, res) => {
  const [u] = await truyVan(`SELECT ${COT_USER} FROM users WHERE id = ?`, [req.user.id]);
  if (!u) throw loi(404, 'Không tìm thấy tài khoản');
  res.json(u);
});
router.put('/users/me', xacThuc, async (req, res) => {
  const ho_ten = chuoi(req.body?.ho_ten), sdt = chuoi(req.body?.so_dien_thoai);
  if (!ho_ten || !/^\d{10,11}$/.test(sdt)) throw loi(400, 'Họ tên hoặc số điện thoại không hợp lệ');
  await truyVan('UPDATE users SET ho_ten = ?, so_dien_thoai = ? WHERE id = ?', [ho_ten, sdt, req.user.id]);
  res.json({ message: 'Cập nhật thành công' });
});
router.get('/users', chiQuanTri, async (req, res) => {
  res.json(await truyVan(`SELECT ${COT_USER} FROM users ORDER BY id`));
});
router.delete('/users/:id', chiQuanTri, async (req, res) => {
  if (Number(req.params.id) === req.user.id) throw loi(400, 'Không thể tự xóa tài khoản');
  const kq = await truyVan('DELETE FROM users WHERE id = ?', [req.params.id]);
  if (!kq.affectedRows) throw loi(404, 'Không tìm thấy tài khoản');
  res.json({ message: 'Đã xóa' });
});

module.exports = router;
