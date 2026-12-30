// Nguyễn Văn Duy: đặt phòng, payments, thống kê doanh thu
const router = require('express').Router();
const db = require('../config/db');
const { loi, chuoi, soNguyen, truyVan, laNgay, homNay } = require('../config/helpers');
const { xacThuc, chiQuanTri } = require('../middlewares/auth');

// ---------- 4. Đặt phòng ----------
router.post('/bookings', xacThuc, async (req, res) => {
  const b = req.body || {};
  const room_id = soNguyen(b.room_id), so_khach = soNguyen(b.so_khach);
  const { ngay_nhan_phong: nhan, ngay_tra_phong: tra } = b;
  if (!room_id || !so_khach) throw loi(400, 'Phòng hoặc số khách không hợp lệ');
  if (!laNgay(nhan) || !laNgay(tra) || nhan < homNay() || tra <= nhan)
    throw loi(400, 'Ngày nhận/trả phòng không hợp lệ');

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[room]] = await conn.execute(
      `SELECT r.id, r.trang_thai, rt.gia_moi_dem, rt.suc_chua FROM rooms r
       JOIN room_types rt ON r.loai_phong_id = rt.id WHERE r.id = ? FOR UPDATE`, [room_id]);
    if (!room || room.trang_thai !== 'san_sang') throw loi(400, 'Phòng không sẵn sàng');
    if (so_khach > room.suc_chua) throw loi(400, 'Vượt quá sức chứa của phòng');
    const [trung] = await conn.execute(
      `SELECT id FROM bookings WHERE room_id = ? AND trang_thai <> 'da_huy'
       AND ngay_nhan_phong < ? AND ngay_tra_phong > ?`, [room_id, tra, nhan]);
    if (trung.length) throw loi(409, 'Phòng đã được đặt trong khoảng ngày này');

    const so_dem = (Date.parse(tra) - Date.parse(nhan)) / 86400000;
    let tong_tien = so_dem * room.gia_moi_dem;
    let voucher_id = null;
    const ma = chuoi(b.ma_voucher);
    if (ma) {
      // khóa voucher để không bị dùng quá số lượt
      const [[v]] = await conn.execute('SELECT * FROM vouchers WHERE ma = ? FOR UPDATE', [ma]);
      if (!v || v.ngay_het_han < homNay()) throw loi(400, 'Voucher không hợp lệ hoặc đã hết hạn');
      const [[dem]] = await conn.execute(
        `SELECT COUNT(*) AS n FROM bookings WHERE voucher_id = ? AND trang_thai <> 'da_huy' FOR UPDATE`, [v.id]);
      if (dem.n >= v.so_luot) throw loi(400, 'Voucher đã hết lượt dùng');
      tong_tien -= Math.round(tong_tien * v.phan_tram / 100);
      voucher_id = v.id;
    }
    const [kq] = await conn.execute(
      `INSERT INTO bookings (user_id, room_id, ngay_nhan_phong, ngay_tra_phong,
       so_khach, tong_tien, trang_thai, ghi_chu, voucher_id)
       VALUES (?, ?, ?, ?, ?, ?, 'cho_xac_nhan', ?, ?)`,
      [req.user.id, room_id, nhan, tra, so_khach, tong_tien, chuoi(b.ghi_chu) || null, voucher_id]);
    await conn.commit();
    res.status(201).json({ id: kq.insertId, so_dem, tong_tien, trang_thai: 'cho_xac_nhan' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

// ---------- Thanh toán (mô phỏng, chưa nối cổng thanh toán thật) ----------
router.post('/payments', xacThuc, async (req, res) => {
  const id = soNguyen(req.body?.booking_id), pt = req.body?.phuong_thuc;
  if (!id || !['tien_mat', 'chuyen_khoan'].includes(pt)) throw loi(400, 'Dữ liệu không hợp lệ');
  const [don] = await truyVan(
    `SELECT tong_tien FROM bookings WHERE id = ? AND user_id = ? AND trang_thai <> 'da_huy'`,
    [id, req.user.id]);
  if (!don) throw loi(404, 'Không tìm thấy đơn hợp lệ');
  const kq = await truyVan('INSERT INTO payments (booking_id, so_tien, phuong_thuc) VALUES (?, ?, ?)',
    [id, don.tong_tien, pt]);
  res.status(201).json({ id: kq.insertId, so_tien: don.tong_tien, trang_thai: 'cho_thanh_toan' });
});
router.get('/payments', xacThuc, async (req, res) => {
  const admin = req.user.vai_tro === 'quan_tri' ? 1 : 0;
  res.json(await truyVan(
    `SELECT p.* FROM payments p JOIN bookings b ON p.booking_id = b.id
     WHERE ? = 1 OR b.user_id = ? ORDER BY p.id DESC`, [admin, req.user.id]));
});
// Quản trị xác nhận đã nhận tiền
router.put('/payments/:id/confirm', chiQuanTri, async (req, res) => {
  const kq = await truyVan(
    `UPDATE payments SET trang_thai = 'da_thanh_toan', ngay_thanh_toan = NOW()
     WHERE id = ? AND trang_thai = 'cho_thanh_toan'`, [req.params.id]);
  if (!kq.affectedRows) throw loi(400, 'Không thể xác nhận thanh toán này');
  res.json({ message: 'Đã xác nhận thanh toán' });
});

// ---------- 11. Thống kê doanh thu ----------
const COT_THONG_KE = `COUNT(*) AS tong_don,
  COALESCE(SUM(trang_thai = 'da_tra_phong'), 0) AS don_hoan_tat,
  COALESCE(SUM(trang_thai = 'da_huy'), 0) AS don_da_huy,
  COALESCE(SUM(CASE WHEN trang_thai = 'da_tra_phong' THEN tong_tien ELSE 0 END), 0)`;
const tyLeHuy = x => (x.tong_don ? Math.round((x.don_da_huy / x.tong_don) * 1000) / 10 : 0);

router.get('/admin/revenue', chiQuanTri, async (req, res) => {
  const year = String(req.query.year);
  if (!/^\d{4}$/.test(year)) throw loi(400, 'Năm không hợp lệ');
  const [kpi] = await truyVan(
    `SELECT ${COT_THONG_KE} AS tong_doanh_thu FROM bookings WHERE YEAR(ngay_tra_phong) = ?`, [year]);
  const thang = await truyVan(
    `SELECT MONTH(ngay_tra_phong) AS thang, ${COT_THONG_KE} AS doanh_thu FROM bookings
     WHERE YEAR(ngay_tra_phong) = ? GROUP BY MONTH(ngay_tra_phong) ORDER BY thang`, [year]);
  const revenueByRoomType = await truyVan(
    `SELECT rt.ten_loai, COALESCE(SUM(b.tong_tien), 0) AS doanh_thu FROM bookings b
     JOIN rooms r ON b.room_id = r.id JOIN room_types rt ON r.loai_phong_id = rt.id
     WHERE b.trang_thai = 'da_tra_phong' AND YEAR(b.ngay_tra_phong) = ?
     GROUP BY rt.id, rt.ten_loai`, [year]);

  const so = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v)]));
  const monthlyStats = Array.from({ length: 12 }, (_, i) => {
    const m = so(thang.find(x => x.thang === i + 1) ||
      { thang: i + 1, tong_don: 0, don_hoan_tat: 0, don_da_huy: 0, doanh_thu: 0 });
    return { ...m, ty_le_huy: tyLeHuy(m) };
  });
  const k = so(kpi);
  res.json({ kpi: { ...k, ty_le_huy: tyLeHuy(k) }, monthlyStats, revenueByRoomType });
});

module.exports = router;
