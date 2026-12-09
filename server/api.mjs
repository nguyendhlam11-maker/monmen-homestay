import { createHmac, timingSafeEqual } from 'node:crypto';

export function equalSecret(a, b) {
    const first = Buffer.from(String(a || ''));
    const second = Buffer.from(String(b || ''));
    return first.length === second.length && first.length > 0 && timingSafeEqual(first, second);
}
export function digest(secret, text) {
    return createHmac('sha256', secret).update(text).digest('hex');
}
export function requiredEnv(name) {
    const value = process.env[name]?.trim();
    if (!value) throw new Error('Missing configuration');
    return value;
}
export function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
}
export async function callBackend(action, data) {
    const endpoint = requiredEnv('MONMEN_APPS_SCRIPT_URL');
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
        throw new Error('Invalid backend configuration');
    }
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ secret: requiredEnv('MONMEN_BACKEND_SECRET'), action, data }),
        signal: AbortSignal.timeout(24000),
        redirect: 'follow'
    });
    const result = await response.json();
    if (!response.ok || result.code === 'server_error' || result.code === 'unauthorized') {
        throw new Error('Backend unavailable');
    }
    return result;
}
export function verifyWebhook(raw, headers, secret, now = Date.now()) {
    const timestamp = headers.get('x-sepay-timestamp') || '';
    if (!/^\d{10}$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
    return equalSecret(headers.get('x-sepay-signature'), 'sha256=' + digest(secret, timestamp + '.' + raw));
}
export function normalizeTransaction(body) {
    if (!body || typeof body !== 'object' || !Number.isSafeInteger(body.id) || body.id <= 0 ||
        !Number.isSafeInteger(body.transferAmount) || body.transferAmount <= 0 ||
        typeof body.accountNumber !== 'string' || typeof body.content !== 'string' ||
        !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(body.transactionDate || '')) return null;
    const codes = [...new Set((body.content.toUpperCase().match(/\bMM[A-F0-9]{20}\b/g) || []))];
    const time = Date.parse(body.transactionDate.replace(' ', 'T') + '+07:00');
    if (!Number.isFinite(time) || new Date(time + 7 * 3600000).toISOString().slice(0, 19).replace('T', ' ') !== body.transactionDate) return null;
    return {
        id: String(body.id), orderId: codes.length === 1 ? codes[0] : '',
        amount: body.transferAmount, account: body.accountNumber,
        subAccount: typeof body.subAccount === 'string' ? body.subAccount.trim() : '',
        gateway: String(body.gateway || ''), direction: body.transferType, time,
        reference: String(body.referenceCode || '').slice(0, 200),
        content: body.content.slice(0, 2000)
    };
}
