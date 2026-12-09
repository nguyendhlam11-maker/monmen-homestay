// Tự đồng bộ bằng node scripts/sync-booking-core.mjs
(function (root) {
    'use strict';
    const HOUR = 3600000;
    const DAY = 24 * HOUR;
    const OFFSET = 7 * HOUR;
    // Bảng giá theo poster cập nhật 09/12/2026. Combo từ 8 giờ trở lên là combo trong ngày.
    const rates = {
        clause: { combos: [[2,249,299],[4,329,359],[8,499,549]], night:[499,549], day:[699,759], extra:[60,70] },
        vinyl: { combos: [[2,239,259],[4,299,329]], night:[459,499], day:[649,699], extra:[60,70] },
        'cau-giay-401': { combos: [[2,249,299],[4,349,399]], night:[539,589], day:[699,799], extra:[70,80] },
        'cau-giay-402': { combos: [[2,249,289],[4,349,389]], night:[529,579], day:[689,789], extra:[60,70] },
        'cau-giay-501': { combos: [[2,259,289],[4,369,399]], night:[549,609], day:[699,829], extra:[70,80] },
        'cau-giay-502': { combos: [[2,239,269],[4,329,369]], night:[499,549], day:[659,759], extra:[60,70] },
        'cau-giay-601': { combos: [[4,379,459]], night:[629,699], day:[789,899], extra:[80,90] },
        'cau-giay-701': { combos: [[2,199,249],[4,299,349]], night:[459,499], day:[629,709], extra:[60,70] },
        // Poster Hoàn Kiếm không ghi giá thêm giờ: giữ mức 70K/80K đang dùng.
        'hoan-kiem-303': { combos: [[4,369,429],[10,649,699]], night:[649,709], day:[849,959], extra:[70,80] },
        'hoan-kiem-403': { combos: [[4,349,399],[10,629,689]], night:[629,679], day:[829,929], extra:[70,80] }
    };
    const arcadeGroup = { combos: [[4,579,659]], night:[799,899], day:[989,1299], extra:[100,120] };
    const ARCADE_INCLUDED_GUESTS = 8;
    function midnight(time) { return Math.floor((time + OFFSET) / DAY) * DAY - OFFSET; }
    function weekday(time) { return new Date(time + OFFSET).getUTCDay(); }
    function weekend(time) { return [5,6,0].includes(weekday(time)); }
    function price(pair, time) { return pair[weekend(time) ? 1 : 0] * 1000; }
    function extraPrice(rate, start, end) {
        return extraSegmentsPrice(rate,[[start,end]]);
    }
    function extraSegmentsPrice(rate, segments) {
        let total = 0;
        let paidHourRemaining = 0;
        for (const [start,end] of segments) {
            let time = start;
            while (time<end) {
                if (!paidHourRemaining) {
                    total += price(rate.extra,time);
                    paidHourRemaining = HOUR;
                }
                const used = Math.min(paidHourRemaining,end-time);
                time += used;
                paidHourRemaining -= used;
            }
        }
        return total;
    }
    function quote(room, start, end, guests = 2) {
        const base = rates[room];
        if (!base) return { code: 'price_unavailable' };
        if (!Number.isSafeInteger(guests) || guests < 1 || !Number.isSafeInteger(guests * 100000)) return { code: 'guest_count_required' };
        if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return { code: 'invalid_time' };
        const hours = (end - start) / HOUR;
        if (hours < base.combos[0][0]) return { code: 'minimum_priced_stay', hours: base.combos[0][0] };
        // Giới hạn mỗi phép tính ở một năm để giữ thời gian phản hồi API hữu hạn.
        if (hours > 366 * 24) return { code: 'stay_too_long' };
        const rate = room === 'cau-giay-601' && guests >= 3 ? arcadeGroup : base;
        const surcharge = Math.max(0, guests - (room === 'cau-giay-601' ? ARCADE_INCLUDED_GUESTS : 2)) * 100000;
        const candidates = [];
        function offer(kind, label, baseAmount, coveredHours, discount = 0, details = {}) {
            const beforeDiscount = baseAmount + surcharge;
            const total = Math.ceil(beforeDiscount * (100 - discount) / 100 / 1000) * 1000;
            candidates.push({ kind, packageName: label, total, baseAmount, surcharge, discount, coveredHours, ...details });
        }
        for (const [included, ordinary, peak] of rate.combos) {
            if (included >= 8 && midnight(start) !== midnight(end)) continue;
            const extraHours = Math.ceil(Math.max(0, hours - included));
            const amount = (weekend(start) ? peak : ordinary) * 1000 + extraHours * price(rate.extra, start);
            offer('combo', 'Combo ' + included + ' giờ', amount, Math.max(hours, included), 0, { extraHours });
        }
        // Thử bốn giờ bắt đầu đêm. Mốc 0 giờ thuộc buổi tối của ngày trước đó.
        for (const anchor of [21,22,23,24]) {
            const nights = [];
            for (let day = midnight(start) - DAY; day < end; day += DAY) {
                const nightStart = day + anchor * HOUR;
                const nightEnd = nightStart + 12 * HOUR;
                if (nightStart >= end || nightEnd <= start) continue;
                const listed = price(rate.night, day);
                const amount = weekday(day) === 1 && guests <= 2 ? Math.min(listed, 399000) : listed;
                nights.push({ start:nightStart, end:nightEnd, amount, promotion:amount < listed });
            }
            if (!nights.length) continue;
            let cursor = start;
            let amount = 0;
            let covered = hours;
            let promotion = false;
            const outside = [];
            for (const night of nights) {
                outside.push([cursor,Math.min(end,night.start)]);
                amount += night.amount;
                covered += Math.max(0, start - night.start) / HOUR + Math.max(0, night.end - end) / HOUR;
                cursor = Math.min(end, night.end);
                promotion = promotion || night.promotion;
            }
            outside.push([cursor,end]);
            amount += extraSegmentsPrice(rate,outside);
            offer('night', 'Qua đêm', amount, covered, 0, { nights:nights.length, nightHour:anchor % 24, promotion });
        }
        if (midnight(start) !== midnight(end) || hours > 8) {
            const days = Math.max(1, Math.floor(hours / 24));
            let amount = 0;
            for (let index = 0; index < days; index++) amount += price(rate.day, start + index * DAY);
            amount += extraPrice(rate, start + days * DAY, end);
            const discount = days >= 7 ? 15 : days >= 5 ? 10 : days >= 3 ? 5 : 0;
            offer('day', 'Ngày đêm', amount, Math.max(hours, days * 24), discount, { days });
        }
        candidates.sort((a,b) => a.total - b.total || b.coveredHours - a.coveredHours);
        const best = candidates[0];
        const deposit = best.total;
        return { ...best, deposit, balance:0, paymentPercent:100, guests, weekend:weekend(start), pricingVersion:'2026-11-18',
            alternatives:candidates.map(({kind,total,coveredHours}) => ({kind,total,coveredHours})) };
    }
    function table(room) {
        const rate = rates[room];
        if (!rate) return null;
        const rows = rate.combos.map(([hours,a,b]) => [hours >= 8 ? 'Combo trong ngày (' + hours + 'H)' : 'Combo ' + hours + 'H',a+'K',b+'K']);
        rows.push(['Qua đêm',rate.night[0]+'K',rate.night[1]+'K','21–09 / 22–10 / 23–11 / 00–12'],
            ['Ngày đêm (24H)',rate.day[0]+'K',rate.day[1]+'K'],['Thêm giờ',rate.extra[0]+'K',rate.extra[1]+'K']);
        if (room === 'cau-giay-601') {
            rows.forEach(row => { row[0] += ' · 2 người'; });
            const g = arcadeGroup;
            rows.push(['Combo 4H · 3–8 người',g.combos[0][1]+'K',g.combos[0][2]+'K'],['Qua đêm · 3–8 người',g.night[0]+'K',g.night[1]+'K'],
                ['Ngày đêm · 3–8 người',g.day[0]+'K',g.day[1]+'K'],['Thêm giờ · 3–8 người',g.extra[0]+'K',g.extra[1]+'K']);
        }
        return rows;
    }
    root.MonMenPricing = { quote, table, rates, minimumHours:room => rates[room]?.combos[0][0] || 2 };
})(globalThis);

