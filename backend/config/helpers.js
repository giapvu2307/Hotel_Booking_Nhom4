const db = require('./db');

const loi = (status, message) => Object.assign(new Error(message), { status });
const chuoi = v => (typeof v === 'string' ? v.trim() : '');
const soNguyen = v => (/^[1-9]\d*$/.test(String(v)) ? Number(v) : null);
const truyVan = async (sql, params = []) => (await db.execute(sql, params))[0];
const laNgay = s => /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const homNay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

module.exports = { loi, chuoi, soNguyen, truyVan, laNgay, homNay };
