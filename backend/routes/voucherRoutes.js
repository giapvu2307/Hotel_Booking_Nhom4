
const express = require('express');
const router = express.Router();

const db = require('../config/db');

router.get('/', (req, res) => {
    const sql = `
        SELECT
            voucher_id,
            code,
            discount,
            description,
            expiry_date,
            status
        FROM vouchers
        ORDER BY voucher_id DESC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Lỗi lấy danh sách voucher:', err);

            return res.status(500).json({
                success: false,
                message: 'Không thể lấy danh sách voucher'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Lấy danh sách voucher thành công',
            data: results
        });
    });
});

module.exports = router;