(function (root) {
    'use strict';
    const STEP = 30 * 60 * 1000;
    const DAY = 86400000;
    const OFFSET = 25200000;
    const midnight = time => Math.floor((time + OFFSET) / DAY) * DAY - OFFSET;
    const ceilStep = time => Math.ceil(time / STEP) * STEP;
    function windows(busy, start, end, now, minimumMinutes = 120) {
        const blocks = busy.map(item => ({ start:item.blockedStart, end:item.blockedEnd }));
        // Chỉ khóa đúng khung giờ đã đặt cùng 30 phút dọn phòng ở hai phía.
        // Không khóa từ 00:00 chỉ vì cùng ngày có một lịch đặt sau đó.
        blocks.sort((a,b) => a.start-b.start);
        const merged = [];
        for (const block of blocks) {
            const last = merged[merged.length-1];
            if (last && block.start <= last.end) last.end = Math.max(last.end,block.end);
            else merged.push({ ...block });
        }
        const free = [];
        let cursor = Math.max(start,ceilStep(now));
        let previous = merged.some(block => block.end <= cursor);
        for (const block of merged) {
            if (block.end <= cursor) continue;
            if (block.start >= end) break;
            const boundary = Math.min(block.start,end);
            const minimum = Math.max(minimumMinutes,previous ? 180 : minimumMinutes);
            if (boundary - cursor >= minimum * 60000) free.push({ start:ceilStep(cursor), end:boundary, minimumMinutes:minimum });
            cursor = Math.max(cursor,block.end);
            previous = true;
        }
        if (end-cursor >= minimumMinutes*60000) free.push({ start:ceilStep(cursor), end, minimumMinutes });
        return free;
    }
    function startTimes(free, dateIso) {
        const day = Date.parse(dateIso+'T00:00:00+07:00');
        const values = [];
        for (const window of free) {
            const from = ceilStep(Math.max(day,window.start));
            const to = Math.min(day+DAY-STEP,window.end-window.minimumMinutes*60000);
            for (let time=from;time<=to;time+=STEP) values.push(time);
        }
        return values;
    }
    function endTimes(free, start, dateIso) {
        const window = free.find(item => item.start<=start && start+item.minimumMinutes*60000<=item.end);
        if (!window) return [];
        const day = Date.parse(dateIso+'T00:00:00+07:00');
        const values = [];
        for (let time=ceilStep(Math.max(day,start+window.minimumMinutes*60000));time<=Math.min(day+DAY-STEP,window.end);time+=STEP) values.push(time);
        return values;
    }
    function fits(free,start,end) {
        return free.some(window => window.start<=start && end<=window.end && end-start>=window.minimumMinutes*60000);
    }
    root.MonMenAvailability = { windows, startTimes, endTimes, fits, midnight };
})(globalThis);

// END SHARED BOOKING CORE
// Bản triển khai Web App dùng múi giờ Việt Nam.
const MONMEN_TIME_ZONE = 'Asia/Ho_Chi_Minh';
const MONMEN_MIN_STAY_MS = 120 * 60 * 1000;
const MONMEN_CLEANING_MS = 30 * 60 * 1000;
const MONMEN_TIME_STEP_MS = 5 * 60 * 1000;
const MONMEN_CLOSED_BRANCHES = ['binh-khiem'];
const MONMEN_ROOMS = {
  'dai-nghia': {
    clause: 'Trần Đại Nghĩa · 201 Clause',
    vinyl: 'Trần Đại Nghĩa · 301 Vinyl'
  },
  'cau-giay': {
    'cau-giay-401': 'Cầu Giấy · 401 Midori',
    'cau-giay-402': 'Cầu Giấy · 402 Sherry',
    'cau-giay-501': 'Cầu Giấy · 501 Bourbon',
    'cau-giay-502': 'Cầu Giấy · 502 Spritez',
    'cau-giay-601': 'Cầu Giấy · 601 Arcade Group',
    'cau-giay-701': 'Cầu Giấy · 701 Sunset'
  },
  'hoan-kiem': {
    'hoan-kiem-303': 'Hoàn Kiếm · 303 Bali',
    'hoan-kiem-403': 'Hoàn Kiếm · 403 HoiAn'
  },
  'binh-khiem': {
    dreamy: 'Nguyễn Bỉnh Khiêm · Dreamy',
    refined: 'Nguyễn Bỉnh Khiêm · Refined',
    playful: 'Nguyễn Bỉnh Khiêm · Playful',
    thoughtful: 'Nguyễn Bỉnh Khiêm · Thoughtful'
  }
};

// Chủ website chạy một lần trong trình chỉnh sửa Apps Script để tạo lịch riêng.
function monmenSetupCalendars() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const properties = PropertiesService.getScriptProperties();
    for (const [branch, rooms] of Object.entries(MONMEN_ROOMS)) {
      if (MONMEN_CLOSED_BRANCHES.includes(branch)) continue;
      for (const [room, label] of Object.entries(rooms)) {
        const key = 'MONMEN_CALENDAR_' + room;
        if (properties.getProperty(key)) continue;
        const calendar = CalendarApp.createCalendar('MonMen · ' + label, {
          timeZone: MONMEN_TIME_ZONE
        });
        properties.setProperty(key, calendar.getId());
      }
    }
  } finally {
    lock.releaseLock();
  }
}

