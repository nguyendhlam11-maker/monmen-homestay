import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../google-apps-script/MonMenCalendar.gs', import.meta.url), 'utf8');
export function makeSystem() {
    let now = Date.parse('2030-01-01T00:00:00+07:00');
    const props = new Map(Object.entries({ MONMEN_BACKEND_SECRET: 'test-backend-secret', MONMEN_BANK_CODE: 'MB', MONMEN_BANK_ACCOUNT: '123456789', MONMEN_BANK_NAME: 'TEST OWNER', MONMEN_ORDERS_SHEET: 'book', MONMEN_UPLOAD_FOLDER: 'folder' }));
    for (const room of ['clause','vinyl','cau-giay-401','cau-giay-402','cau-giay-501','cau-giay-502','cau-giay-601','cau-giay-701','hoan-kiem-303','hoan-kiem-403']) props.set('MONMEN_CALENDAR_'+room, room);
    const tables = { Orders: [['id','status','received','room','start','end','created','json']], Transactions: [['id','order','amount','account','time','json']] };
    function sheet(name) {
        const rows = tables[name];
        return {
            getLastRow: () => rows.length,
            appendRow: row => rows.push(row),
            getRange(row, col, height = 1, width = 1) {
                return {
                    getValue: () => rows[row-1]?.[col-1],
                    getValues: () => Array.from({length: height}, (_,i) => Array.from({length: width}, (_,j) => rows[row+i-1]?.[col+j-1])),
                    setValues(values) { values.forEach((v,i) => { rows[row+i-1] ||= []; v.forEach((x,j)=>rows[row+i-1][col+j-1]=x); }); },
                    createTextFinder(id) {
                        if (!id) throw new Error('Empty search text');
                        return { matchEntireCell(){return this;}, useRegularExpression(){return this;}, findNext() {
                            const index=rows.findIndex((r,i)=>i>=row-1&&i<row-1+height&&r[col-1]===id);
                            return index<0?null:{ getRow:()=>index+1 };
                        }};
                    }
                };
            }
        };
    }
    const book = {getSheetByName: sheet};
    const events = new Map();
    const errors = [];
    const faults = { afterInsert: false, beforeInsert: false, lock: false };
    let inserts = 0;
    function addEvent(room, id, start, end, description='', extra={}) {
        events.set(room+':'+id, { id, room, start: {dateTime: new Date(start).toISOString()}, end: {dateTime: new Date(end).toISOString()}, description, ...extra });
    }
    const files = new Map();
    const folder={createFile(name,body){ const id='file'+files.size; const f={getId:()=>id,getBlob:()=>({getDataAsString:()=>body}),getDateCreated:()=>new Date(now),setTrashed:()=>{f.trashed=true;}};files.set(id,f);return f;},getFiles(){const list=[...files.values()].filter(f=>!f.trashed);return{hasNext:()=>list.length>0,next:()=>list.shift()};}};
    const cache = new Map();
    class Clock extends Date { constructor(...args){super(...(args.length?args:[now]));} static now(){return now;} }
    const ctx=vm.createContext({ Date: Clock, console:{log(){},error(message){errors.push(message);}},
        PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)})},
        SpreadsheetApp:{openById:()=>book,flush(){}},
        DriveApp:{getFolderById:()=>folder,getFileById:id=>files.get(id)},
        ScriptApp:{getOAuthToken:()=> 'oauth'},
        CacheService:{getScriptCache:()=>({get:k=>{const v=cache.get(k);return v&&v.until>now?v.value:null;},put:(k,value,sec)=>cache.set(k,{value,until:now+sec*1000})})},
        LockService:{getScriptLock:()=>({tryLock:()=>!faults.lock,waitLock(){},releaseLock(){}})},
        Utilities:{formatDate(date,tz,format){const iso=new Date(date.getTime()+7*3600000).toISOString(); const day=iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4); if(format==='dd/MM/yyyy')return day;if(format==='dd/MM/yyyy HH:mm')return day+' '+iso.slice(11,16);return iso.slice(0,16);}},
        ContentService:{MimeType:{JSON:'json'},createTextOutput(text){return{setMimeType(){return this;},getContent:()=>text};}},
        CalendarApp:{getCalendarById:room=>({getId:()=>room,getEvents(start,end){return [...events.values()].filter(e=>e.room===room&&e.status!=='cancelled'&&Date.parse(e.start.dateTime)<end.getTime()&&Date.parse(e.end.dateTime)>start.getTime()).map(e=>({getStartTime:()=>new Date(e.start.dateTime),getEndTime:()=>new Date(e.end.dateTime),getDescription:()=>e.description||'',isAllDayEvent:()=>Boolean(e.allDay)}));}})},
        UrlFetchApp:{fetch(url,opts){const match=/calendars\/([^/]+)\/events(?:\/([^/]+))?/.exec(url);const room=decodeURIComponent(match[1]);const key=room+':'+match[2];const response=(code,value={})=>({getResponseCode:()=>code,getContentText:()=>JSON.stringify(value)});
            if (faults.calendarResponse?.method === opts.method) {
                return response(faults.calendarResponse.status, faults.calendarResponse.body);
            }
            if(opts.method==='get')return events.has(key)?response(200,events.get(key)):response(404);
            if(opts.method==='delete'){events.delete(key);return response(204);}
            if(opts.method==='patch'){if(!events.has(key))return response(404);const next={...events.get(key),...JSON.parse(opts.payload)};events.set(key,next);return response(200,next);}
            if(faults.beforeInsert)throw new Error('simulated outage');
            const payload=JSON.parse(opts.payload); if(events.has(room+':'+payload.id)) return response(409);
            inserts++; events.set(room+':'+payload.id,{...payload,room});
            if(faults.afterInsert){faults.afterInsert=false;throw new Error('response lost');}
            return response(201,payload);
        }}
    });
    vm.runInContext(source,ctx);
    const post=(action,data={},secret='test-backend-secret')=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({action,data,secret})}}).getContent());
    const slot={branchKey:'dai-nghia',roomId:'clause',dateIso:'2030-01-02',checkInTime:'08:00',checkOutDateIso:'2030-01-02',checkOutTime:'10:00'};
    const orderId = n=>'MM'+n.toString(16).padStart(20,'0').toUpperCase();
    const create=(n=1,changes={})=>post('create',{...slot,expectedTotal:249000,expectedPaymentPercent:100,orderId:orderId(n),clientKey:'client'+n,customerName:'Test Guest',phone:'090'+String(n).padStart(7,'0'),customerEmail:'test@example.com',note:'',privacyConsent:true,idFront:{data:'data:image/jpeg;base64,YQ=='},idBack:{data:'data:image/jpeg;base64,Yg=='},...changes});
    const pay=(n=1,changes={})=>post('payment',{id:String(n),orderId:orderId(n),amount:249000,account:'123456789',gateway:'MBBank',direction:'in',time:now+1000,content:'test',...changes});
    const status=(n=1)=>post('status',{orderId:orderId(n),clientKey:'client'+n});
    return {ctx,post,slot,create,pay,status,events,files,tables,props,addEvent,faults,errors,orderId,get inserts(){return inserts;},get now(){return now;},advance(ms){now+=ms;}};
}
