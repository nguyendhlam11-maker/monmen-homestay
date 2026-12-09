import { callBackend, json, normalizeTransaction, requiredEnv, verifyWebhook } from '../../server/api.mjs';

function authenticationFailure(code) {
    // SePay's test dialog may show only the HTTP status. Keep the reason in
    // Netlify logs without recording secrets, signatures, URLs or bank data.
    console.warn('MonMen SePay webhook: ' + code);
    return json({ success: false, code }, 401);
}

export default async function handler(request) {
    if (request.method !== 'POST') return json({ success: false, code: 'post_required' }, 405);
    try {
        const raw = await request.text();
        if (Buffer.byteLength(raw) > 64000) return json({ success: false }, 413);
        const secret = requiredEnv('SEPAY_WEBHOOK_SECRET');
        const timestamp = request.headers.get('x-sepay-timestamp');
        if (!timestamp) return authenticationFailure('missing_timestamp');
        if (!request.headers.get('x-sepay-signature')) {
            return authenticationFailure('missing_signature');
        }
        if (!/^\d{10}$/.test(timestamp)) return authenticationFailure('invalid_timestamp');
        const now = Date.now();
        if (Math.abs(now / 1000 - Number(timestamp)) > 300) {
            return authenticationFailure('timestamp_outside_window');
        }
        if (!verifyWebhook(raw, request.headers, secret, now)) {
            return authenticationFailure('signature_mismatch');
        }
        let body;
        try {
            body = JSON.parse(raw);
        } catch {
            console.warn('MonMen SePay webhook: invalid_json');
            return json({ success: false, code: 'invalid_json' }, 400);
        }
        // Dashboard Gửi thử dùng ID 0. Chỉ xác nhận kết nối sau khi chữ ký đã hợp lệ.
        if (body?.id === 0) {
            console.info('MonMen SePay webhook: test_received');
            return json({ success: true }, 200);
        }
        const transaction = normalizeTransaction(body);
        if (!transaction) {
            console.warn('MonMen SePay webhook: invalid_transaction');
            return json({ success: false, code: 'invalid_transaction' }, 400);
        }
        const result = await callBackend('payment', transaction);
        if (result.code !== 'recorded') return json({ success: false }, 503);
        return json({ success: true }, 200);
    } catch {
        return json({ success: false }, 503);
    }
}