function monmenCheckCalendars() {
  const account = Session.getEffectiveUser().getEmail();
  console.log('Tài khoản thực thi: ' + account);
  console.log('Tài khoản Calendar đang dùng của MonMen: <email-quan-tri>');
  const properties = PropertiesService.getScriptProperties();
  for (const [branch,rooms] of Object.entries(MONMEN_ROOMS)) {
    if (MONMEN_CLOSED_BRANCHES.includes(branch)) continue;
    for (const [room,label] of Object.entries(rooms)) {
      const id = properties.getProperty('MONMEN_CALENDAR_'+room);
      const calendar = id && CalendarApp.getCalendarById(id);
      if (!calendar) throw new Error('Chưa đọc được lịch ' + label);
      calendar.getEvents(new Date(),new Date(Date.now()+86400000));
      const response = UrlFetchApp.fetch('https://www.googleapis.com/calendar/v3/calendars/'+encodeURIComponent(id),{
        headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()},muteHttpExceptions:true
      });
      if (response.getResponseCode() !== 200) monmenCalendarFailure_('kiểm tra quyền',response);
      console.log('Đọc được lịch ' + label + '. Kiểm tra quyền tạo sự kiện bằng đơn thử sau triển khai.');
    }
  }
}

function monmenTime_(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return NaN;
  }
  const value = new Date(date + 'T' + time + ':00+07:00');
  if (!Number.isFinite(value.getTime()) ||
      Utilities.formatDate(value, MONMEN_TIME_ZONE, "yyyy-MM-dd'T'HH:mm") !== date + 'T' + time) {
    return NaN;
  }
  return value.getTime();
}

function monmenSlot_(data, allowPast) {
  const branch = Object.prototype.hasOwnProperty.call(MONMEN_ROOMS, data.branchKey) ? MONMEN_ROOMS[data.branchKey] : {};
  if (MONMEN_CLOSED_BRANCHES.includes(data.branchKey) || !Object.prototype.hasOwnProperty.call(branch, data.roomId)) {
    return { code: 'room_closed' };
  }
  const start = monmenTime_(data.dateIso, data.checkInTime);
  const end = monmenTime_(data.checkOutDateIso, data.checkOutTime);
  if (!Number.isFinite(start) || !Number.isFinite(end) || (!allowPast && start < Date.now())) {
    return { code: 'invalid_time' };
  }
  if (end - start < MONMEN_MIN_STAY_MS) return { code: 'minimum_stay' };
  if (end-start > 366*86400000) return { code:'stay_too_long' };
  const calendarId = PropertiesService.getScriptProperties().getProperty('MONMEN_CALENDAR_' + data.roomId);
  const calendar = calendarId && CalendarApp.getCalendarById(calendarId);
  if (!calendar) return { code: 'calendar_unavailable' };
  return { calendar, label: branch[data.roomId], start, end, blockedEnd: end + MONMEN_CLEANING_MS };
}

function monmenUsesLegacyBuffer_(event, end) {
  // Bản cũ kéo dài sự kiện đến hết giờ dọn. Chỉ nhận dạng sự kiện có đúng cấu trúc và mốc giờ của bản cũ.
  const lines = event.getDescription().split(/\r?\n/);
  if (!/^Mã yêu cầu: [a-f0-9]{32}$/.test(lines[0])) return false;
  const checkout = /^Trả phòng: (\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2})$/.exec(lines[2]);
  if (!checkout) return false;
  const checkoutTime = monmenTime_(checkout[3] + '-' + checkout[2] + '-' + checkout[1], checkout[4]);
  const cleaningEnd = Utilities.formatDate(new Date(end), MONMEN_TIME_ZONE, 'dd/MM/yyyy HH:mm');
  return checkoutTime + MONMEN_CLEANING_MS === end && lines[3] === 'Dọn phòng đến: ' + cleaningEnd;
}

function monmenOverlaps_(slot) {
  // Sự kiện kết thúc trước giờ nhận vẫn có thể còn trong 30 phút dọn.
  const searchStart = new Date(slot.start - MONMEN_CLEANING_MS);
  return slot.calendar.getEvents(searchStart, new Date(slot.blockedEnd))
    .filter(event => event.getStartTime().getTime() < slot.blockedEnd)
    .map(event => {
      const end = event.getEndTime().getTime();
      const hasBuffer = event.isAllDayEvent() || monmenUsesLegacyBuffer_(event, end);
      return { event, blockedUntil: end + (hasBuffer ? 0 : MONMEN_CLEANING_MS) };
    })
    .filter(({ blockedUntil }) => blockedUntil > slot.start);
}

function monmenConflict_(conflicts) {
  return {
    code: 'busy',
    blockedUntil: Math.max(...conflicts.map(({ blockedUntil }) => blockedUntil))
  };
}

function monmenIsTimeStep_(slot) {
  return slot.start % MONMEN_TIME_STEP_MS === 0 && slot.end % MONMEN_TIME_STEP_MS === 0;
}

function monmenFreeWindows_(book, data, from, until, exclude) {
  const labels = MONMEN_ROOMS[data.branchKey];
  if (!labels || MONMEN_CLOSED_BRANCHES.includes(data.branchKey) || !Object.hasOwn(labels,data.roomId)) return { code:'room_closed' };
  const id = PropertiesService.getScriptProperties().getProperty('MONMEN_CALENDAR_' + data.roomId);
  const calendar = id && CalendarApp.getCalendarById(id);
  if (!calendar) return { code:'calendar_unavailable' };
  const busy = [];
  for (const event of calendar.getEvents(new Date(from-MONMEN_CLEANING_MS),new Date(until+MONMEN_CLEANING_MS))) {
    if (exclude && (event.getId?.().split('@')[0] === exclude.toLowerCase() ||
        event.getDescription().startsWith('Mã đơn: '+exclude+'\n'))) continue;
    const start = event.getStartTime().getTime();
    const end = event.getEndTime().getTime();
    const buffered = monmenUsesLegacyBuffer_(event,end);
    busy.push({ start, end:buffered ? end-MONMEN_CLEANING_MS : end,
      blockedStart:start-MONMEN_CLEANING_MS,
      blockedEnd:end+(buffered || event.isAllDayEvent() ? 0 : MONMEN_CLEANING_MS) });
  }
  const sheet = book.getSheetByName('Orders');
  if (sheet.getLastRow()>1) {
    for (const [json] of sheet.getRange(2,8,sheet.getLastRow()-1,1).getValues()) {
      const order = JSON.parse(json);
      if (order.id === exclude || order.slot.roomId !== data.roomId || !['confirming','confirmed'].includes(order.status)) continue;
      const start = monmenTime_(order.slot.dateIso,order.slot.checkInTime);
      const end = monmenTime_(order.slot.checkOutDateIso,order.slot.checkOutTime);
      busy.push({ start,end,blockedStart:start-MONMEN_CLEANING_MS,blockedEnd:end+MONMEN_CLEANING_MS });
    }
  }
  return { windows:MonMenAvailability.windows(busy,from,until,Date.now(),MonMenPricing.minimumHours(data.roomId)*60) };
}

