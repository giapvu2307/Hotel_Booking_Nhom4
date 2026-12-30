-- =====================================================================
-- Website đặt phòng khách sạn - Nhóm 4
-- Import bằng phpMyAdmin (XAMPP) hoặc: mysql -u root -p < database.sql
-- LƯU Ý: chạy lại file này sẽ XÓA toàn bộ dữ liệu trong 5 bảng bên dưới.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS dat_phong_khach_san
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dat_phong_khach_san;
SET NAMES utf8mb4;

DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS wishlists;
DROP TABLE IF EXISTS room_amenities;
DROP TABLE IF EXISTS amenities;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS rooms;
DROP TABLE IF EXISTS room_types;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS vouchers;
DROP TABLE IF EXISTS hotels;

-- ---------- CẤU TRÚC BẢNG ----------

CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  ho_ten        VARCHAR(100) NOT NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  so_dien_thoai VARCHAR(15)  NOT NULL,
  mat_khau      VARCHAR(255) NOT NULL,
  vai_tro       VARCHAR(20)  NOT NULL DEFAULT 'khach_hang',
  ngay_tao      DATETIME     DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_users_vai_tro CHECK (vai_tro IN ('khach_hang','quan_tri'))
) ENGINE=InnoDB;

CREATE TABLE room_types (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  ten_loai    VARCHAR(100)  NOT NULL UNIQUE,
  mo_ta       TEXT,
  gia_moi_dem DECIMAL(12,0) NOT NULL,
  suc_chua    INT           NOT NULL,
  CONSTRAINT chk_rt_gia      CHECK (gia_moi_dem >= 0),
  CONSTRAINT chk_rt_suc_chua CHECK (suc_chua > 0)
) ENGINE=InnoDB;

CREATE TABLE rooms (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  so_phong      VARCHAR(20) NOT NULL UNIQUE,
  loai_phong_id INT         NOT NULL,
  tang          INT         NOT NULL,
  trang_thai    VARCHAR(20) NOT NULL DEFAULT 'san_sang',
  hinh_anh      VARCHAR(255),
  mo_ta         TEXT,
  CONSTRAINT fk_rooms_type        FOREIGN KEY (loai_phong_id) REFERENCES room_types(id),
  CONSTRAINT chk_rooms_tang       CHECK (tang > 0),
  CONSTRAINT chk_rooms_trang_thai CHECK (trang_thai IN ('san_sang','bao_tri'))
) ENGINE=InnoDB;

CREATE TABLE bookings (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT           NOT NULL,
  room_id         INT           NOT NULL,
  ngay_nhan_phong DATE          NOT NULL,
  ngay_tra_phong  DATE          NOT NULL,
  so_khach        INT           NOT NULL,
  tong_tien       DECIMAL(12,0) NOT NULL,
  trang_thai      VARCHAR(30)   NOT NULL DEFAULT 'cho_xac_nhan',
  ghi_chu         TEXT,
  ngay_tao        DATETIME      DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_bookings_room FOREIGN KEY (room_id) REFERENCES rooms(id),
  CONSTRAINT chk_bk_ngay      CHECK (ngay_tra_phong > ngay_nhan_phong),
  CONSTRAINT chk_bk_so_khach  CHECK (so_khach > 0),
  CONSTRAINT chk_bk_tong_tien CHECK (tong_tien >= 0),
  CONSTRAINT chk_bk_trang_thai CHECK (trang_thai IN
    ('cho_xac_nhan','da_xac_nhan','da_nhan_phong','da_tra_phong','da_huy')),
  INDEX idx_bk_lich (room_id, ngay_nhan_phong, ngay_tra_phong)
) ENGINE=InnoDB;

CREATE TABLE reviews (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT     NOT NULL,
  room_id    INT     NOT NULL,
  booking_id INT     NOT NULL UNIQUE,
  so_sao     TINYINT NOT NULL,
  binh_luan  TEXT,
  ngay_tao   DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rv_user    FOREIGN KEY (user_id)    REFERENCES users(id),
  CONSTRAINT fk_rv_room    FOREIGN KEY (room_id)    REFERENCES rooms(id),
  CONSTRAINT fk_rv_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT chk_rv_so_sao CHECK (so_sao BETWEEN 1 AND 5)
) ENGINE=InnoDB;

