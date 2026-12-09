import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { makeSystem } from './gas-harness.mjs';
const time = text => Date.parse(text+':00+07:00');
function pricing() {
    const context = vm.createContext({ Date,console });
    vm.runInContext(readFileSync(new URL('../website/pricing.js',import.meta.url),'utf8'),context);
    return context.MonMenPricing;
}

test('both supplied business examples match exactly',()=>{
    const p = pricing();
    const monday = p.quote('vinyl',time('2026-11-23T22:00'),time('2026-11-24T10:00'));
    assert.equal(monday.total,399000);
    assert.equal(monday.kind,'night');
    assert.equal(monday.promotion,true);
    const saturday = p.quote('cau-giay-701',time('2026-11-21T13:00'),time('2026-11-21T18:30'),4);
    assert.equal(saturday.total,689000);
    assert.equal(saturday.deposit,689000);
    assert.equal(saturday.kind,'combo');
    assert.equal(saturday.extraHours,2);
    assert.equal(saturday.surcharge,200000);
});

test('Friday is weekend, full-hour rounding applies, arcade group starts surcharges at nine',()=>{
    const p = pricing();
    assert.equal(p.quote('cau-giay-501',time('2026-11-20T13:00'),time('2026-11-20T15:00')).total,289000);
    assert.equal(p.quote('clause',time('2026-11-18T13:00'),time('2026-11-18T15:05')).total,309000);
    const quote = guests => p.quote('cau-giay-601',time('2026-11-18T13:00'),time('2026-11-18T17:00'),guests);
    assert.equal(quote(2).total,379000);
    assert.equal(quote(3).total,579000);
    assert.equal(quote(6).total,579000);
    assert.equal(quote(8).total,579000);
    assert.equal(quote(9).total,679000);
    assert.equal(quote(10).total,779000);
    assert.equal(p.quote('clause',time('2026-11-23T22:00'),time('2026-11-24T10:00'),3).promotion,false);
});

test('multi-day pricing charges each day separately and applies one long-stay discount after occupancy',()=>{
    const p = pricing();
    for (const [days,discount] of [[3,5],[5,10],[7,15]]) {
        const start = time('2026-11-23T14:00');
        const quote = p.quote('clause',start,start+days*86400000,3);
        assert.equal(quote.kind,'day');
        assert.equal(quote.days,days);
        assert.equal(quote.discount,discount);
        assert.equal(quote.total,Math.ceil((quote.baseAmount+100000)*(100-discount)/100/1000)*1000);
        assert.equal(quote.total%1000,0);
        assert.equal(quote.total,Math.min(...quote.alternatives.map(item=>item.total)));
    }
    const start=time('2026-11-19T14:00');
    const mixed=p.quote('clause',start,start+3*86400000);
    assert.equal(mixed.baseAmount,699000+759000+759000);
});

test('night frames include 0–12 and tie gives longer covered duration',()=>{
    const p=pricing();
    const q=p.quote('vinyl',time('2026-11-24T00:00'),time('2026-11-24T12:00'));
    assert.equal(q.total,399000);
    assert.equal(q.nightHour,0);
    const outside=p.quote('vinyl',time('2026-11-23T20:30'),time('2026-11-24T10:30'));
    assert.equal(outside.total,519000);
    const previous=p.rates.clause.combos[1][1];
    p.rates.clause.combos[1][1]=249;
    const tied=p.quote('clause',time('2026-11-18T13:00'),time('2026-11-18T15:00'));
    assert.equal(tied.coveredHours,4);
    p.rates.clause.combos[1][1]=previous;
});

test('browser and Apps Script contain the identical pricing and interval cores',()=>{
    const source=readFileSync(new URL('../google-apps-script/MonMenCalendar.gs',import.meta.url),'utf8');
    for (const file of ['pricing.js','availability.js']) {
        assert.ok(source.includes(readFileSync(new URL('../website/'+file,import.meta.url),'utf8')));
    }
});