function monmenBookable_(book,data,slot,exclude) {
  const day = 86400000;
  const free = monmenFreeWindows_(book,data,MonMenAvailability.midnight(slot.start)-day,
    MonMenAvailability.midnight(slot.end)+2*day,exclude);
  if (free.code) return free;
  return MonMenAvailability.fits(free.windows,slot.start,slot.end) ? null : { code:'slot_unavailable' };
}

function monmenSchedule_(book,data) {
  const from = monmenTime_(data.fromDate,'00:00');
  const days = data.days ?? 42;
  if (!Number.isFinite(from) || !Number.isInteger(days) || days<1 || days>62) return { code:'invalid_request' };
  const until = from+days*86400000;
  const free = monmenFreeWindows_(book,data,from,until,'');
  return free.code ? free : { code:'schedule',serverNow:Date.now(),from,until,windows:free.windows };
}

function monmenSearch_(book,data) {
  const rooms = [];
  for (const [branchKey,labels] of Object.entries(MONMEN_ROOMS)) {
    if (MONMEN_CLOSED_BRANCHES.includes(branchKey)) continue;
    for (const roomId of Object.keys(labels)) {
      const requested = { ...data,branchKey,roomId,guests:data.guests ?? 2 };
      const slot = monmenSlot_(requested,false);
      if (slot.code) {
        if (['invalid_time','minimum_stay','stay_too_long'].includes(slot.code)) return slot;
        rooms.push({ roomId,code:slot.code });
        continue;
      }
      if (!monmenIsTimeStep_(slot)) return { code:'invalid_time_step' };
      const availability = monmenBookable_(book,requested,slot,'');
      const quote = monmenQuote_(requested,slot);
      rooms.push({ roomId,branchKey,code:availability?.code || quote.code || 'available',
        ...(!availability && !quote.code ? { quote } : {}) });
    }
  }
  return { code:'rooms',rooms };
}


// Thêm các giá trị này trong Project Settings → Script Properties:
// MONMEN_BACKEND_SECRET, MONMEN_BANK_ACCOUNT, MONMEN_BANK_NAME.
// Số tiền và giờ hết hạn do máy chủ quyết định.
const MONMEN_LEGACY_DEPOSIT = 100000;
const MONMEN_PAYMENT_WINDOW = 15 * 60 * 1000;

function monmenQuote_(data, slot) {
  return MonMenPricing.quote(data.roomId, slot.start, slot.end, data.guests ?? 2);
}

function monmenRequiredDeposit_(order) {
  return order.quote?.deposit ?? MONMEN_LEGACY_DEPOSIT;
}

function monmenBankConfig_() {
  const props = PropertiesService.getScriptProperties();
  const bankCode = (props.getProperty('MONMEN_BANK_CODE') || '').trim().toUpperCase();
  const account = (props.getProperty('MONMEN_BANK_ACCOUNT') || '').trim();
  const accountName = (props.getProperty('MONMEN_BANK_NAME') || '').trim();
  if (!['MB','BIDV'].includes(bankCode) || !/^[A-Za-z0-9]{6,20}$/.test(account) || !accountName) {
    throw new Error('Điền MONMEN_BANK_CODE, MONMEN_BANK_ACCOUNT và MONMEN_BANK_NAME theo ngân hàng nhận tiền.');
  }
  return { bankCode,account,accountName };
}

function monmenMatchesAccount_(order,tx) {
  const bankCode = order.bankCode || 'MB';
  const gateway = String(tx.gateway || '').trim().toUpperCase();
  const bankMatches = bankCode === 'BIDV' ? gateway === 'BIDV' : ['MB','MBBANK'].includes(gateway);
  const isBidvVa = bankCode === 'BIDV' && /^96247/.test(order.account);
  const receivingAccount = isBidvVa && tx.subAccount ? tx.subAccount : tx.account;
  return bankMatches && receivingAccount === order.account;
}

function monmenMoney_(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
}

function monmenSetupPayments() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('MONMEN_BACKEND_SECRET')) throw new Error('Điền MONMEN_BACKEND_SECRET theo hướng dẫn.');
  monmenBankConfig_();
  monmenSetupCalendars();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (!props.getProperty('MONMEN_ORDERS_SHEET')) {
      const book = SpreadsheetApp.create('MonMen · Đơn cọc và giao dịch');
      const orders = book.getSheets()[0];
      orders.setName('Orders');
      orders.appendRow(['Mã đơn', 'Trạng thái', 'Tiền nhận', 'Phòng', 'Nhận', 'Trả', 'Tạo lúc', 'Dữ liệu', 'Khách', 'Điện thoại', 'Email']);
      orders.setFrozenRows(1);
      book.insertSheet('Transactions').appendRow(['ID giao dịch', 'Mã đơn', 'Số tiền', 'Tài khoản', 'Thời gian', 'Dữ liệu']);
      props.setProperty('MONMEN_ORDERS_SHEET', book.getId());
      console.log('Sổ đối chiếu: ' + book.getUrl());
    }
    if (!props.getProperty('MONMEN_UPLOAD_FOLDER')) {
      props.setProperty('MONMEN_UPLOAD_FOLDER', DriveApp.createFolder('MonMen · Hồ sơ cọc riêng tư').getId());
    }
    if (!ScriptApp.getProjectTriggers().some(trigger => trigger.getHandlerFunction() === 'monmenProcessPayments')) {
      ScriptApp.newTrigger('monmenProcessPayments').timeBased().everyMinutes(5).create();
    }
  } finally {
    lock.releaseLock();
  }
}

