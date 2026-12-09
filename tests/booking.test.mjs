import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSystem } from './gas-harness.mjs';

test('pending order has QR for 249k but leaves calendar and availability free',()=>{const s=makeSystem();const o=s.create();assert.equal(o.status,'waiting');assert.match(o.qrUrl,/amount=249000/);assert.equal(s.events.size,0);assert.equal(s.post('availability',s.slot).code,'available');});
test('minimum two hours, 5 minute steps and hidden branch are server-enforced',()=>{const s=makeSystem();assert.equal(s.create(1,{checkOutTime:'09:55'}).code,'minimum_stay');assert.equal(s.create(2,{checkOutTime:'10:01'}).code,'invalid_time_step');assert.equal(s.create(3,{branchKey:'binh-khiem',roomId:'dreamy'}).code,'room_closed');assert.equal(s.create(4,{dateIso:'2030-02-30'}).code,'invalid_time');});
test('idempotent order retry and request mismatch',()=>{const s=makeSystem();s.create();assert.equal(s.create().orderId,s.orderId(1));assert.equal(s.tables.Orders.length,2);assert.equal(s.files.size,1);assert.equal(s.create(1,{checkInTime:'07:00'}).code,'request_conflict');});
test('249k paid creates actual stay event, cleaning remains invisible and enforced',()=>{const s=makeSystem();s.create();assert.equal(s.pay().code,'recorded');assert.equal(s.status().status,'confirmed');assert.equal(s.inserts,1);const e=[...s.events.values()][0];assert.equal(e.end.dateTime,'2030-01-02T03:00:00.000Z');assert.equal(s.post('availability',{...s.slot,checkInTime:'10:25',checkOutTime:'12:25'}).code,'busy');assert.equal(s.post('availability',{...s.slot,checkInTime:'10:30',checkOutTime:'12:30'}).code,'available');assert.equal(s.post('availability',{...s.slot,checkInTime:'05:30',checkOutTime:'07:30'}).code,'available');assert.equal(s.post('availability',{...s.slot,checkInTime:'05:35',checkOutTime:'07:35'}).code,'busy');});
test('duplicate webhook id cannot duplicate money or event',()=>{const s=makeSystem();s.create();s.pay();s.pay();assert.equal(s.status().received,249000);assert.equal(s.tables.Transactions.length,2);assert.equal(s.inserts,1);});
test('partial deposits accumulate only unique transaction ids',()=>{const s=makeSystem();s.create();s.pay(1,{amount:40000});s.pay(1,{amount:40000});assert.equal(s.status().status,'partial');assert.match(s.status().qrUrl,/amount=209000/);assert.equal(s.events.size,0);s.pay(1,{id:'101',amount:209000});assert.equal(s.status().status,'confirmed');assert.equal(s.status().received,249000);});
test('wrong account, outgoing and wrong bank recorded but never confirm',()=>{const s=makeSystem();s.create();s.pay(1,{id:'1',account:'999999999'});s.pay(1,{id:'2',direction:'out'});s.pay(1,{id:'3',gateway:'Vietcombank'});assert.equal(s.status().received,0);assert.equal(s.events.size,0);assert.equal(s.tables.Transactions.length,4);});
test('transfer without an order code is recorded once even when Orders already has records', () => {
    const s = makeSystem();
    s.create();
    const transfer = { orderId: '', amount: 2000 };
    assert.equal(s.pay(1, transfer).code, 'recorded');
    assert.equal(s.pay(1, transfer).code, 'recorded');
    assert.equal(s.tables.Transactions.length, 2);
    assert.equal(s.tables.Transactions[1][1], '');
    assert.equal(s.tables.Transactions[1][2], 2000);
    assert.equal(s.status().received, 0);
    assert.equal(s.events.size, 0);
});
test('two paid orders same slot confirm only first, second needs refund/change',()=>{const s=makeSystem();s.create(1);s.create(2);s.pay(1);s.pay(2);assert.equal(s.status(1).status,'confirmed');assert.equal(s.status(2).status,'review');assert.equal(s.inserts,1);});
test('late payment and expired partial payment need review',()=>{const s=makeSystem();s.create();s.advance(16*60000);assert.equal(s.status().status,'expired');s.pay();assert.equal(s.status().status,'review');assert.equal(s.events.size,0);const t=makeSystem();t.create();t.pay(1,{amount:50000});t.advance(16*60000);assert.equal(t.status().status,'review');assert.equal(t.status().qrUrl,'');});
test('webhook delivered late still confirms on-time funds if room free before arrival',()=>{const s=makeSystem();s.create();const time=s.now+1000;s.advance(20*60000);s.pay(1,{time});assert.equal(s.status().status,'confirmed');});
test('overpayment confirms once and is reported exactly',()=>{const s=makeSystem();s.create();s.pay(1,{amount:299000});assert.equal(s.status().status,'confirmed');assert.equal(s.status().received,299000);assert.equal(s.inserts,1);});
test('lost Calendar insert response recovered with same deterministic event id',()=>{const s=makeSystem();s.create();s.faults.afterInsert=true;assert.equal(s.pay().code,'server_error');assert.equal(s.inserts,1);s.advance(33*3600000);assert.equal(s.status().status,'confirmed');assert.equal(s.inserts,1);});
test('failed Calendar write retains transaction and retries',()=>{const s=makeSystem();s.create();s.faults.beforeInsert=true;assert.equal(s.pay().code,'server_error');assert.equal(s.tables.Transactions.length,2);s.faults.beforeInsert=false;s.pay();assert.equal(s.status().status,'confirmed');assert.equal(s.inserts,1);});
test('Calendar refusal logs the operation and reason, retains payment and can recover on replay', () => {
    const s = makeSystem();
    s.create();
    s.faults.calendarResponse = {
        method: 'post', status: 403,
        body: { error: {
            status: 'PERMISSION_DENIED',
            details: [{ reason: 'SERVICE_DISABLED' }],
            message: 'Response details must stay out of the log.'
        } }
    };
    assert.equal(s.pay().code, 'server_error');
    assert.equal(s.tables.Orders[1][1], 'confirming');
    assert.equal(s.tables.Orders[1][2], 249000);
    assert.ok(s.errors.includes('MonMen Calendar: post HTTP 403 SERVICE_DISABLED'));
    assert.ok(s.errors.every(message => !message.includes('Response details')));
    delete s.faults.calendarResponse;
    assert.equal(s.pay().code, 'recorded');
    assert.equal(s.tables.Transactions.length, 2);
    assert.equal(s.status().status, 'confirmed');
    assert.equal(s.inserts, 1);
});
test('manual calendar conflict during retry is rechecked',()=>{const s=makeSystem();s.create();s.faults.beforeInsert=true;s.pay();s.faults.beforeInsert=false;s.addEvent('clause','manual','2030-01-02T08:00:00+07:00','2030-01-02T10:00:00+07:00');assert.equal(s.status().status,'review');assert.equal(s.inserts,0);});
test('old buffer-inclusive events are not given double cleaning time',()=>{const s=makeSystem();s.addEvent('clause','old','2030-01-02T05:30:00+07:00','2030-01-02T08:00:00+07:00','Mã yêu cầu: '+ 'a'.repeat(32)+'\nKhách\nTrả phòng: 02/01/2030 07:30\nDọn phòng đến: 02/01/2030 08:00');assert.equal(s.post('availability',s.slot).code,'available');});
test('cross-midnight booking buffers next day correctly',()=>{const s=makeSystem();s.create(1,{dateIso:'2030-01-01',checkInTime:'23:00',checkOutDateIso:'2030-01-02',checkOutTime:'01:00'});s.pay();assert.equal(s.post('availability',{...s.slot,checkInTime:'01:25',checkOutTime:'03:25'}).code,'busy');assert.equal(s.post('availability',{...s.slot,checkInTime:'01:30',checkOutTime:'03:30'}).code,'available');});
test('untrusted direct GAS requests and old reserve are blocked',()=>{const s=makeSystem();assert.equal(s.post('payment',{},'wrong').code,'unauthorized');assert.equal(s.post('reserve',{}).code,'invalid_request');s.faults.lock=true;assert.equal(s.post('availability',s.slot).code,'server_error');assert.equal(s.events.size,0);});
test('client may cancel unpaid only; late money for cancelled order is retained',()=>{const s=makeSystem();s.create();assert.equal(s.post('cancel',{orderId:s.orderId(1)}).status,'cancelled');s.pay();assert.equal(s.status().status,'cancelled');assert.equal(s.status().received,249000);assert.equal(s.inserts,0);const t=makeSystem();t.create();t.pay();assert.equal(t.post('cancel',{orderId:t.orderId(1)}).code,'cannot_cancel');});
test('owner cancellation releases stored and Calendar occupancy',()=>{const s=makeSystem();s.create();s.pay();s.props.set('MONMEN_CANCEL_ORDER',s.orderId(1));s.ctx.monmenCancelPaidOrder();assert.equal(s.status().status,'cancelled');assert.equal(s.events.size,0);assert.equal(s.post('availability',s.slot).code,'available');s.pay();assert.equal(s.events.size,0);});
test('rate limits apply to create even without calendar occupation',()=>{const s=makeSystem();for(let n=1;n<=3;n++)assert.equal(s.create(n,{phone:'0901234567'}).code,'order');assert.equal(s.create(4,{phone:'0901234567'}).code,'rate_limited');assert.equal(s.events.size,0);});
test('status API never returns personal details or identity images',()=>{const s=makeSystem();s.create();const o=s.status();assert.equal(o.contact,undefined);assert.equal(o.payloadFile,undefined);assert.equal(o.customerEmail,undefined);assert.equal(o.idFront,undefined);assert.equal(o.token,undefined);});
test('email is sent only after money, once, through existing adapter',()=>{const s=makeSystem();s.create();let emails=0;s.ctx.monmenSendExistingBookingEmail=()=>{emails++;return{getContent:()=>'{"success":true}'};};s.ctx.monmenProcessPayments();assert.equal(emails,0);s.pay();s.ctx.monmenProcessPayments();s.ctx.monmenProcessPayments();assert.equal(emails,1);assert.equal(s.status().emailStatus,'sent');});
test('email failure does not undo paid booking or resend automatically',()=>{const s=makeSystem();s.create();s.pay();let emails=0;s.ctx.monmenSendExistingBookingEmail=()=>{emails++;throw Error('failure');};s.ctx.monmenProcessPayments();s.ctx.monmenProcessPayments();assert.equal(emails,1);assert.equal(s.status().emailStatus,'error');assert.equal(s.status().status,'confirmed');});
test('pending identity file is trashed after 24 hours, order remains auditable',()=>{const s=makeSystem();s.create();s.advance(25*3600000);s.ctx.monmenProcessPayments();assert.equal([...s.files.values()][0].trashed,true);const saved=JSON.parse(s.tables.Orders[1][7]);assert.equal(saved.payloadFile,'');assert.equal(saved.contact.name,'Test Guest');});

