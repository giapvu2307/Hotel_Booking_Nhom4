# Nhóm 4 - Website đặt phòng khách sạn (CSDL và backend)

## Cách chạy
1. Cài Node.js và XAMPP, bật Apache và MySQL.
2. Vào localhost/phpmyadmin, chọn Import, chọn `database.sql` (import lại sẽ xóa dữ liệu cũ).
3. Trong thư mục `backend`: đổi tên `env.example` thành `.env`, thay `JWT_SECRET`.
4. Chạy `npm install`, rồi `npm start`. Server: http://localhost:3000

## Tài khoản mẫu (mật khẩu 123456)
- Quản trị: admin@hotel.com
- Khách hàng: lan@example.com

## Phân công (thư mục backend/routes)
- quang.js: đăng ký, đăng nhập, users
- dung.js: xem/sửa/xóa phòng, wishlists
- duy.js: đặt phòng, payments, doanh thu
- quan.js: xem/hủy/duyệt đơn, reviews, vouchers
- giap.js: hotels, thêm phòng, amenities
