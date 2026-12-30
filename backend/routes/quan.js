// Nguyễn Trần Minh Quân: xem/hủy/duyệt đơn, reviews, vouchers
const router = require('express').Router();
const db = require('../config/db');
const { loi, chuoi, soNguyen, truyVan, laNgay, homNay } = require('../config/helpers');
const { xacThuc, chiQuanTri } = require('../middlewares/auth');

// ---------- 5. Lịch sử và hủy đơn ----------
router.get('/bookings/my', xacThuc, async (req, res) => {
  const status = chuoi(req.query.status) || null;
  res.json(await truyVan(
    `SELECT b.*, r.so_phong, rt.ten_loai,
       CASE WHEN rv.id IS NOT NULL THEN 1 ELSE 0 END AS da_danh_gia
     FROM bookings b JOIN rooms r ON b.room_id = r.id
     JOIN room_types rt ON r.loai_phong_id = rt.id
     LEFT JOIN reviews rv ON b.id = rv.booking_id
     WHERE b.user_id = ? AND (? IS NULL OR b.trang_thai = ?) ORDER BY b.ngay_tao DESC`,
    [req.user.id, status, status]));
});

router.put('/bookings/:id/cancel', xacThuc, async (req, res) => {
  const kq = await truyVan(
    `UPDATE bookings SET trang_thai = 'da_huy'
     WHERE id = ? AND user_id = ? AND trang_thai IN ('cho_xac_nhan', 'da_xac_nhan')`,
    [req.params.id, req.user.id]);
  if (!kq.affectedRows) throw loi(400, 'Không thể hủy đơn này');
  res.json({ message: 'Hủy đơn thành công' });
});

// ---------- 9. Quản lý đơn ----------
router.get('/bookings', chiQuanTri, async (req, res) => {
  const k = chuoi(req.query.keyword) || null;
  const s = chuoi(req.query.status) || null;
  res.json(await truyVan(
    `SELECT b.*, u.ho_ten, u.so_dien_thoai, r.so_phong, rt.ten_loai
     FROM bookings b JOIN users u ON b.user_id = u.id
     JOIN rooms r ON b.room_id = r.id JOIN room_types rt ON r.loai_phong_id = rt.id
     WHERE (? IS NULL OR u.ho_ten LIKE CONCAT('%', ?, '%')
         OR u.so_dien_thoai LIKE CONCAT('%', ?, '%') OR r.so_phong LIKE CONCAT('%', ?, '%'))
       AND (? IS NULL OR b.trang_thai = ?)
     ORDER BY b.ngay_tao DESC`, [k, k, k, k, s, s]));
});

const CHUYEN_TRANG_THAI = {
  cho_xac_nhan: ['da_xac_nhan', 'da_huy'],
  da_xac_nhan: ['da_nhan_phong', 'da_huy'],
  da_nhan_phong: ['da_tra_phong'],
};
router.put('/bookings/:id/status', chiQuanTri, async (req, res) => {
  const moi = req.body?.trang_thai;
  const [don] = await truyVan('SELECT trang_thai FROM bookings WHERE id = ?', [req.params.id]);
  if (!don) throw loi(404, 'Không tìm thấy đơn');
  if (!CHUYEN_TRANG_THAI[don.trang_thai]?.includes(moi))
    throw loi(400, 'Không thể chuyển sang trạng thái này');
  const kq = await truyVan('UPDATE bookings SET trang_thai = ? WHERE id = ? AND trang_thai = ?',
    [moi, req.params.id, don.trang_thai]);
  if (!kq.affectedRows) throw loi(409, 'Đơn vừa được thay đổi, hãy tải lại');
  res.json({ message: 'Cập nhật trạng thái thành công' });
});