test('prices follow room, check-in day, package duration and add-on minutes', () => {
    const s = makeSystem();
    const quote = changes => s.post('availability', { ...s.slot, ...changes }).quote;
    assert.equal(quote({}).total,249000);
    assert.equal(quote({}).deposit,249000);
    assert.equal(quote({ roomId: 'vinyl' }).total, 239000);
    assert.equal(quote({ checkOutTime: '12:00' }).total, 329000);
    assert.equal(quote({ checkOutTime: '10:30' }).deposit, 309000);
    assert.equal(quote({ checkOutTime: '10:05' }).total, 309000);
    assert.equal(quote({ dateIso: '2030-01-05', checkOutDateIso: '2030-01-05' }).deposit, 299000);
    assert.equal(quote({ checkInTime: '22:00', checkOutDateIso: '2030-01-03', checkOutTime: '10:00' }).total, 499000);
    assert.equal(quote({ checkInTime: '14:00', checkOutDateIso: '2030-01-03', checkOutTime: '12:00' }).total, 699000);
});

test('occupancy defaults to two, group rates and four-hour rooms use the new tariff', () => {
    const s = makeSystem();
    const arcade = { ...s.slot, branchKey: 'cau-giay', roomId: 'cau-giay-601', checkOutTime: '12:00' };
    assert.equal(s.post('availability', arcade).quote.guests, 2);
    assert.equal(s.post('availability', { ...arcade, guests: 2 }).quote.total, 379000);
    assert.equal(s.post('availability', { ...arcade, guests: 3 }).quote.total, 579000);
    assert.equal(s.create(1, { ...arcade, guests: 3, expectedTotal: 579000 }).slot.guests, 3);
    const hoian = { ...s.slot, branchKey: 'hoan-kiem', roomId: 'hoan-kiem-403' };
    assert.deepEqual(s.post('availability', hoian), { code: 'minimum_priced_stay', hours: 4 });
    assert.equal(s.post('availability', { ...hoian, checkOutTime: '12:30' }).quote.total, 419000);
    const bali = { ...s.slot, branchKey: 'hoan-kiem', roomId: 'hoan-kiem-303' };
    assert.equal(s.post('availability', { ...bali, checkOutTime: '12:00' }).quote.total, 369000);
    assert.equal(s.post('availability', { ...bali, checkOutTime: '18:00' }).quote.total, 649000);
});