function monmenBook_() {
  const id = PropertiesService.getScriptProperties().getProperty('MONMEN_ORDERS_SHEET');
  if (!id) throw new Error('Chạy monmenSetupPayments trước.');
  return SpreadsheetApp.openById(id);
}
function monmenFindRow_(sheet, id) {
  if (sheet.getLastRow() < 2) return 0;
  const found = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).createTextFinder(id)
    .matchEntireCell(true).useRegularExpression(false).findNext();
  return found ? found.getRow() : 0;
}
function monmenLoadOrder_(book, id) {
  const sheet = book.getSheetByName('Orders');
  const row = monmenFindRow_(sheet, id);
  if (!row) return null;
  return { row, value: JSON.parse(sheet.getRange(row, 8).getValue()) };
}
function monmenSaveOrder_(book, record) {
  const order = record.value;
  book.getSheetByName('Orders').getRange(record.row, 1, 1, 11).setValues([[
    order.id, order.status, order.received || 0, order.roomLabel,
    order.slot.dateIso + ' ' + order.slot.checkInTime,
    order.slot.checkOutDateIso + ' ' + order.slot.checkOutTime,
    new Date(order.created).toISOString(), JSON.stringify(order),
    "'" + (order.contact?.name || ''), "'" + (order.contact?.phone || ''), "'" + (order.contact?.email || '')
  ]]);
  SpreadsheetApp.flush();
}
function monmenPublicOrder_(order) {
  const status = order.status === 'waiting' && Date.now() > order.expires ? 'expired' : order.status;
  const amount = monmenRequiredDeposit_(order);
  const remaining = Math.max(0, amount - (order.received || 0));
  const bankCode = order.bankCode || 'MB';
  const qr = 'https://vietqr.app/img?bank=' + bankCode + '&acc=' + encodeURIComponent(order.account) +
    '&amount=' + remaining + '&des=' + order.id;
  return {
    code: 'order', serverNow: Date.now(), orderId: order.id, status, amount, quote: order.quote,
    received: order.received || 0, remaining, expires: order.expires,
    bank: bankCode === 'BIDV' ? 'BIDV' : 'MB Bank', bankCode, account: order.account, accountName: order.accountName,
    qrUrl: ['waiting', 'partial'].includes(status) ? qr : '',
    roomLabel: order.roomLabel, slot: order.slot, emailStatus: order.emailStatus || '',
    reason: order.reason || ''
  };
}
function monmenRate_(key, limit, seconds) {
  const cache = CacheService.getScriptCache();
  const current = Number(cache.get(key) || '0');
  if (current >= limit) return false;
  cache.put(key, String(current + 1), seconds);
  return true;
}
function monmenDetailsValid_(data) {
  const imageValid = image => typeof image?.data === 'string' && image.data.length < 1500000 &&
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image.data);
  return typeof data.customerName === 'string' && data.customerName.trim().length >= 2 &&
    data.customerName.length <= 150 && typeof data.phone === 'string' &&
    /^\d{9,11}$/.test(data.phone.replace(/\D/g, '')) &&
    typeof data.customerEmail === 'string' && data.customerEmail.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.customerEmail) &&
    typeof data.note === 'string' && data.note.length <= 300 &&
    data.privacyConsent === true && imageValid(data.idFront) && imageValid(data.idBack);
}
function monmenStoredConflict_(book, slot, exclude) {
  const sheet = book.getSheetByName('Orders');
  if (sheet.getLastRow() < 2) return false;
  return sheet.getRange(2, 8, sheet.getLastRow() - 1, 1).getValues().some(([value]) => {
    const order = JSON.parse(value);
    if (order.id === exclude || order.slot.roomId !== slot.roomId ||
        !['confirming', 'confirmed'].includes(order.status)) return false;
    const start = monmenTime_(order.slot.dateIso, order.slot.checkInTime);
    const end = monmenTime_(order.slot.checkOutDateIso, order.slot.checkOutTime) + MONMEN_CLEANING_MS;
    return start < slot.blockedEnd && end > slot.start;
  });
}
function monmenCreateOrder_(book, data) {
  if (!/^MM[A-F0-9]{20}$/.test(data.orderId || '') || !monmenDetailsValid_(data)) {
    return { code: 'invalid_details' };
  }
  const requested = {
    branchKey: data.branchKey, roomId: data.roomId, dateIso: data.dateIso,
    checkInTime: data.checkInTime, checkOutDateIso: data.checkOutDateIso,
    checkOutTime: data.checkOutTime
  };
  requested.guests = data.guests ?? 2;
  const existing = monmenLoadOrder_(book, data.orderId);
  if (existing) {
    // Các đơn Arcade tạo trước bảng giá chưa lưu số khách.
    if (existing.value.slot.guests === undefined) delete requested.guests;
    if (JSON.stringify(existing.value.slot) !== JSON.stringify(requested)) return { code: 'request_conflict' };
    return monmenPublicOrder_(existing.value);
  }
  const slot = monmenSlot_(requested, false);
  if (slot.code) return slot;
  if (!monmenIsTimeStep_(slot)) return { code: 'invalid_time_step' };
  const quote = monmenQuote_(requested, slot);
  if (quote.code) return quote;
  if (data.expectedTotal !== quote.total || data.expectedPaymentPercent !== quote.paymentPercent) return { code: 'price_changed' };
  const conflicts = monmenOverlaps_(slot);
  if (conflicts.length) return monmenConflict_(conflicts);
  if (monmenStoredConflict_(book, { ...slot, roomId: requested.roomId }, '')) return { code: 'busy' };
  const unavailable = monmenBookable_(book,requested,slot,'');
  if (unavailable) return unavailable;
  if (!monmenRate_('create:' + data.clientKey, 10, 3600) ||
      !monmenRate_('phone:' + data.phone.replace(/\D/g, ''), 3, 3600)) return { code: 'rate_limited' };

  const props = PropertiesService.getScriptProperties();
  const bank = monmenBankConfig_();
  const folder = DriveApp.getFolderById(props.getProperty('MONMEN_UPLOAD_FOLDER'));
  // Tệp chỉ thuộc tài khoản quản lý, chứa ảnh để gửi mail sau khi nhận cọc.
  const payload = { ...requested, requestId: data.orderId,
    branchName: { 'dai-nghia': '166 Trần Đại Nghĩa', 'cau-giay': '43 Doãn Kế Thiện · Cầu Giấy', 'hoan-kiem': '55 Hai Bà Trưng · Hoàn Kiếm' }[requested.branchKey], roomName: slot.label,
    customerName: data.customerName.trim(), phone: data.phone, customerEmail: data.customerEmail,
    note: data.note, privacyConsent: true,
    idFront: { name: 'cccd-mat-truoc.' + data.idFront.data.split(';')[0].split('/')[1], type: data.idFront.data.slice(5).split(';')[0], data: data.idFront.data },
    idBack: { name: 'cccd-mat-sau.' + data.idBack.data.split(';')[0].split('/')[1], type: data.idBack.data.slice(5).split(';')[0], data: data.idBack.data },
    date: Utilities.formatDate(new Date(slot.start), MONMEN_TIME_ZONE, 'dd/MM/yyyy'),
    checkOutDate: Utilities.formatDate(new Date(slot.end), MONMEN_TIME_ZONE, 'dd/MM/yyyy')
  };
  const file = folder.createFile(data.orderId + '.json', JSON.stringify(payload), 'application/json');
  const order = {
    id: data.orderId, slot: requested, roomLabel: slot.label,
    quote,
    created: Date.now(), expires: Math.min(Date.now() + MONMEN_PAYMENT_WINDOW, slot.start),
    status: 'waiting', received: 0, payloadFile: file.getId(),
    bankCode: bank.bankCode, account: bank.account, accountName: bank.accountName,
    emailStatus: 'pending',
    contact: { name: payload.customerName, phone: payload.phone, email: payload.customerEmail },
    note: payload.note || ''
  };
  const record = { row: book.getSheetByName('Orders').getLastRow() + 1, value: order };
  monmenSaveOrder_(book, record);
  return monmenPublicOrder_(order);
}

