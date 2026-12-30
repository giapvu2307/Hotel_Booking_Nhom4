// Vũ Mạnh Dũng: xem/sửa/xóa phòng, wishlists
const router = require('express').Router();
const db = require('../config/db');
const { loi, chuoi, soNguyen, truyVan, laNgay, homNay } = require('../config/helpers');
const { xacThuc, chiQuanTri } = require('../middlewares/auth');
const duLieuPhong = require('../config/room');

// ---------- 3. Xem, tìm phòng ----------
router.get('/room-types', async (req, res) => {
  res.json(await truyVan('SELECT * FROM room_types ORDER BY gia_moi_dem ASC'));
});

router.get('/rooms', async (req, res) => {
  const { checkIn, checkOut, typeId, guests } = req.query;
  let sql = `SELECT r.*, rt.ten_loai, rt.gia_moi_dem, rt.suc_chua,
      COALESCE(ROUND(AVG(rv.so_sao), 1), 0) AS diem_trung_binh, COUNT(rv.id) AS tong_danh_gia
    FROM rooms r JOIN room_types rt ON r.loai_phong_id = rt.id
    LEFT JOIN reviews rv ON r.id = rv.room_id
    WHERE r.trang_thai = 'san_sang'`;
  const p = [];
  if (typeId) {
    if (!soNguyen(typeId)) throw loi(400, 'Loại phòng không hợp lệ');
    sql += ' AND r.loai_phong_id = ?'; p.push(soNguyen(typeId));
  }
  if (guests) {
    if (!soNguyen(guests)) throw loi(400, 'Số khách phải là số nguyên dương');
    sql += ' AND rt.suc_chua >= ?'; p.push(soNguyen(guests));
  }
  if (checkIn || checkOut) {
    if (!laNgay(checkIn) || !laNgay(checkOut) || checkOut <= checkIn)
      throw loi(400, 'Ngày nhận/trả phòng không hợp lệ');
    sql += ` AND r.id NOT IN (SELECT room_id FROM bookings WHERE trang_thai <> 'da_huy'
             AND ngay_nhan_phong < ? AND ngay_tra_phong > ?)`;
    p.push(checkOut, checkIn);
  }
  res.json(await truyVan(sql + ' GROUP BY r.id, rt.id', p));
});

router.get('/rooms/:id', async (req, res) => {
  const [room] = await truyVan(
    `SELECT r.*, rt.ten_loai, rt.mo_ta AS mo_ta_loai, rt.gia_moi_dem, rt.suc_chua
     FROM rooms r JOIN room_types rt ON r.loai_phong_id = rt.id WHERE r.id = ?`, [req.params.id]);
  if (!room) throw loi(404, 'Không tìm thấy phòng');
  res.json(room);
});

// ---------- 6, 7, 8. Quản lý phòng ----------
router.get('/admin/rooms', chiQuanTri, async (req, res) => {
  const k = chuoi(req.query.keyword) || null;
  const t = soNguyen(req.query.typeId);
  const s = chuoi(req.query.status) || null;
  res.json(await truyVan(
    `SELECT r.*, rt.ten_loai, rt.gia_moi_dem, rt.suc_chua
     FROM rooms r JOIN room_types rt ON r.loai_phong_id = rt.id
     WHERE (? IS NULL OR r.so_phong LIKE CONCAT('%', ?, '%'))
       AND (? IS NULL OR r.loai_phong_id = ?) AND (? IS NULL OR r.trang_thai = ?)
     ORDER BY r.so_phong`, [k, k, t, t, s, s]));
});

async function timPhong(id) {
  if (!(await truyVan('SELECT id FROM rooms WHERE id = ?', [id])).length)
    throw loi(404, 'Không tìm thấy phòng');
}

router.put('/rooms/:id', chiQuanTri, async (req, res) => {
  await timPhong(req.params.id);
  const data = await duLieuPhong(req.body, req.params.id);
  await truyVan(
    `UPDATE rooms SET so_phong = ?, loai_phong_id = ?, tang = ?, trang_thai = ?,
     hinh_anh = ?, mo_ta = ?,
     hotel_id = COALESCE(?, hotel_id) WHERE id = ?`, [...data, req.params.id]);
  res.json({ message: 'Cập nhật thành công' });
});

router.delete('/rooms/:id', chiQuanTri, async (req, res) => {
  const id = req.params.id;
  await timPhong(id);
  const [don] = await truyVan('SELECT COUNT(*) AS total FROM bookings WHERE room_id = ?', [id]);
  const [dg] = await truyVan('SELECT COUNT(*) AS total FROM reviews WHERE room_id = ?', [id]);
  if (don.total || dg.total)
    throw loi(409, 'Phòng đã có lịch sử, hãy chuyển sang trạng thái bảo trì');
  await truyVan('DELETE FROM rooms WHERE id = ?', [id]);
  res.json({ message: 'Xóa phòng thành công' });
});

// ---------- Phòng yêu thích ----------
router.get('/wishlists', xacThuc, async (req, res) => {
  res.json(await truyVan(
    `SELECT r.*, rt.ten_loai, rt.gia_moi_dem FROM wishlists w
     JOIN rooms r ON w.room_id = r.id JOIN room_types rt ON r.loai_phong_id = rt.id
     WHERE w.user_id = ? ORDER BY w.ngay_tao DESC`, [req.user.id]));
});
router.post('/wishlists', xacThuc, async (req, res) => {
  const id = soNguyen(req.body?.room_id);
  if (!id || !(await truyVan('SELECT id FROM rooms WHERE id = ?', [id])).length)
    throw loi(404, 'Không tìm thấy phòng');
  await truyVan('INSERT INTO wishlists (user_id, room_id) VALUES (?, ?)', [req.user.id, id]);
  res.status(201).json({ message: 'Đã thêm vào yêu thích' });
});
router.delete('/wishlists/:roomId', xacThuc, async (req, res) => {
  const kq = await truyVan('DELETE FROM wishlists WHERE user_id = ? AND room_id = ?',
    [req.user.id, req.params.roomId]);
  if (!kq.affectedRows) throw loi(404, 'Phòng không có trong danh sách');
  res.json({ message: 'Đã bỏ yêu thích' });
});

module.exports = router;
