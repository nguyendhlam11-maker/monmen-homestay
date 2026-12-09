import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
const html=readFileSync(new URL('../website/booking.html',import.meta.url),'utf8');
const source=readFileSync(new URL('../website/booking.js',import.meta.url),'utf8');
const calendarSource=readFileSync(new URL('../website/booking-calendar.js',import.meta.url),'utf8');
const availabilitySource=readFileSync(new URL('../website/availability.js',import.meta.url),'utf8');
function page() {
    const elements=new Map(); const listeners=new Map(); const storage=new Map(); const timers=new Map(); let timer=0;
    function element(id='') {return { id,value:'',textContent:'',innerHTML:'',hidden:false,disabled:false,checked:false,files:[],dataset:{},style:{},options:[],attributes:{},classList:{add(){},remove(){}},add(o){this.options.push(o);},appendChild(o){this.options.push(o);},replaceChildren(...options){this.options=options;},get selectedIndex(){return this.options.findIndex(o=>o.value===this.value);},setAttribute(k,v){this.attributes[k]=v;},getAttribute(k){return k==='src'?this.src:this.attributes[k];},addEventListener(event,fn){listeners.set(id+':'+event,fn);},closest(){return{querySelector:()=>element()};},focus(){},select(){},setSelectionRange(){},remove(){},scrollIntoView(){},querySelector(){return null;}};}
    for(const [,id] of html.matchAll(/id="([^"]+)"/g))elements.set(id,element(id));
    const submit=element('submit');const form=elements.get('booking-form');
    form.querySelector=s=>s==='.booking-submit-button'?submit:null;
    form.querySelectorAll=()=>[...elements.values()].filter(e=>/^booking-(branch|room|date|checkout-date|time-hour|time-minute|checkout-time-hour|checkout-time-minute|name|phone|email|id-front|id-back|privacy-consent|note|website)$/.test(e.id));
    for(const id of ['booking-time-hour','booking-time-minute','booking-checkout-time-hour','booking-checkout-time-minute']) elements.get(id).options.push({value:'',textContent:'Chọn'});
    elements.get('booking-branch').options=['','dai-nghia','cau-giay','hoan-kiem','binh-khiem'].map(value=>({value,textContent:value}));
    let apiResult; let apiCalls=[];
    const context=vm.createContext({console,Intl,Date,URL,URLSearchParams,Uint8Array,crypto:webcrypto,AbortSignal,Option:function(text,value){this.value=value;this.textContent=text;},
      document:{querySelector:s=>elements.get(s.slice(1)),hidden:false,addEventListener(){},createElement:()=>element(),body:{appendChild(){}},execCommand:()=>true},
      navigator:{clipboard:{writeText:async()=>{}}},
      sessionStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)||null,removeItem:k=>storage.delete(k)},
      window:{MONMEN_SITE_CONFIG:{hiddenBranches:['binh-khiem'],pausedBranches:[]},location:{search:'',href:'https://test/booking.html'},isSecureContext:true,confirm:()=>true,setTimeout:fn=>{timers.set(++timer,fn);return timer;},clearTimeout:id=>timers.delete(id),setInterval:()=>++timer,clearInterval(){}},
      fetch:async(url,opts)=>{apiCalls.push(JSON.parse(opts.body));return{ok:true,json:async()=>apiResult};}
    });
    vm.runInContext(availabilitySource,context);
    vm.runInContext(source,context);
    return {context,e:id=>elements.get(id),submit,listeners,storage,timers,apiCalls,setResult:value=>{apiResult=value;},run:code=>vm.runInContext(code,context)};
}
const order={code:'order',orderId:'MM'+'A'.repeat(20),token:'testtoken',status:'waiting',amount:100000,received:0,remaining:100000,expires:Date.now()+900000,bank:'MB Bank',account:'123456789',accountName:'TEST OWNER',roomLabel:'Trần Đại Nghĩa · 201 Clause',qrUrl:'https://vietqr.app/img?acc=123456789&bank=MB&amount=100000',slot:{branchKey:'dai-nghia',roomId:'clause',dateIso:'2099-01-02',checkInTime:'08:00',checkOutDateIso:'2099-01-02',checkOutTime:'10:00'}};

