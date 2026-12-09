import test from 'node:test';
import assert from 'node:assert/strict';
import { digest, verifyWebhook, normalizeTransaction } from '../server/api.mjs';
import webhook from '../netlify/functions/sepay-webhook.mjs';
import booking from '../netlify/functions/monmen.mjs';

const id='MM'+'A'.repeat(20);
const payload={id:123,gateway:'MBBank',accountNumber:'123456789',content:'Chuyen tien '+id,transferType:'in',transferAmount:100000,transactionDate:'2030-01-01 08:00:00'};
process.env.MONMEN_BACKEND_SECRET='unit-test-only-backend-key';
process.env.SEPAY_WEBHOOK_SECRET='unit-test-only-webhook-key';
process.env.MONMEN_APPS_SCRIPT_URL='https://script.google.com/macros/s/TEST_ONLY/exec';
function signed(raw, age=0){const timestamp=String(Math.floor(Date.now()/1000)+age);return {'x-sepay-timestamp':timestamp,'x-sepay-signature':'sha256='+digest(process.env.SEPAY_WEBHOOK_SECRET,timestamp+'.'+raw)};}
function request(action,data,origin='https://example.test'){return new Request('https://example.test/.netlify/functions/monmen',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({action,data})});}

test('HMAC verifies raw bytes, rejects altered payload, stale and forged signatures',()=>{const raw=JSON.stringify(payload);const headers=new Headers(signed(raw));assert.equal(verifyWebhook(raw,headers,process.env.SEPAY_WEBHOOK_SECRET),true);assert.equal(verifyWebhook(raw+' ',headers,process.env.SEPAY_WEBHOOK_SECRET),false);assert.equal(verifyWebhook(raw,new Headers(signed(raw,-301)),process.env.SEPAY_WEBHOOK_SECRET),false);headers.set('x-sepay-signature','sha256='+'0'.repeat(64));assert.equal(verifyWebhook(raw,headers,process.env.SEPAY_WEBHOOK_SECRET),false);});
test('transaction parser requires exact unique reference, integer amount and real date',()=>{assert.equal(normalizeTransaction(payload).orderId,id);assert.equal(normalizeTransaction({...payload,content:'two '+id+' MM'+'B'.repeat(20)}).orderId,'');assert.equal(normalizeTransaction({...payload,content:'fake X'+id}).orderId,'');assert.equal(normalizeTransaction({...payload,content:'no reference'}).orderId,'');assert.equal(normalizeTransaction({...payload,transferAmount:-100000}),null);assert.equal(normalizeTransaction({...payload,transactionDate:'2030-02-30 08:00:00'}),null);assert.equal(normalizeTransaction(null),null);});
test('BIDV virtual account survives normalization for server-side recipient verification',()=>{
    const tx=normalizeTransaction({...payload,gateway:'BIDV',accountNumber:'123456789',subAccount:'962470000000001'});
    assert.equal(tx.account,'123456789');
    assert.equal(tx.subAccount,'962470000000001');
    assert.equal(tx.gateway,'BIDV');
    assert.equal(normalizeTransaction({...payload,subAccount:null}).subAccount,'');
});
test('signed SePay dashboard test succeeds without calling payment or creating bank records',async t=>{
    const backend=t.mock.method(globalThis,'fetch',async()=>{throw new Error('Test must not call payment');});
    const log=t.mock.method(console,'info',()=>{});
    const raw=JSON.stringify({...payload,id:0});
    const response=await webhook(new Request('https://example.test/hook',{method:'POST',body:raw,headers:signed(raw)}));
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),{success:true});
    assert.equal(backend.mock.callCount(),0);
    assert.equal(log.mock.calls[0].arguments[0],'MonMen SePay webhook: test_received');
});
test('dashboard test still requires a current valid signature',async t=>{
    const backend=t.mock.method(globalThis,'fetch',async()=>{throw new Error('must not call payment');});
    const log=t.mock.method(console,'info',()=>{});
    const raw=JSON.stringify({...payload,id:0});
    for(const headers of [{},signed(raw,-301),signed(raw+'changed')]) {
        const response=await webhook(new Request('https://example.test/hook',{method:'POST',body:raw,headers}));
        assert.equal(response.status,401);
    }
    assert.equal(backend.mock.callCount(),0);
    assert.equal(log.mock.callCount(),0);
});
test('forged webhook never reaches backend',async t=>{let calls=0;t.mock.method(globalThis,'fetch',async()=>{calls++;throw new Error('must not call');});const res=await webhook(new Request('https://example.test/hook',{method:'POST',body:JSON.stringify(payload)}));assert.equal(res.status,401);assert.equal(calls,0);});
test('webhook diagnostics distinguish authentication and payload failures without calling Apps Script', async t => {
    const backend = t.mock.method(globalThis, 'fetch', async () => { throw new Error('must not call'); });
    const raw = '{}';
    const valid = signed(raw);
    const cases = [
        [{ 'X-SePay-Signature': valid['x-sepay-signature'] }, 401, 'missing_timestamp'],
        [{ 'X-SePay-Timestamp': valid['x-sepay-timestamp'] }, 401, 'missing_signature'],
        [{ ...valid, 'x-sepay-timestamp': '123' }, 401, 'invalid_timestamp'],
        [signed(raw, -301), 401, 'timestamp_outside_window'],
        [signed('other body'), 401, 'signature_mismatch'],
        [valid, 400, 'invalid_transaction']
    ];
    for (const [headers, status, code] of cases) {
        const response = await webhook(new Request('https://example.test/hook', { method: 'POST', body: raw, headers }));
        assert.equal(response.status, status);
        assert.deepEqual(await response.json(), { success: false, code });
    }
    assert.equal(backend.mock.callCount(), 0);
});
test('valid webhook acknowledges only after backend records; backend outage asks retry',async t=>{let received;t.mock.method(globalThis,'fetch',async(url,opts)=>{received=JSON.parse(opts.body);return new Response(JSON.stringify({code:'recorded'}));});const raw=JSON.stringify(payload);let res=await webhook(new Request('https://example.test/hook',{method:'POST',body:raw,headers:signed(raw)}));assert.equal(res.status,200);assert.deepEqual(await res.json(),{success:true});assert.equal(received.action,'payment');assert.equal(received.data.orderId,id);assert.equal(received.secret,process.env.MONMEN_BACKEND_SECRET);globalThis.fetch.mock.mockImplementation(async()=>new Response(JSON.stringify({code:'server_error'})));res=await webhook(new Request('https://example.test/hook',{method:'POST',body:raw,headers:signed(raw)}));assert.equal(res.status,503);});
test('client cannot invoke payment action, forge status token or cross-origin create',async t=>{let calls=0;t.mock.method(globalThis,'fetch',async()=>{calls++;throw Error('must not call');});assert.equal((await booking(request('payment',payload),{})).status,400);assert.equal((await booking(request('status',{orderId:id,token:'fake'}),{})).status,404);assert.equal((await booking(request('cancel',{orderId:id,token:'fake'}),{})).status,404);assert.equal((await booking(request('create',{},'https://evil.test'),{})).status,403);assert.equal(calls,0);});
test('server supplies stable order id, trusted IP hash and private status token',async t=>{let envelope;t.mock.method(globalThis,'fetch',async(url,opts)=>{envelope=JSON.parse(opts.body);return new Response(JSON.stringify({code:'order',orderId:envelope.data.orderId}));});const data={requestId:'a'.repeat(32),orderId:'forged',clientKey:'forged'};const one=await (await booking(request('create',data),{ip:'192.0.2.2'})).json();const two=await (await booking(request('create',data),{ip:'192.0.2.2'})).json();assert.equal(one.orderId,two.orderId);assert.match(one.orderId,/^MM[A-F0-9]{20}$/);assert.equal(one.token,digest(process.env.MONMEN_BACKEND_SECRET,'status:'+one.orderId));assert.equal(envelope.data.clientKey,digest(process.env.MONMEN_BACKEND_SECRET,'ip:192.0.2.2'));assert.equal((await booking(request('status',{orderId:one.orderId,token:one.token}),{})).status,200);assert.equal(envelope.action,'status');assert.equal(envelope.data.token,undefined);});
test('honeypot and overlarge request rejected before backend',async()=>{assert.equal((await booking(request('create',{requestId:'a'.repeat(32),website:'spam'}),{})).status,400);assert.equal((await booking(request('create',{image:'a'.repeat(4000001)}),{})).status,413);});
