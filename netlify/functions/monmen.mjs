import { callBackend, digest, equalSecret, json, requiredEnv } from '../../server/api.mjs';

export default async function handler(request, context) {
    if (request.method !== 'POST') return json({ code: 'method_not_allowed' }, 405);
    try {
        const origin = request.headers.get('origin');
        if (origin && origin !== new URL(request.url).origin) return json({ code: 'forbidden' }, 403);
        const raw = await request.text();
        if (Buffer.byteLength(raw) > 4000000) return json({ code: 'images_too_large' }, 413);
        let body;
        try { body = JSON.parse(raw); } catch { return json({ code: 'invalid_request' }, 400); }
        const secret = requiredEnv('MONMEN_BACKEND_SECRET');
        const action = body?.action;
        const data = body?.data || {};
        const clientKey = digest(secret, 'ip:' + (context?.ip || 'unknown'));
        if (action === 'create') {
            if (!/^[a-f0-9]{32}$/.test(data.requestId || '') || data.website) {
                return json({ code: 'invalid_request' }, 400);
            }
            const orderId = 'MM' + digest(secret, 'order:' + data.requestId).slice(0, 20).toUpperCase();
            const result = await callBackend('create', { ...data, orderId, clientKey });
            if (result.orderId) result.token = digest(secret, 'status:' + orderId);
            return json(result);
        }
        if (action === 'status' || action === 'cancel') {
            if (!/^MM[A-F0-9]{20}$/.test(data.orderId || '') ||
                !equalSecret(data.token, digest(secret, 'status:' + data.orderId))) {
                return json({ code: 'not_found' }, 404);
            }
            return json(await callBackend(action, { orderId: data.orderId, clientKey }));
        }
        if (['availability','schedule','search'].includes(action)) {
            return json(await callBackend(action, { ...data, clientKey }));
        }
        return json({ code: 'invalid_request' }, 400);
    } catch (error) {
        console.error('[MonMen API ERROR]', error);

        return json({
            code: 'service_unavailable',
            debug: String(error?.message || error)
        }, 503);
    }
}
