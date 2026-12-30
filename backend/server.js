// Backend website đặt phòng khách sạn - Nhóm 4
require('dotenv').config();
if (!process.env.JWT_SECRET) throw new Error('Thiếu JWT_SECRET trong file .env');
const express = require('express');
const cors = require('cors');
const { PORT = 3000 } = process.env;

const app = express();
app.use(cors());
app.use(express.json());

for (const ten of ['quang', 'dung', 'duy', 'quan', 'giap'])
  app.use('/api', require(`./routes/${ten}`));

// ---------- Xử lý lỗi ----------
app.use((req, res) => res.status(404).json({ message: 'Không tìm thấy API' }));
app.use((err, req, res, next) => {
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Dữ liệu đã tồn tại' });
  if (err.code === 'ER_ROW_IS_REFERENCED_2')
    return res.status(409).json({ message: 'Dữ liệu đang được sử dụng' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Lỗi máy chủ' : err.message });
});

app.listen(PORT, () => console.log(`Server chạy tại http://localhost:${PORT}`));