// ---------- 10. Đánh giá ----------
router.get('/reviews', chiQuanTri, async (req, res) => {
  const reviews = await truyVan(
    `SELECT rv.*, u.ho_ten, r.so_phong
     FROM reviews rv
     JOIN users u ON rv.user_id = u.id
     JOIN rooms r ON rv.room_id = r.id
     ORDER BY rv.ngay_tao DESC`
  );

  res.json(reviews);
});
router.get('/rooms/:id/reviews', async (req, res) => {
  const id = req.params.id;
  const reviews = await truyVan(
    `SELECT rv.*, u.ho_ten FROM reviews rv JOIN users u ON rv.user_id = u.id
     WHERE rv.room_id = ? ORDER BY rv.ngay_tao DESC`, [id]);
  const [tong] = await truyVan(
    `SELECT COALESCE(ROUND(AVG(so_sao), 1), 0) AS diem_trung_binh, COUNT(*) AS tong_danh_gia
     FROM reviews WHERE room_id = ?`, [id]);
  res.json({ ...tong, reviews });
});

router.post('/reviews', xacThuc, async (req, res) => {
  const b = req.body || {};
  const room_id = soNguyen(b.room_id), booking_id = soNguyen(b.booking_id);
  const so_sao = soNguyen(b.so_sao);
  if (!room_id || !booking_id || !so_sao || so_sao > 5) throw loi(400, 'Dữ liệu đánh giá không hợp lệ');
  const [don] = await truyVan(
    `SELECT id, user_id, room_id FROM bookings
     WHERE id = ? AND user_id = ? AND room_id = ? AND trang_thai = 'da_tra_phong'`,
    [booking_id, req.user.id, room_id]);
  if (!don) throw loi(403, 'Chỉ được đánh giá sau khi đã trả phòng');
  // UNIQUE(booking_id) chặn đánh giá trùng (ER_DUP_ENTRY -> 409)
  await truyVan(
    'INSERT INTO reviews (user_id, room_id, booking_id, so_sao, binh_luan) VALUES (?, ?, ?, ?, ?)',
    [don.user_id, don.room_id, don.id, so_sao, chuoi(b.binh_luan) || null]);
  res.status(201).json({ message: 'Cảm ơn bạn đã đánh giá' });
});

// ---------- Voucher ----------
function duLieuVoucher(b = {}) {
  const ma = chuoi(b.ma).toUpperCase(), pt = soNguyen(b.phan_tram), luot = soNguyen(b.so_luot);
  if (!ma || !pt || pt > 100 || !luot || !laNgay(b.ngay_het_han)) throw loi(400, 'Dữ liệu voucher không hợp lệ');
  return [ma, pt, luot, b.ngay_het_han];
}
router.get('/vouchers', xacThuc, async (req, res) => {
  const admin = req.user.vai_tro === 'quan_tri' ? 1 : 0;
  res.json(await truyVan('SELECT * FROM vouchers WHERE ? = 1 OR ngay_het_han >= ?', [admin, homNay()]));
});
router.post('/vouchers', chiQuanTri, async (req, res) => {
  const kq = await truyVan('INSERT INTO vouchers (ma, phan_tram, so_luot, ngay_het_han) VALUES (?, ?, ?, ?)',
    duLieuVoucher(req.body));
  res.status(201).json({ id: kq.insertId });
});
router.put('/vouchers/:id', chiQuanTri, async (req, res) => {
  const kq = await truyVan('UPDATE vouchers SET ma = ?, phan_tram = ?, so_luot = ?, ngay_het_han = ? WHERE id = ?',
    [...duLieuVoucher(req.body), req.params.id]);
  if (!kq.affectedRows) throw loi(404, 'Không tìm thấy voucher');
  res.json({ message: 'Cập nhật thành công' });
});
router.delete('/vouchers/:id', chiQuanTri, async (req, res) => {
  const kq = await truyVan('DELETE FROM vouchers WHERE id = ?', [req.params.id]);
  if (!kq.affectedRows) throw loi(404, 'Không tìm thấy voucher');
  res.json({ message: 'Đã xóa' });
});

module.exports = router;
