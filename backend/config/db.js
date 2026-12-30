const mysql = require('mysql2/promise');

const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'dat_phong_khach_san',
  dateStrings: true,     // giữ ngày dạng YYYY-MM-DD, tránh lệch múi giờ
  decimalNumbers: true,
});

module.exports = db;
