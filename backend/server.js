const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./config/db');
const bookingRoutes = require('./routes/bookingRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const voucherRoutes = require('./routes/voucherRoutes');
const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Hotel Booking Backend is running!'
    });
});
app.use('/bookings', bookingRoutes);
app.use('/reviews', reviewRoutes);
app.use('/vouchers', voucherRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});