test('create verifies the quoted total and an existing order is charged the stored deposit', () => {
    const s = makeSystem();
    assert.equal(s.create(1, { expectedTotal: undefined }).code, 'price_changed');
    assert.equal(s.create(1, { expectedTotal: 100000, deposit: 1 }).code, 'price_changed');
    assert.equal(s.files.size, 0);
    assert.equal(s.create(1, { quote: { deposit: 1 }, amount: 1 }).amount, 249000);
    s.pay(1, { amount: 100000 });
    assert.equal(s.status().status, 'partial');
    assert.match(s.status().qrUrl, /amount=149000/);
    s.pay(1, { id: '2', amount: 149000 });
    assert.equal(s.status().status, 'confirmed');
    assert.match([...s.events.values()][0].summary, /249\.000đ/);
});

test('existing legacy orders without an immutable quote still confirm at 100,000 VND', () => {
    const s = makeSystem();
    s.create();
    const oldOrder = JSON.parse(s.tables.Orders[1][7]);
    delete oldOrder.quote;
    s.tables.Orders[1][7] = JSON.stringify(oldOrder);
    assert.match(s.status().qrUrl, /amount=100000/);
    s.pay(1, { amount: 100000 });
    assert.equal(s.status().status, 'confirmed');
    assert.equal(s.status().quote, undefined);
});

