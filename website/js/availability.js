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