test('HTML includes every queried element and unique ids',()=>{const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);for(const [,id]of source.matchAll(/document\.querySelector\('#([^']+)'\)/g))assert.ok(ids.includes(id),id);});
test('time selector offers 24 hours and 30-minute values; branch stays hidden',()=>{const p=page();assert.equal(p.e('booking-time-hour').options.length,25);assert.deepEqual(p.e('booking-time-minute').options.slice(1).map(o=>o.value),['00','30']);const branch=p.e('booking-branch').options.find(o=>o.value==='binh-khiem');assert.equal(branch.hidden,true);assert.equal(branch.disabled,true);});
test('submission remains on page, displays QR and independent Zalo button, stores only opaque receipt',async()=>{const p=page();p.setResult(order);p.run("validateBookingForm=()=>true; fileToDataUrl=async()=> 'data:image/jpeg;base64,YQ==';");
    for(const [id,value] of Object.entries({'booking-branch':'dai-nghia','booking-room':'clause','booking-date':'2099-01-02','booking-time-hour':'08','booking-time-minute':'00','booking-checkout-date':'2099-01-02','booking-checkout-time-hour':'10','booking-checkout-time-minute':'00','booking-name':'Test Person','booking-phone':'0901234567','booking-email':'test@example.com'}))p.e(id).value=value;
    p.e('booking-room').options.push({value:'clause',textContent:'201 Clause'});
    for(const id of ['booking-id-front','booking-id-back'])p.e(id).files=[{name:'test.jpg',size:12,lastModified:1}];
    p.e('booking-privacy-consent').checked=true;
    const quote = { total: 249000, deposit: 249000, balance: 0, paymentPercent: 100, packageName: 'Combo 2 giờ', weekend: false };
    p.setResult({ code: 'available', quote });
    p.run('scheduleAvailabilityCheck()');
    await [...p.timers.values()].at(-1)();
    assert.match(p.e('booking-quote-total').textContent, /249\.000/);
    assert.match(p.e('booking-quote-deposit').textContent, /249\.000/);
    assert.match(p.e('booking-quote-balance').textContent, /0/);
    p.setResult({ ...order, quote, amount: 249000, remaining: 249000, qrUrl: order.qrUrl.replace('100000', '249000') });
    await p.run('handleBookingSubmit({preventDefault(){}})');
    assert.equal(p.apiCalls[1].action,'create');assert.equal(p.apiCalls[1].data.expectedTotal,249000);assert.equal(p.e('booking-payment').hidden,false);assert.equal(p.e('payment-qr').hidden,false);assert.match(p.e('payment-qr').src,/amount=249000/);assert.equal(p.e('booking-handoff').hidden,false);assert.equal(p.submit.hidden,true);assert.equal(p.context.window.location.href,'https://test/booking.html');assert.equal(p.e('booking-open-zalo').href,'https://zalo.me/0362131920');assert.match(p.e('booking-handoff-message').value,/Test Person/);assert.equal(p.e('booking-name').disabled,true);
    const saved=JSON.parse(p.storage.get('monmenPayment'));assert.deepEqual(Object.keys(saved).sort(),['orderId','token']);assert.doesNotMatch(JSON.stringify(saved),/test@example|base64|090123/);
    p.setResult({...order,quote,amount:249000,status:'confirmed',remaining:0,received:249000,qrUrl:''});await p.run('pollPayment()');assert.equal(p.e('payment-qr').hidden,true);assert.match(p.e('payment-state').textContent,/được xác nhận/);assert.match(p.e('booking-handoff-message').value,/249\.000/);
});
test('expired QR hidden locally and payment check stays available',()=>{const p=page();p.context.sample={...order,expires:Date.now()-1000};p.run('renderOrder(sample)');assert.equal(p.e('payment-qr').hidden,true);assert.equal(p.e('payment-bank-details').hidden,true);assert.match(p.e('payment-clock').textContent,/hết thời gian/);assert.equal(p.e('payment-refresh').disabled,false);});
test('review state hides QR, shows refund/change guidance and disables new request',()=>{const p=page();p.context.sample={...order,status:'review',received:100000,remaining:0,qrUrl:'',reason:'Phòng đã có lịch.'};p.run('renderOrder(sample)');assert.equal(p.e('payment-qr').hidden,true);assert.match(p.e('payment-notice').textContent,/hoàn|xử lý khoản thanh toán/);assert.equal(p.e('payment-new').disabled,true);});
test('copy transfer-code handler survives async event currentTarget reset',async()=>{const p=page();p.context.sample=order;p.run('renderOrder(sample)');const button=p.e('payment-copy-code');const event={currentTarget:button};const promise=p.listeners.get('payment-copy-code:click')(event);event.currentTarget=null;await promise;assert.equal(button.textContent,'Đã sao chép mã');});

test('booking date and time controls follow the returned calendar, including partial hours and gap minimum',async()=>{
    const p=page();
    p.run(calendarSource);
    p.e('booking-branch').value='dai-nghia';
    p.e('booking-room').value='clause';
    p.e('booking-month').value='2099-01';
    const start=Date.parse('2099-01-02T12:30:00+07:00');
    const end=Date.parse('2099-01-02T17:30:00+07:00');
    p.setResult({code:'schedule',from:Date.parse('2099-01-01T00:00:00+07:00'),until:Date.parse('2099-02-01T00:00:00+07:00'),windows:[{start,end,minimumMinutes:180}]});
    await p.run('window.MonMenBookingCalendar.refresh()');
    assert.deepEqual(p.e('booking-date').options.filter(o=>o.value).map(o=>o.value),['2099-01-02']);
    p.e('booking-date').value='2099-01-02';
    p.run('window.MonMenBookingCalendar.sync()');
    assert.equal(p.e('booking-time-hour').options.find(o=>o.value==='00').disabled,true);
    assert.equal(p.e('booking-time-hour').options.find(o=>o.value==='10').disabled,true);
    assert.equal(p.e('booking-time-hour').options.find(o=>o.value==='12').disabled,false);
    p.e('booking-time-hour').value='12';
    p.run('window.MonMenBookingCalendar.sync()');
    assert.equal(p.e('booking-time-minute').options.find(o=>o.value==='00').disabled,true);
    assert.equal(p.e('booking-time-minute').options.find(o=>o.value==='30').disabled,false);
    p.e('booking-time-minute').value='30';
    p.run('window.MonMenBookingCalendar.sync()');
    p.e('booking-checkout-date').value='2099-01-02';
    p.run('window.MonMenBookingCalendar.sync()');
    assert.equal(p.e('booking-checkout-time-hour').options.find(o=>o.value==='14').disabled,true);
    assert.equal(p.e('booking-checkout-time-hour').options.find(o=>o.value==='15').disabled,false);
    assert.equal(p.e('booking-checkout-time-hour').options.find(o=>o.value==='18').disabled,true);
});