function monmenPaymentRows_(book, order) {
  const sheet = book.getSheetByName('Transactions');
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 6, sheet.getLastRow() - 1, 1).getValues()
    .map(([value]) => JSON.parse(value))
    .filter(tx => tx.orderId === order.id && tx.direction === 'in' && monmenMatchesAccount_(order,tx));
}
function monmenCalendarRequest_(slot, eventId, method, payload) {
  const calendarId = slot.calendar.getId();
  const base = 'https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(calendarId) + '/events';
  try {
    return UrlFetchApp.fetch(base + (method === 'post' ? '' : '/' + eventId), {
      method, contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      ...(payload ? { payload: JSON.stringify(payload) } : {})
    });
  } catch (error) {
    const reason = /permission|authorization|script\.external_request/i.test(String(error?.message))
      ? 'authorization_required' : 'request_failed';
    console.error('MonMen Calendar: ' + method + ' ' + reason);
    throw error;
  }
}
function monmenCalendarFailure_(method, response) {
  let reason = 'unknown_reason';
  try {
    const details = JSON.parse(response.getContentText()).error;
    const candidate = details?.details?.find(detail => detail?.reason)?.reason ||
      details?.errors?.[0]?.reason || details?.status;
    if (typeof candidate === 'string' && /^[A-Za-z0-9_]{1,80}$/.test(candidate)) reason = candidate;
  } catch {}
  // Keep the Google error type in the owner log without logging the response body.
  console.error('MonMen Calendar: ' + method + ' HTTP ' + response.getResponseCode() + ' ' + reason);
  throw new Error('Chưa ghi nhận được lịch. Xem nhật ký thực thi Apps Script.');
}
// Tên ngắn theo cách nhân viên đang ghi lịch: [Spritez] Tên khách — Website.
const MONMEN_EVENT_TAGS = {
  clause: 'Clause Room', vinyl: 'Vinyl Room',
  'cau-giay-401': 'Midori', 'cau-giay-402': 'Sherry', 'cau-giay-501': 'Bourbon', 'cau-giay-502': 'Spritez',
  'cau-giay-601': 'Arcade', 'cau-giay-701': 'Sunset',
  'hoan-kiem-303': 'Bali', 'hoan-kiem-403': 'HoiAn'
};
function monmenOrderContact_(order) {
  const contact = { ...(order.contact || {}) };
  if ((!contact.name || !contact.phone || order.note === undefined) && order.payloadFile) {
    try {
      const payload = JSON.parse(DriveApp.getFileById(order.payloadFile).getBlob().getDataAsString());
      contact.name = contact.name || payload.customerName;
      contact.phone = contact.phone || payload.phone;
      contact.email = contact.email || payload.customerEmail;
      contact.note = payload.note;
    } catch (error) {}
  }
  if (order.note !== undefined) contact.note = order.note;
  return contact;
}
function monmenEventText_(order, slot) {
  const contact = monmenOrderContact_(order);
  const tag = MONMEN_EVENT_TAGS[order.slot.roomId] || slot.label;
  const paid = (order.quote?.paymentPercent === 100 ? 'Đã thanh toán ' : 'Đã cọc ') + monmenMoney_(order.received || monmenRequiredDeposit_(order));
  const when = time => Utilities.formatDate(new Date(time), MONMEN_TIME_ZONE, 'dd/MM/yyyy HH:mm');
  const lines = [
    'Mã đơn: ' + order.id,
    'Khách: ' + (contact.name || '(không có)'),
    'SĐT: ' + (contact.phone || '(không có)'),
    'Email: ' + (contact.email || '(không có)'),
    'Số khách: ' + (order.slot.guests ?? order.quote?.guests ?? 2),
    'Phòng: ' + slot.label,
    'Nhận phòng: ' + when(slot.start),
    'Trả phòng: ' + when(slot.end),
    'Tiền phòng: ' + monmenMoney_(order.quote?.total || monmenRequiredDeposit_(order)),
    'Đã nhận: ' + monmenMoney_(order.received || 0) + ' (chuyển khoản SePay)',
    'Nguồn: Website MonMen'
  ];
  if (contact.note) lines.push('Ghi chú: ' + contact.note);
  return {
    summary: '[' + tag + '] ' + (contact.name || 'Khách website') + (contact.phone ? ' · ' + contact.phone : '') + ' — Website · ' + paid,
    description: lines.join('\n')
  };
}
// Chạy tay một lần trong Apps Script để ghi đủ thông tin khách lên các lịch website đã tạo trước đây.
function monmenUpdateWebsiteEventDetails() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const book = monmenBook_();
    const sheet = book.getSheetByName('Orders');
    if (sheet.getLastRow() < 2) return console.log('Không có đơn nào.');
    const values = sheet.getRange(2, 8, sheet.getLastRow() - 1, 1).getValues();
    let updated = 0, skipped = 0, failed = 0;
    values.forEach(([json]) => {
      let order;
      try { order = JSON.parse(json); } catch (error) { skipped++; return; }
      if (order.status !== 'confirmed' || !order.eventId) { skipped++; return; }
      const slot = monmenSlot_(order.slot, true);
      if (slot.code) { skipped++; return; }
      const response = monmenCalendarRequest_(slot, order.eventId, 'patch', {
        ...monmenEventText_(order, slot),
        extendedProperties: { private: { monmenOrder: order.id, monmenSource: 'website' } }
      });
      if (response.getResponseCode() === 200) updated++;
      else { failed++; console.error('Không cập nhật được lịch của đơn ' + order.id + ': HTTP ' + response.getResponseCode()); }
    });
    console.log('Đã cập nhật ' + updated + ' lịch website. Bỏ qua ' + skipped + ' đơn chưa xác nhận. Lỗi ' + failed + '.');
  } finally {
    lock.releaseLock();
  }
}
function monmenExistingPaidEvent_(slot, order) {
  const response = monmenCalendarRequest_(slot, order.id.toLowerCase(), 'get');
  if (response.getResponseCode() === 404) return false;
  if (response.getResponseCode() !== 200) monmenCalendarFailure_('get', response);
  const event = JSON.parse(response.getContentText());
  if (event.status === 'cancelled' || event.extendedProperties?.private?.monmenOrder !== order.id) {
    throw new Error('Sự kiện đã bị thay đổi.');
  }
  return true;
}
function monmenEnsurePaidEvent_(slot, order) {
  // ID do máy chủ suy ra giúp lần thử lại không tạo hai sự kiện khi phản hồi bị mất.
  const eventId = order.id.toLowerCase();
  let response = monmenCalendarRequest_(slot, eventId, 'get');
  if (response.getResponseCode() === 200) {
    const event = JSON.parse(response.getContentText());
    if (event.status === 'cancelled' || event.extendedProperties?.private?.monmenOrder !== order.id) {
      throw new Error('Sự kiện đã thay đổi. Kiểm tra sổ đơn cọc.');
    }
    return eventId;
  }
  if (response.getResponseCode() !== 404) monmenCalendarFailure_('get', response);
  response = monmenCalendarRequest_(slot, eventId, 'post', {
    id: eventId, ...monmenEventText_(order, slot),
    start: { dateTime: new Date(slot.start).toISOString(), timeZone: MONMEN_TIME_ZONE },
    end: { dateTime: new Date(slot.end).toISOString(), timeZone: MONMEN_TIME_ZONE },
    extendedProperties: { private: { monmenOrder: order.id, monmenSource: 'website' } }
  });
  if (![200, 201].includes(response.getResponseCode())) monmenCalendarFailure_('post', response);
  return eventId;
}
function monmenFinalize_(book, record) {
  const order = record.value;
  const transactions = monmenPaymentRows_(book, order);
  order.received = transactions.reduce((sum, tx) => sum + tx.amount, 0);
  if (['confirmed', 'review', 'cancelled'].includes(order.status)) {
    monmenSaveOrder_(book, record);
    return;
  }
  if (!order.received) return;
  const onTime = transactions.filter(tx => tx.time >= order.created - 60000 && tx.time <= order.expires);
  const onTimeTotal = onTime.reduce((sum, tx) => sum + tx.amount, 0);
  const requiredDeposit = monmenRequiredDeposit_(order);
  if (order.received < requiredDeposit) {
    order.status = Date.now() > order.expires ? 'review' : 'partial';
    if (order.status === 'review') order.reason = 'Đã nhận tiền thiếu và đơn đã hết hạn.';
    monmenSaveOrder_(book, record);
    return;
  }
  const slot = monmenSlot_(order.slot, true);
  // Khi phản hồi tạo lịch bị mất, nhận lại sự kiện cũ kể cả đã qua giờ nhận phòng.
  if (order.status === 'confirming' && !slot.code && monmenExistingPaidEvent_(slot, order)) {
    order.eventId = order.id.toLowerCase();
    order.status = 'confirmed';
    monmenSaveOrder_(book, record);
    return;
  }
  if (onTimeTotal < requiredDeposit || slot.code || slot.start <= Date.now()) {
    order.status = 'review';
    order.reason = 'Cọc đến muộn hoặc giờ nhận phòng không còn hợp lệ.';
    monmenSaveOrder_(book, record);
    return;
  }
  // Kiểm tra lại cả lần khôi phục nếu Calendar chưa có sự kiện của đơn này.
  const conflicts = monmenOverlaps_(slot);
  if (conflicts.length || monmenStoredConflict_(book, { ...slot, roomId: order.slot.roomId }, order.id)) {
    order.status = 'review';
    order.reason = 'Phòng đã có lịch. Cần đổi giờ hoặc hoàn cọc.';
    monmenSaveOrder_(book, record);
    return;
  }
  if (order.quote?.pricingVersion === '2026-11-18' && monmenBookable_(book,order.slot,slot,order.id)) {
    order.status = 'review';
    order.reason = 'Khung giờ không còn đủ điều kiện nhận phòng. MonMen cần đối chiếu để đổi giờ hoặc hoàn cọc.';
    monmenSaveOrder_(book,record);
    return;
  }
  if (order.status !== 'confirming') {
    order.status = 'confirming';
    // Giữ chỗ trong sổ trước khi ghi Google Calendar để khôi phục được khi lỗi giữa chừng.
    monmenSaveOrder_(book, record);
  }
  order.eventId = monmenEnsurePaidEvent_(slot, order);
  order.status = 'confirmed';
  monmenSaveOrder_(book, record);
}
function monmenRecordPayment_(book, tx) {
  if (!/^\d+$/.test(tx.id || '') || !Number.isSafeInteger(tx.amount) || tx.amount <= 0) {
    return { code: 'invalid_request' };
  }
  const sheet = book.getSheetByName('Transactions');
  const id = 'TX' + tx.id;
  if (!monmenFindRow_(sheet, id)) {
    sheet.appendRow([id, tx.orderId, tx.amount, "'" + tx.account,
      new Date(tx.time).toISOString(), JSON.stringify(tx)]);
    SpreadsheetApp.flush();
  }
  // Giao dịch không có mã đơn vẫn được lưu để đối soát.
  if (!tx.orderId) return { code: 'recorded' };
  const record = monmenLoadOrder_(book, tx.orderId);
  if (record) monmenFinalize_(book, record);
  return { code: 'recorded' };
}
function monmenJson_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  return monmenJson_({ service: 'MonMen', version: 'full-payment-2026-11-18' });
}
function doPost(e) {
  let envelope;
  try { envelope = JSON.parse(e.postData.contents); } catch { return monmenJson_({ code: 'invalid_request' }); }
  const secret = PropertiesService.getScriptProperties().getProperty('MONMEN_BACKEND_SECRET');
  if (!secret || envelope?.secret !== secret) return monmenJson_({ code: 'unauthorized' });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return monmenJson_({ code: 'server_error' });
  try {
    const book = monmenBook_();
    const data = envelope.data || {};
    if (envelope.action === 'payment') return monmenJson_(monmenRecordPayment_(book, data));
    if (envelope.action === 'create') return monmenJson_(monmenCreateOrder_(book, data));
    if (!monmenRate_('read:' + data.clientKey, 180, 60)) return monmenJson_({ code: 'rate_limited' });
    if (envelope.action === 'schedule') return monmenJson_(monmenSchedule_(book,data));
    if (envelope.action === 'search') return monmenJson_(monmenSearch_(book,data));
    if (envelope.action === 'cancel') {
      const record = monmenLoadOrder_(book, data.orderId);
      if (!record) return monmenJson_({ code: 'not_found' });
      monmenFinalize_(book, record);
      if (record.value.received || ['confirming', 'confirmed', 'review'].includes(record.value.status)) {
        return monmenJson_({ code: 'cannot_cancel' });
      }
      record.value.status = 'cancelled';
      record.value.reason = 'Khách tạo yêu cầu khác.';
      monmenSaveOrder_(book, record);
      return monmenJson_(monmenPublicOrder_(record.value));
    }
    if (envelope.action === 'status') {
      const record = monmenLoadOrder_(book, data.orderId);
      if (!record) return monmenJson_({ code: 'not_found' });
      monmenFinalize_(book, record);
      return monmenJson_(monmenPublicOrder_(record.value));
    }
    if (envelope.action === 'availability') {
      const slot = monmenSlot_(data, false);
      if (slot.code) return monmenJson_(slot);
      if (!monmenIsTimeStep_(slot)) return monmenJson_({ code: 'invalid_time_step' });
      const quote = monmenQuote_(data, slot);
      if (quote.code) return monmenJson_(quote);
      const conflicts = monmenOverlaps_(slot);
      if (conflicts.length) return monmenJson_(monmenConflict_(conflicts));
      if (monmenStoredConflict_(book, { ...slot, roomId: data.roomId }, '')) return monmenJson_({ code: 'busy' });
      const unavailable = monmenBookable_(book,data,slot,'');
      if (unavailable) return monmenJson_(unavailable);
      return monmenJson_(quote.code ? quote : { code: 'available', quote });
    }
    return monmenJson_({ code: 'invalid_request' });
  } catch {
    console.error('MonMen: thao tác chưa hoàn tất. Kiểm tra sổ đơn và chạy monmenProcessPayments.');
    return monmenJson_({ code: 'server_error' });
  } finally {
    lock.releaseLock();
  }
}