test('calendar booking 10–12 blocks only the stay plus 30-minute cleaning and exposes no private event text',()=>{
    const s=makeSystem();
    s.addEvent('clause','private','2030-01-02T10:00:00+07:00','2030-01-02T12:00:00+07:00','secret guest name');
    const schedule=s.post('schedule',{ branchKey:'dai-nghia',roomId:'clause',fromDate:'2030-01-02',days:3 });
    assert.equal(schedule.code,'schedule');
    const starts=s.ctx.MonMenAvailability.startTimes(schedule.windows,'2030-01-02');
    assert.ok(starts.includes(time('2030-01-02T12:30')));
    assert.ok(starts.includes(time('2030-01-02T07:30')));
    assert.equal(starts.some(value=>value>time('2030-01-02T07:30') && value<time('2030-01-02T12:30')),false);
    assert.doesNotMatch(JSON.stringify(schedule),/secret guest|private/);
    assert.equal(s.post('availability',{...s.slot,checkInTime:'00:00',checkOutTime:'02:00'}).code,'available');
    assert.equal(s.post('availability',{...s.slot,checkInTime:'07:30',checkOutTime:'09:30'}).code,'available');
    assert.equal(s.post('availability',{...s.slot,checkInTime:'08:00',checkOutTime:'10:00'}).code,'busy');
});

test('a bounded gap requires three hours and every entry point rejects a shorter stay',()=>{
    const s=makeSystem();
    s.addEvent('clause','first','2030-01-02T10:00:00+07:00','2030-01-02T12:00:00+07:00');
    s.addEvent('clause','second','2030-01-02T18:00:00+07:00','2030-01-02T20:00:00+07:00');
    const short={ ...s.slot,checkInTime:'12:30',checkOutTime:'14:30' };
    assert.equal(s.post('availability',short).code,'slot_unavailable');
    assert.equal(s.create(1,short).code,'slot_unavailable');
    const search=s.post('search',short);
    assert.equal(search.rooms.find(room=>room.roomId==='clause').code,'slot_unavailable');
    const long={ ...short,checkOutTime:'15:30' };
    assert.equal(s.post('availability',long).code,'available');
});

test('full-day events remove that day, checkout cannot cross a booking, cancelled records release the time',()=>{
    const s=makeSystem();
    s.addEvent('clause','all-day','2030-01-02T00:00:00+07:00','2030-01-03T00:00:00+07:00','',{allDay:true});
    const result=s.post('schedule',{ branchKey:'dai-nghia',roomId:'clause',fromDate:'2030-01-02',days:3 });
    assert.equal(s.ctx.MonMenAvailability.startTimes(result.windows,'2030-01-02').length,0);
    assert.ok(s.ctx.MonMenAvailability.startTimes(result.windows,'2030-01-03').length>0);
    const t=makeSystem();
    t.create(); t.pay();
    const before=t.post('schedule',{branchKey:'dai-nghia',roomId:'clause',fromDate:'2030-01-02',days:3});
    assert.equal(t.ctx.MonMenAvailability.fits(before.windows,time('2030-01-02T07:00'),time('2030-01-02T11:00')),false);
    t.props.set('MONMEN_CANCEL_ORDER',t.orderId(1)); t.ctx.monmenCancelPaidOrder();
    const after=t.post('schedule',{branchKey:'dai-nghia',roomId:'clause',fromDate:'2030-01-02',days:3});
    assert.equal(t.ctx.MonMenAvailability.fits(after.windows,time('2030-01-02T07:00'),time('2030-01-02T11:00')),true);
});

test('search, order creation, QR, payment and Calendar share the 689k quote for four guests',()=>{
    const s=makeSystem();
    s.advance(time('2026-11-20T10:00')-s.now);
    const slot={branchKey:'cau-giay',roomId:'cau-giay-701',dateIso:'2026-11-21',checkInTime:'13:00',checkOutDateIso:'2026-11-21',checkOutTime:'18:30',guests:4};
    const search=s.post('search',slot);
    assert.equal(search.rooms.length,10);
    const found=search.rooms.find(room=>room.roomId===slot.roomId);
    assert.equal(found.code,'available');
    assert.equal(found.quote.total,689000);
    const order=s.create(1,{...slot,expectedTotal:found.quote.total});
    assert.equal(order.amount,689000);
    assert.equal(order.slot.guests,4);
    assert.match(order.qrUrl,/amount=689000/);
    s.pay(1,{amount:689000});
    assert.equal(s.status().status,'confirmed');
    const after=s.post('search',slot);
    assert.equal(after.rooms.find(room=>room.roomId===slot.roomId).code,'slot_unavailable');
    assert.equal(s.inserts,1);
});