test('BIDV VA receives the full total through subAccount and duplicates cannot confirm twice', () => {
    const s=makeSystem();
    s.props.set('MONMEN_BANK_CODE','BIDV');
    s.props.set('MONMEN_BANK_ACCOUNT','962470000000001');
    s.props.set('MONMEN_BANK_NAME','HO KINH DOANH NAP 43 HOMESTAY');
    const order=s.create();
    assert.equal(order.amount,249000);
    assert.equal(order.quote.paymentPercent,100);
    assert.equal(order.quote.balance,0);
    const qr=new URL(order.qrUrl);
    assert.equal(qr.searchParams.get('bank'),'BIDV');
    assert.equal(qr.searchParams.get('acc'),'962470000000001');
    assert.equal(qr.searchParams.get('amount'),'249000');
    assert.equal(qr.searchParams.get('des'),order.orderId);
    const transfer={gateway:'BIDV',account:'123456789',subAccount:'962470000000001',amount:249000};
    s.pay(1,transfer); s.pay(1,transfer);
    assert.equal(s.status().status,'confirmed');
    assert.equal(s.status().received,249000);
    assert.equal(s.inserts,1);
    assert.match([...s.events.values()][0].summary,/Đã thanh toán 249\.000đ/);
});

test('wrong BIDV VA and bank cannot pay an order, half payment waits for the remainder', () => {
    const s=makeSystem();
    s.props.set('MONMEN_BANK_CODE','BIDV');
    s.props.set('MONMEN_BANK_ACCOUNT','962470000000001');
    s.create();
    s.pay(1,{gateway:'BIDV',account:'123456789',subAccount:'962479999999999'});
    s.pay(1,{id:'2',gateway:'MBBank',account:'962470000000001'});
    assert.equal(s.status().received,0);
    const correct={gateway:'BIDV',account:'962470000000001',amount:124500};
    s.pay(1,{...correct,id:'3'});
    assert.equal(s.status().status,'partial');
    assert.match(s.status().qrUrl,/amount=124500/);
    assert.equal(s.events.size,0);
    s.pay(1,{...correct,id:'4'});
    assert.equal(s.status().status,'confirmed');
});

