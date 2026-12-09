(function () {
    'use strict';
    const monthInput = document.querySelector('#booking-month');
    const status = document.querySelector('#booking-calendar-status');
    const refreshButton = document.querySelector('#booking-calendar-refresh');
    const timeFields = [checkInHour,checkInMinute,checkOutHour,checkOutMinute];
    const dateFields = [dateInput,checkoutDateInput];
    const params = new URLSearchParams(window.location.search);
    let pending = Object.fromEntries(params);
    let free = [];
    let range;
    let version = 0;
    let loading = false;
    const localDate = new Intl.DateTimeFormat('vi-VN',{timeZone:VIETNAM_TIME_ZONE,weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'});
    const iso = time => new Date(time+25200000).toISOString().slice(0,10);
    const clock = time => new Date(time+25200000).toISOString().slice(11,16);
    monthInput.value = /^\d{4}-\d{2}-\d{2}$/.test(pending.dateIso || '') ? pending.dateIso.slice(0,7) : getLocalTodayIso().slice(0,7);
    monthInput.min = getLocalTodayIso().slice(0,7);
    if (/^\d+$/.test(pending.guests || '')) guestsSelect.value = pending.guests;

    function replaceDates(field,dates,label) {
        const selected = field.value;
        field.replaceChildren(new Option(label,''));
        for (const day of dates) field.add(new Option(localDate.format(Date.parse(day+'T12:00:00+07:00')),day));
        field.value = dates.includes(selected) ? selected : '';
        field.disabled = !dates.length;
    }
    function filterTimes(hour,minute,times) {
        const allowed = new Set(times.map(clock));
        const hours = new Set([...allowed].map(time=>time.slice(0,2)));
        for (const option of hour.options) if (option.value) option.disabled = !hours.has(option.value);
        if (!hours.has(hour.value)) hour.value = '';
        for (const option of minute.options) if (option.value) option.disabled = !allowed.has(hour.value+':'+option.value);
        if (!allowed.has(hour.value+':'+minute.value)) minute.value = '';
        hour.disabled = !hours.size;
        minute.disabled = !hour.value;
    }
    function sync() {
        if (activeOrder || bookingInProgress) return;
        const now = Math.ceil((Date.now()+serverOffset)/300000)*300000;
        const current = free.map(window=>({ ...window,start:Math.max(window.start,now) }));
        if (loading || !range) {
            [...dateFields,...timeFields].forEach(field=>{ field.disabled=true; });
            return;
        }
        const days = [];
        for (let day=range.from;day<range.until;day+=86400000) {
            const date = iso(day);
            if (date.slice(0,7) === monthInput.value && MonMenAvailability.startTimes(current,date).length) days.push(date);
        }
        replaceDates(dateInput,days,'Chọn ngày còn phòng');
        filterTimes(checkInHour,checkInMinute,MonMenAvailability.startTimes(current,dateInput.value));
        const start = Date.parse(dateInput.value+'T'+selectedTime(checkInHour,checkInMinute)+':00+07:00');
        const checkoutDays = [];
        if (Number.isFinite(start)) {
            for (let day=MonMenAvailability.midnight(start);day<range.until;day+=86400000) {
                const date = iso(day);
                if (MonMenAvailability.endTimes(current,start,date).length) checkoutDays.push(date);
            }
        }
        replaceDates(checkoutDateInput,checkoutDays,'Chọn ngày trả');
        filterTimes(checkOutHour,checkOutMinute,MonMenAvailability.endTimes(current,start,checkoutDateInput.value));
        status.textContent = days.length ? 'Chọn ngày và giờ trong các khung còn trống.' : 'Tháng này đã hết khung giờ phù hợp. Bạn có thể chọn tháng khác.';
    }
    async function refresh() {
        if (activeOrder || bookingInProgress) return;
        const key = ++version;
        free = [];
        range = undefined;
        availabilityVersion++;
        window.clearTimeout(availabilityTimer);
        currentQuote = undefined;
        quoteCard.hidden = true;
        if (!branchSelect.value || !roomSelect.value) {
            sync();
            status.textContent = 'Chọn phòng để xem ngày và giờ còn trống.';
            return;
        }
        if (!/^\d{4}-\d{2}$/.test(monthInput.value)) {
            sync();
            return;
        }
        loading = true;
        sync();
        refreshButton.disabled = true;
        status.textContent = 'Đang tải lịch trống…';
        try {
            const result = await readCalendarStatus('schedule',{ branchKey:branchSelect.value,roomId:roomSelect.value,fromDate:monthInput.value+'-01',days:62 });
            if (key !== version || activeOrder) return;
            if (result.code !== 'schedule' || !Array.isArray(result.windows)) throw new Error('schedule');
            range = { from:result.from,until:result.until };
            free = result.windows;
            if (Number.isFinite(result.serverNow)) serverOffset = result.serverNow-Date.now();
            loading = false;
            sync();
            if (pending.dateIso) {
                dateInput.value = pending.dateIso;
                sync();
                [checkInHour.value,checkInMinute.value] = (pending.checkInTime || '').split(':');
                sync();
                checkoutDateInput.value = pending.checkOutDateIso || '';
                sync();
                [checkOutHour.value,checkOutMinute.value] = (pending.checkOutTime || '').split(':');
                pending = {};
                sync();
            }
            scheduleAvailabilityCheck();
        } catch {
            if (key !== version) return;
            loading = false;
            status.textContent = 'Chưa tải được lịch. Bấm Cập nhật lịch trống để thử lại.';
        } finally {
            if (key === version) refreshButton.disabled = false;
        }
    }
    for (const field of [branchSelect,roomSelect,monthInput]) field.addEventListener('change',()=>{
        dateFields.forEach(input=>{ input.value=''; });
        timeFields.forEach(input=>{ input.value=''; });
        refresh();
    });
    for (const field of [...dateFields,...timeFields]) field.addEventListener('change',()=>{ sync(); scheduleAvailabilityCheck(); });
    refreshButton.addEventListener('click',refresh);
    document.addEventListener('visibilitychange',()=>{ if (!document.hidden) refresh(); });
    window.MonMenBookingCalendar = { refresh,sync };
    refresh();
})();
