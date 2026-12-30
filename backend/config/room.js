const { loi, chuoi, soNguyen, truyVan } = require('./helpers');
const TRANG_THAI_PHONG = ['san_sang', 'bao_tri'];

// Kiểm tra dữ liệu phòng, dùng cho cả thêm và sửa
async function duLieuPhong(body = {}, id = 0) {
  const so_phong = chuoi(body.so_phong);
  const loai = soNguyen(body.loai_phong_id), tang = soNguyen(body.tang);
  const trang_thai = body.trang_thai || 'san_sang';
  if (!so_phong || !loai || !tang || !TRANG_THAI_PHONG.includes(trang_thai))
    throw loi(400, 'Dữ liệu phòng không hợp lệ');
  if (!(await truyVan('SELECT id FROM room_types WHERE id = ?', [loai])).length)
    throw loi(400, 'Loại phòng không tồn tại');
  if ((await truyVan('SELECT id FROM rooms WHERE so_phong = ? AND id <> ?', [so_phong, id])).length)
    throw loi(409, 'Số phòng đã tồn tại');
  const hotel = soNguyen(body.hotel_id);
  if (body.hotel_id && !(await truyVan('SELECT id FROM hotels WHERE id = ?', [hotel])).length)
    throw loi(400, 'Khách sạn không tồn tại');
  return [so_phong, loai, tang, trang_thai, chuoi(body.hinh_anh) || null, chuoi(body.mo_ta) || null, hotel];
}
module.exports = duLieuPhong;