-- ---------- DỮ LIỆU MẪU ----------
-- Mật khẩu của mọi tài khoản mẫu: 123456 (đã mã hóa bcrypt)

INSERT INTO users (id, ho_ten, email, so_dien_thoai, mat_khau, vai_tro) VALUES
(1, 'Quản trị viên', 'admin@hotel.com',  '0900000001', '$2b$10$DNy34OK6XwH5Pl22uD39/OnUXr5TOgRkSntzYagL30BUTD8Xih1pm', 'quan_tri'),
(2, 'Trần Thị Lan',  'lan@example.com',  '0900000002', '$2b$10$DNy34OK6XwH5Pl22uD39/OnUXr5TOgRkSntzYagL30BUTD8Xih1pm', 'khach_hang'),
(3, 'Lê Văn Nam',    'nam@example.com',  '0900000003', '$2b$10$DNy34OK6XwH5Pl22uD39/OnUXr5TOgRkSntzYagL30BUTD8Xih1pm', 'khach_hang'),
(4, 'Phạm Minh Hà',  'ha@example.com',   '0900000004', '$2b$10$DNy34OK6XwH5Pl22uD39/OnUXr5TOgRkSntzYagL30BUTD8Xih1pm', 'khach_hang');

INSERT INTO room_types (id, ten_loai, mo_ta, gia_moi_dem, suc_chua) VALUES
(1, 'Phòng Tiêu chuẩn', 'Giường đôi, Wi-Fi, điều hòa, TV',          500000, 2),
(2, 'Phòng Cao cấp',    'Giường lớn, ban công, minibar',            800000, 2),
(3, 'Phòng Thượng hạng','Phòng khách riêng, bồn tắm, view thành phố', 1500000, 3),
(4, 'Phòng Gia đình',   'Hai giường đôi, không gian rộng',         1200000, 4);

INSERT INTO rooms (id, so_phong, loai_phong_id, tang, trang_thai, mo_ta) VALUES
(1, 'P101', 1, 1, 'san_sang', 'Phòng tiêu chuẩn yên tĩnh'),
(2, 'P102', 1, 1, 'san_sang', 'Phòng tiêu chuẩn gần sảnh'),
(3, 'P201', 2, 2, 'san_sang', 'Phòng cao cấp có ban công'),
(4, 'P202', 2, 2, 'bao_tri',  'Đang bảo trì điều hòa'),
(5, 'P301', 3, 3, 'san_sang', 'Phòng thượng hạng nhìn ra phố'),
(6, 'P302', 4, 3, 'san_sang', 'Phòng gia đình rộng rãi');

-- tong_tien được tính tự động ở lệnh UPDATE phía dưới
INSERT INTO bookings (id, user_id, room_id, ngay_nhan_phong, ngay_tra_phong, so_khach, tong_tien, trang_thai, ghi_chu, ngay_tao) VALUES
(1, 2, 1, '2026-03-05', '2026-03-07', 2, 0, 'da_tra_phong',  NULL,               '2026-02-20 09:00:00'),
(2, 3, 3, '2026-06-10', '2026-06-13', 2, 0, 'da_tra_phong',  'Nhận phòng sớm',   '2026-05-28 14:30:00'),
(3, 4, 6, '2026-08-15', '2026-08-18', 4, 0, 'da_tra_phong',  'Thêm gối',         '2026-08-01 10:15:00'),
(4, 2, 5, '2026-11-20', '2026-11-22', 2, 0, 'da_tra_phong',  NULL,               '2026-11-05 20:00:00'),
(5, 3, 2, '2026-12-01', '2026-12-03', 1, 0, 'da_huy',        NULL,               '2026-11-18 08:45:00'),
(6, 4, 1, '2026-12-29', '2027-01-02', 2, 0, 'da_nhan_phong', NULL,               '2026-12-15 11:00:00'),
(7, 2, 3, '2027-01-10', '2027-01-12', 2, 0, 'da_xac_nhan',   'Phòng tầng cao',   '2026-12-26 16:20:00'),
(8, 3, 5, '2027-01-20', '2027-01-23', 3, 0, 'cho_xac_nhan',  NULL,               '2026-12-29 21:10:00');

