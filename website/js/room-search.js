'use strict';
const searchForm = document.querySelector('#room-search');
const searchStatus = document.querySelector('#search-status');
const searchSubmit = document.querySelector('#search-submit');
const searchClear = document.querySelector('#search-clear');
const searchFields = ['search-date','search-time-hour','search-time-minute','search-end-date','search-end-time-hour','search-end-time-minute','search-guests'].map(id=>document.getElementById(id));
const searchClock = (hour, minute) => hour && minute ? `${hour}:${minute}` : '';
const allowedSearchTime = time => /^(?:[01]\d|2[0-3]):(?:00|30)$/.test(time);
let roomSearchVersion = 0;
const todayParts = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts();
const todayFields = Object.fromEntries(todayParts.map(part=>[part.type,part.value]));
searchFields[0].min = `${todayFields.year}-${todayFields.month}-${todayFields.day}`;
searchFields[3].min = searchFields[0].min;

function clearRoomSearch() {
    roomSearchVersion++;
    state.availability = null;
    state.searchSlot = null;
    searchClear.hidden = true;
    searchStatus.textContent = '';
    searchSubmit.disabled = false;
    renderRooms();
}
searchClear.addEventListener('click',()=>{ searchForm.reset(); clearRoomSearch(); });
searchForm.addEventListener('input',()=>{
    clearRoomSearch();
    searchFields[3].min = searchFields[0].value || searchFields[0].min;
});
searchForm.addEventListener('submit',async event=>{
    event.preventDefault();
    const [date,hour,minute,endDate,endHour,endMinute,guests] = searchFields.map(field=>field.value);
    const time = searchClock(hour, minute);
    const endTime = searchClock(endHour, endMinute);
    const start = Date.parse(date+'T'+time+':00+07:00');
    const end = Date.parse(endDate+'T'+endTime+':00+07:00');
    if (!allowedSearchTime(time) || !allowedSearchTime(endTime) ||
        !Number.isFinite(start) || !Number.isFinite(end) || start<Date.now() ||
        end-start<7200000 || start%1800000 || end%1800000) {
        searchStatus.textContent = 'Chọn giờ 00–23, phút 00 hoặc 30; khung giờ tương lai và tối thiểu 2 tiếng.';
        return;
    }
    const version = ++roomSearchVersion;
    const slot = { dateIso:date,checkInTime:time,checkOutDateIso:endDate,checkOutTime:endTime,guests:Number(guests) };
    searchSubmit.disabled = true;
    searchStatus.textContent = 'Đang kiểm tra lịch các phòng…';
    try {
        const response = await fetch('/.netlify/functions/monmen',{
            method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'search',data:slot}),
            cache:'no-store',signal:AbortSignal.timeout(35000)
        });
        const result = await response.json();
        if (version !== roomSearchVersion) return;
        if (!response.ok || result.code !== 'rooms') throw new Error('availability');
        const available = result.rooms.filter(room=>room.code==='available');
        state.availability = new Map(available.map(room=>[room.roomId,room.quote]));
        state.searchSlot = slot;
        searchClear.hidden = false;
        renderRooms();
        const missing = result.rooms.some(room=>['calendar_unavailable','server_error'].includes(room.code));
        searchStatus.textContent = `${available.length} phòng còn trống trong khung giờ đã chọn.`+
            (missing ? ' Một số lịch chưa kết nối được, bạn có thể thử lại.' : '');
    } catch {
        if (version !== roomSearchVersion) return;
        state.availability = new Map();
        searchClear.hidden = false;
        renderRooms();
        searchStatus.textContent = 'Chưa kiểm tra được lịch. Vui lòng bấm tìm lại.';
    } finally {
        if (version === roomSearchVersion) searchSubmit.disabled = false;
    }
});
