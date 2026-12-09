import { randomBytes } from 'node:crypto';
console.log('MONMEN_BACKEND_SECRET=' + randomBytes(32).toString('hex'));
console.log('SEPAY_WEBHOOK_SECRET=' + randomBytes(32).toString('hex'));
console.log('\nLưu riêng hai giá trị này trong cấu hình máy chủ, không dán vào booking.js hay gửi qua chat.');