UPDATE bookings b
JOIN rooms r       ON b.room_id = r.id
JOIN room_types rt ON r.loai_phong_id = rt.id
SET b.tong_tien = DATEDIFF(b.ngay_tra_phong, b.ngay_nhan_phong) * rt.gia_moi_dem;

INSERT INTO reviews (user_id, room_id, booking_id, so_sao, binh_luan, ngay_tao) VALUES
(2, 1, 1, 4, 'Phòng sạch sẽ, nhân viên nhiệt tình.', '2026-03-08 09:00:00'),
(3, 3, 2, 5, 'Ban công đẹp, rất hài lòng.',          '2026-06-14 18:00:00'),
(4, 6, 3, 4, 'Phòng rộng, phù hợp cho gia đình.',    '2026-08-19 12:00:00');

-- ---------- PHẦN BỔ SUNG: hotels, amenities, wishlists, vouchers, payments ----------
CREATE TABLE hotels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ten VARCHAR(100) NOT NULL UNIQUE,
  dia_chi VARCHAR(255) NOT NULL,
  so_dien_thoai VARCHAR(15),
  mo_ta TEXT
) ENGINE=InnoDB;
INSERT INTO hotels (id, ten, dia_chi) VALUES (1, 'Khách sạn Nhóm 4', 'Hà Nội');

ALTER TABLE rooms ADD COLUMN hotel_id INT NOT NULL DEFAULT 1,
  ADD CONSTRAINT fk_rooms_hotel FOREIGN KEY (hotel_id) REFERENCES hotels(id);

CREATE TABLE amenities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ten VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;
CREATE TABLE room_amenities (
  room_id INT NOT NULL,
  amenity_id INT NOT NULL,
  PRIMARY KEY (room_id, amenity_id),
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (amenity_id) REFERENCES amenities(id) ON DELETE CASCADE
) ENGINE=InnoDB;
INSERT INTO amenities (id, ten) VALUES (1, 'Wi-Fi'), (2, 'Điều hòa'), (3, 'TV'), (4, 'Bồn tắm');
INSERT INTO room_amenities VALUES (1,1), (1,2), (3,1), (3,2), (5,1), (5,4);

CREATE TABLE wishlists (
  user_id INT NOT NULL,
  room_id INT NOT NULL,
  ngay_tao DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, room_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE vouchers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ma VARCHAR(30) NOT NULL UNIQUE,
  phan_tram INT NOT NULL CHECK (phan_tram BETWEEN 1 AND 100),
  so_luot INT NOT NULL CHECK (so_luot > 0),
  ngay_het_han DATE NOT NULL
) ENGINE=InnoDB;
INSERT INTO vouchers (ma, phan_tram, so_luot, ngay_het_han) VALUES ('CHAO2027', 10, 100, '2027-12-31');

ALTER TABLE bookings ADD COLUMN voucher_id INT NULL,
  ADD CONSTRAINT fk_bk_voucher FOREIGN KEY (voucher_id) REFERENCES vouchers(id);

CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  so_tien DECIMAL(12,0) NOT NULL,
  phuong_thuc VARCHAR(20) NOT NULL CHECK (phuong_thuc IN ('tien_mat','chuyen_khoan')),
  trang_thai VARCHAR(20) NOT NULL DEFAULT 'cho_thanh_toan'
    CHECK (trang_thai IN ('cho_thanh_toan','da_thanh_toan')),
  ngay_thanh_toan DATETIME,
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
) ENGINE=InnoDB;