// Chạy định kỳ để phục hồi việc ghi lịch và gửi email. HMAC chỉ được kiểm tra tại Netlify.
function monmenProcessPayments() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  const started = Date.now();
  try {
    const book = monmenBook_();
    const sheet = book.getSheetByName('Orders');
    const props = PropertiesService.getScriptProperties();
    const last = sheet.getLastRow();
    let row = Math.max(2, Number(props.getProperty('MONMEN_PROCESS_CURSOR') || '2'));
    if (row > last) row = 2;
    let processed = 0;
    while (row <= last && processed < 40 && Date.now() - started < 15000) {
      const record = { row, value: JSON.parse(sheet.getRange(row, 8).getValue()) };
      try {
        monmenFinalize_(book, record);
        monmenEmail_(book, record);
        const order = record.value;
        // Hồ sơ chưa được dùng trong email sẽ vào thùng rác sau 24 giờ.
        if (order.payloadFile && Date.now() - order.created > 86400000) {
          DriveApp.getFileById(order.payloadFile).setTrashed(true);
          order.payloadFile = '';
          monmenSaveOrder_(book, record);
        }
      } catch {
        console.error('Cần thử lại đơn ' + record.value.id);
      }
      row++;
      processed++;
      props.setProperty('MONMEN_PROCESS_CURSOR', String(row > last ? 2 : row));
    }
    // Tệp mồ côi do lỗi ghi Sheet cũng được dọn sau 24 giờ.
    const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('MONMEN_UPLOAD_FOLDER'));
    const files = folder.getFiles();
    while (files.hasNext() && Date.now() - started < 20000) {
      const file = files.next();
      if (Date.now() - file.getDateCreated().getTime() > 86400000) file.setTrashed(true);
    }
  } finally {
    lock.releaseLock();
  }
}
function monmenEmail_(book, record) {
  const order = record.value;
  if ((!['confirmed', 'review'].includes(order.status) && !(order.status === 'cancelled' && order.received > 0)) || order.emailStatus !== 'pending') return;
  if (!order.payloadFile || typeof monmenSendExistingBookingEmail !== 'function') {
    order.emailStatus = 'error';
    monmenSaveOrder_(book, record);
    return;
  }
  const payload = JSON.parse(DriveApp.getFileById(order.payloadFile).getBlob().getDataAsString());
  const price = order.quote ? '\nTiền phòng: ' + monmenMoney_(order.quote.total) : '';
  const guests = order.slot.guests ? '\nSố khách: ' + order.slot.guests : '';
  payload.note = 'Mã đơn: ' + order.id + guests + price +
    '\nThanh toán yêu cầu: ' + monmenMoney_(monmenRequiredDeposit_(order)) + '\nTiền nhận: ' + monmenMoney_(order.received) +
    '\nTrạng thái: ' + order.status + '\n' + (order.reason || '') + '\n' + payload.note;
  order.emailStatus = 'sending';
  monmenSaveOrder_(book, record);
  try {
    const response = monmenSendExistingBookingEmail({ postData: { contents: JSON.stringify(payload) } });
    let value;
    try { value = JSON.parse(response?.getContent()); } catch {}
    if (value?.ok === false || value?.success === false || value?.error || value?.status === 'error') {
      throw new Error('Email failed');
    }
    order.emailStatus = 'sent';
  } catch {
    order.emailStatus = 'error';
  }
  monmenSaveOrder_(book, record);
}

