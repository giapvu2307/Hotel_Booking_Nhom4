
const express = require('express');
const router = express.Router();

const db = require('../config/db');

router.get('/', (req, res) => {
    const sql = `
        SELECT
            rv.review_id,
            rv.user_id,
            u.full_name,
            rv.hotel_id,
            h.hotel_name,
            rv.rating,
            rv.comment,
            rv.created_at
        FROM reviews rv
        JOIN users u ON rv.user_id = u.user_id
        JOIN hotels h ON rv.hotel_id = h.hotel_id
        ORDER BY rv.created_at DESC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Lỗi lấy danh sách đánh giá:', err);

            return res.status(500).json({
                success: false,
                message: 'Không thể lấy danh sách đánh giá'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Lấy danh sách đánh giá thành công',
            data: results
        });
    });
});

module.exports = router;
