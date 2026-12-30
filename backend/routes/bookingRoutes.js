
const express = require('express');
const router = express.Router();

const db = require('../config/db');

// API GET /bookings
router.get('/', (req, res) => {
    const sql = `
        SELECT
            b.booking_id,
            b.user_id,
            u.full_name,
            u.email,
            b.room_id,
            r.room_name,
            h.hotel_name,
            b.check_in,
            b.check_out,
            b.total_price,
            b.status,
            b.created_at
        FROM bookings b
        JOIN users u ON b.user_id = u.user_id
        JOIN rooms r ON b.room_id = r.room_id
        JOIN hotels h ON r.hotel_id = h.hotel_id
        ORDER BY b.created_at DESC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Lỗi lấy danh sách booking:', err);

            return res.status(500).json({
                success: false,
                message: 'Không thể lấy danh sách đặt phòng'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Lấy danh sách đặt phòng thành công',
            data: results
        });
    });
});

module.exports = router;