// Chủ homestay đặt MONMEN_CANCEL_ORDER trong Script Properties rồi chạy hàm này.
function monmenCancelPaidOrder() {
  const id = PropertiesService.getScriptProperties().getProperty('MONMEN_CANCEL_ORDER');
  if (!/^MM[A-F0-9]{20}$/.test(id || '')) throw new Error('Điền MONMEN_CANCEL_ORDER.');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const book = monmenBook_();
    const record = monmenLoadOrder_(book, id);
    if (!record) throw new Error('Không tìm thấy đơn.');
    const order = record.value;
    const calendarId = PropertiesService.getScriptProperties().getProperty('MONMEN_CALENDAR_' + order.slot.roomId);
    const slot = { calendar: calendarId && CalendarApp.getCalendarById(calendarId) };
    if (!slot.calendar) throw new Error('Không tìm thấy lịch phòng để hủy.');
    // Hủy cả sự kiện có thể đã được tạo trước một lần lỗi ghi Sheet.
    if (slot.calendar) {
      const response = monmenCalendarRequest_(slot, id.toLowerCase(), 'delete');
      if (![204, 404, 410].includes(response.getResponseCode())) throw new Error('Chưa xóa được lịch.');
    }
    order.status = 'cancelled';
    order.reason = 'Chủ homestay hủy đơn. Khoản cọc cần được đối chiếu riêng.';
    monmenSaveOrder_(book, record);
    PropertiesService.getScriptProperties().deleteProperty('MONMEN_CANCEL_ORDER');
  } finally {
    lock.releaseLock();
  }
}