test('an old MB half-payment order keeps its original recipient and amount after bank configuration changes', () => {
    const s=makeSystem();
    s.create();
    const saved=JSON.parse(s.tables.Orders[1][7]);
    saved.quote.deposit=124500;
    saved.quote.balance=124500;
    delete saved.quote.paymentPercent;
    delete saved.bankCode;
    s.tables.Orders[1][7]=JSON.stringify(saved);
    s.props.set('MONMEN_BANK_CODE','BIDV');
    s.props.set('MONMEN_BANK_ACCOUNT','962470000000001');
    const old=s.status();
    assert.equal(old.amount,124500);
    assert.equal(old.bank,'MB Bank');
    assert.equal(new URL(old.qrUrl).searchParams.get('acc'),'123456789');
    s.pay(1,{amount:124500});
    assert.equal(s.status().status,'confirmed');
});

test('a stale 50-percent quote must refresh before creating a full-payment order', () => {
    const s=makeSystem();
    assert.equal(s.create(1,{expectedPaymentPercent:undefined}).code,'price_changed');
    assert.equal(s.create(1,{expectedPaymentPercent:50}).code,'price_changed');
    assert.equal(s.tables.Orders.length,1);
    assert.equal(s.files.size,0);
    assert.equal(s.create().amount,249000);
});

test('paid website event shows guest details and old events can be filled in', () => {
    const s = makeSystem();
    s.create(1, { customerName: 'Nguyễn Văn A', note: 'Đến muộn 15 phút' });
    s.pay(1);
    assert.equal(s.status().status, 'confirmed');
    const event = [...s.events.values()][0];
    assert.match(event.summary, /^\[Clause Room\] Nguyễn Văn A · 0900000001 — Website · Đã thanh toán 249\.000đ$/);
    assert.match(event.description, /^Mã đơn: MM0+1\n/);
    for (const line of ['Khách: Nguyễn Văn A', 'SĐT: 0900000001', 'Email: test@example.com', 'Số khách: 2', 'Ghi chú: Đến muộn 15 phút', 'Đã nhận: 249.000đ']) {
        assert.ok(event.description.includes(line), line);
    }
    // Giả lập lịch tạo bằng bản cũ chỉ có mã đơn, rồi chạy hàm cập nhật.
    event.summary = 'Đã thanh toán 249.000đ · Trần Đại Nghĩa · 201 Clause';
    event.description = 'Mã đơn: x\nĐã nhận thanh toán. Đối chiếu chi tiết trong sổ đơn MonMen.';
    s.ctx.monmenUpdateWebsiteEventDetails();
    const updated = [...s.events.values()][0];
    assert.match(updated.summary, /Nguyễn Văn A/);
    assert.ok(updated.description.includes('SĐT: 0900000001'));
});
