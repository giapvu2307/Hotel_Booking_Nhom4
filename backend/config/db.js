const mysql = require('mysql2');

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,

    // Cho phép lấy khóa RSA khi kết nối MySQL local
    allowPublicKeyRetrieval: true
});

db.getConnection((err, connection) => {
    if (err) {
        console.log('Lỗi kết nối MySQL:', err.message);
    } else {
        console.log('Kết nối MySQL thành công!');
        connection.release();
    }
});

module.exports = db;