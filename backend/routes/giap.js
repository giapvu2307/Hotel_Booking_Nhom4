// Vũ Khắc Giáp: hotels, thêm phòng, amenities
const router = require('express').Router();
const db = require('../config/db');
const { loi, chuoi, soNguyen, truyVan, laNgay, homNay } = require('../config/helpers');
const { xacThuc, chiQuanTri } = require('../middlewares/auth');
const duLieuPhong = require('../config/room');

// ---------- Khách sạn và tiện nghi ----------
function crud(duong, bang, cot, batBuoc) {
  const layDuLieu = b => {
    if (batBuoc.some(c => !chuoi(b?.[c]))) throw loi(400, 'Vui lòng nhập đủ thông tin');
    return cot.map(c => chuoi(b[c]) || null);
  };
  router.get(duong, async (req, res) => res.json(await truyVan(`SELECT * FROM ${bang}`)));
  router.post(duong, chiQuanTri, async (req, res) => {
    const kq = await truyVan(
      `INSERT INTO ${bang} (${cot}) VALUES (${cot.map(() => '?')})`, layDuLieu(req.body));
    res.status(201).json({ id: kq.insertId });
  });
  router.put(`${duong}/:id`, chiQuanTri, async (req, res) => {
    const kq = await truyVan(`UPDATE ${bang} SET ${cot.map(c => `${c} = ?`)} WHERE id = ?`,
      [...layDuLieu(req.body), req.params.id]);
    if (!kq.affectedRows) throw loi(404, 'Không tìm thấy');
    res.json({ message: 'Cập nhật thành công' });
  });
  router.delete(`${duong}/:id`, chiQuanTri, async (req, res) => {
    const kq = await truyVan(`DELETE FROM ${bang} WHERE id = ?`, [req.params.id]);
    if (!kq.affectedRows) throw loi(404, 'Không tìm thấy');
    res.json({ message: 'Đã xóa' });
  });
}
crud('/hotels', 'hotels', ['ten', 'dia_chi', 'so_dien_thoai', 'mo_ta'], ['ten', 'dia_chi']);
crud('/amenities', 'amenities', ['ten'], ['ten']);

router.get('/rooms/:id/amenities', async (req, res) => {
  res.json(await truyVan(
    `SELECT a.* FROM amenities a JOIN room_amenities ra ON a.id = ra.amenity_id
     WHERE ra.room_id = ?`, [req.params.id]));
});
router.put('/rooms/:id/amenities', chiQuanTri, async (req, res) => {
  const ds = req.body?.amenity_ids;
  if (!Array.isArray(ds) || !ds.every(soNguyen)) throw loi(400, 'amenity_ids phải là mảng số');
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute('DELETE FROM room_amenities WHERE room_id = ?', [req.params.id]);
    for (const a of new Set(ds.map(Number)))
      await conn.execute('INSERT INTO room_amenities (room_id, amenity_id) VALUES (?, ?)', [req.params.id, a]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    if (e.code === 'ER_NO_REFERENCED_ROW_2') throw loi(400, 'Phòng hoặc tiện nghi không tồn tại');
    throw e;
  } finally {
    conn.release();
  }
  res.json({ message: 'Đã cập nhật tiện nghi' });
});

router.post('/rooms', chiQuanTri, async (req, res) => {
  const data = await duLieuPhong(req.body);
  const kq = await truyVan(
    `INSERT INTO rooms (so_phong, loai_phong_id, tang, trang_thai, hinh_anh, mo_ta, hotel_id)
     VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, 1))`, data);
  res.status(201).json({ id: kq.insertId, message: 'Thêm phòng thành công' });
});

module.exports = router;
