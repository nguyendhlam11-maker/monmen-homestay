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
