'use strict';

/**
 * =========================================================
 * MONMEN HOMESTAY - BOOKING.JS
 * =========================================================
 * Chức năng:
 * - Chọn cơ sở / phòng.
 * - Tự điền cơ sở + phòng nếu đi từ popup Xem chi tiết.
 * - Kiểm tra ngày/giờ nhận phòng, ngày/giờ trả phòng, họ tên, SĐT, email.
 * - Bắt buộc 2 ảnh CCCD: mặt trước + mặt sau.
 * - Bắt buộc khách đồng ý cung cấp CCCD để xác minh booking.
 * - Kiểm tra giờ trống và giữ lịch từng phòng qua Google Apps Script.
 * - Chuyển thông tin và 2 ảnh CCCD tới luồng email hiện có.
 * - Hiện nội dung đặt phòng, nút sao chép và link Zalo.
 */

const BOOKING_ROOMS = {
    'dai-nghia': {
        branchName: '166 Trần Đại Nghĩa',
        rooms: [
            {
                value: 'clause',
                label: 'No.201 Clause Room — Premium'
            },
            {
                value: 'vinyl',
                label: 'No.301 Vinyl Room — Standard'
            }
        ]
    },

    'binh-khiem': {
        // Hien/an va tam khoa duoc dieu khien tai site-config.js.
        unavailable: false,
        branchName: '35 Nguyễn Bỉnh Khiêm',
        rooms: [
            {
                value: 'dreamy',
                label: 'No.301 Dreamy Room — Suite'
            },
            {
                value: 'refined',
                label: 'No.401 Refined Room — Suite'
            },
            {
                value: 'playful',
                label: 'No.301 Playful Room — Superior'
            },
            {
                value: 'thoughtful',
                label: 'No.401 Thoughtful Room — Superior'
            }
        ]
    }
};

BOOKING_ROOMS['cau-giay'] = {
    branchName: '43 Doãn Kế Thiện, Cầu Giấy',
    rooms: [
        { value: 'cau-giay-401', label: 'No.401 Midori Room — Premium' },
        { value: 'cau-giay-402', label: 'No.402 Sherry Room — Superior' },
        { value: 'cau-giay-501', label: 'No.501 Bourbon Room — Premium' },
        { value: 'cau-giay-502', label: 'No.502 Spritez Room — Superior' },
        { value: 'cau-giay-601', label: 'No.601 Arcade Group Room — Full-size Suite' },
        { value: 'cau-giay-701', label: 'No.701 Sunset Room — Deluxe' }
    ]
};


BOOKING_ROOMS['hoan-kiem'] = {
    branchName: '55 Hai Bà Trưng, Hoàn Kiếm',
    rooms: [
        { value: 'hoan-kiem-303', label: 'No.303 Bali Room — Suite' },
        { value: 'hoan-kiem-403', label: 'No.403 HoiAn Room — Suite' }
    ]
};

// Cung cau hinh voi trang chu. Giu du lieu phong va muc option de co the mo lai.
const BOOKING_HIDDEN_BRANCHES = new Set(window.MONMEN_SITE_CONFIG?.hiddenBranches || []);
const BOOKING_PAUSED_BRANCHES = new Set(window.MONMEN_SITE_CONFIG?.pausedBranches || []);
Object.entries(BOOKING_ROOMS).forEach(([key, branch]) => {
    branch.unavailable = Boolean(branch.unavailable) ||
        BOOKING_HIDDEN_BRANCHES.has(key) || BOOKING_PAUSED_BRANCHES.has(key);
});

/**
 * Số Zalo nhận yêu cầu đặt phòng.
 */
const BOOKING_ZALO_PHONE = '0362131920';

// Mọi thao tác đi qua máy chủ Netlify. Khóa SePay và Apps Script không nằm ở trình duyệt.
const BOOKING_API = '/.netlify/functions/monmen';

/**
 * Giới hạn dung lượng mỗi ảnh CCCD.
 */
const MAX_ID_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
const MIN_BOOKING_MINUTES = 120;
const BOOKING_MINUTE_STEP = 30;
const VIETNAM_TIME_ZONE = 'Asia/Ho_Chi_Minh';
const vietnamDateTime = new Intl.DateTimeFormat('vi-VN', {
    timeZone: VIETNAM_TIME_ZONE, dateStyle: 'short', timeStyle: 'short'
});

const bookingForm = document.querySelector('#booking-form');
const branchSelect = document.querySelector('#booking-branch');
const roomSelect = document.querySelector('#booking-room');
const dateInput = document.querySelector('#booking-date');
const checkoutDateInput = document.querySelector('#booking-checkout-date');
const checkInHour = document.querySelector('#booking-time-hour');
const checkInMinute = document.querySelector('#booking-time-minute');
const checkOutHour = document.querySelector('#booking-checkout-time-hour');
const checkOutMinute = document.querySelector('#booking-checkout-time-minute');
const nameInput = document.querySelector('#booking-name');
const phoneInput = document.querySelector('#booking-phone');
const emailInput = document.querySelector('#booking-email');
const noteInput = document.querySelector('#booking-note');
const idFrontInput = document.querySelector('#booking-id-front');
const idBackInput = document.querySelector('#booking-id-back');
const privacyConsent = document.querySelector('#booking-privacy-consent');
const bookingStatus = document.querySelector('#booking-status');
const availabilityStatus = document.querySelector('#booking-availability');
const quoteCard = document.querySelector('#booking-quote');
const priceContact = document.querySelector('#booking-price-contact');
const guestsField = document.querySelector('#booking-guests-field');
const guestsSelect = document.querySelector('#booking-guests');
const bookingHandoff = document.querySelector('#booking-handoff');
const bookingHandoffMessage = document.querySelector('#booking-handoff-message');
const copyHandoffButton = document.querySelector('#booking-copy-message');
const openZaloLink = document.querySelector('#booking-open-zalo');
let availabilityVersion = 0;
let availabilityTimer;
let currentQuote;
let bookingInProgress = false;
let submittedRequest;
const submitButton = bookingForm?.querySelector('.booking-submit-button');

/**
 * Báo lỗi sớm nếu booking.html chưa được thêm đủ các field cần thiết.
 */
const requiredElements = {
    bookingForm,
    branchSelect,
    roomSelect,
    dateInput,
    checkoutDateInput,
    checkInHour,
    checkInMinute,
    checkOutHour,
    checkOutMinute,
    nameInput,
    phoneInput,
    emailInput,
    noteInput,
    idFrontInput,
    idBackInput,
    privacyConsent,
    bookingStatus,
    submitButton
};

Object.entries(requiredElements).forEach(([name, element]) => {
    if (!element) {
        console.error(`[MonMen booking] Thiếu element: ${name}`);
    }
});

function getLocalTodayIso() {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: VIETNAM_TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts();
    const fields = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${fields.year}-${fields.month}-${fields.day}`;
}

function addTimeOptions(select, limit, step) {
    for (let value = 0; value < limit; value += step) {
        const label = String(value).padStart(2, '0');
        select.add(new Option(label, label));
    }
}

function selectedTime(hour, minute) {
    return hour.value && minute.value ? `${hour.value}:${minute.value}` : '';
}

function getBookingSlot() {
    return {
        branchKey: branchSelect.value,
        roomId: roomSelect.value,
        dateIso: dateInput.value,
        checkInTime: selectedTime(checkInHour, checkInMinute),
        checkOutDateIso: checkoutDateInput.value,
        checkOutTime: selectedTime(checkOutHour, checkOutMinute),
        guests: Number(guestsSelect.value || 2)
    };
}

function getSlotError(slot) {
    const start = Date.parse(`${slot.dateIso}T${slot.checkInTime}:00+07:00`);
    const end = Date.parse(`${slot.checkOutDateIso}T${slot.checkOutTime}:00+07:00`);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < Date.now()) {
        return 'invalid_time';
    }
    if (end - start < MIN_BOOKING_MINUTES * 60000) return 'minimum_stay';
    const step = BOOKING_MINUTE_STEP * 60000;
    return start % step || end % step ? 'invalid_time_step' : '';
}

function syncCheckoutDateMinimum() {
    const minimumDate = dateInput.value || getLocalTodayIso();
    checkoutDateInput.min = minimumDate;
    if (checkoutDateInput.value && checkoutDateInput.value < minimumDate) {
        checkoutDateInput.value = '';
    }
}

/**
 * Cập nhật danh sách phòng khi khách chọn cơ sở.
 */
function updateRoomOptions() {
    if (!branchSelect || !roomSelect) return;

    const branchKey = branchSelect.value;
    const branch = BOOKING_ROOMS[branchKey];

    roomSelect.innerHTML = '';

    if (!branch || branch.unavailable) {
        roomSelect.disabled = true;
        roomSelect.innerHTML = `
            <option value="">
                ${branch?.unavailable ? 'Cơ sở này đang tạm ngừng đặt phòng' : 'Vui lòng chọn cơ sở trước'}
            </option>
        `;
        return;
    }

    roomSelect.disabled = false;

    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Chọn phòng';
    roomSelect.appendChild(defaultOption);

    branch.rooms.forEach((room) => {
        const option = document.createElement('option');
        option.value = room.value;
        option.textContent = room.label;
        roomSelect.appendChild(option);
    });
}

/**
 * Nếu khách đi từ popup phòng:
 * booking.html?branch=dai-nghia&room=clause
 *
 * thì tự chọn đúng cơ sở và đúng phòng.
 */
function applyBookingFromUrl() {
    if (!branchSelect || !roomSelect) return;

    const params = new URLSearchParams(window.location.search);
    const branchKey = params.get('branch');
    const roomId = params.get('room');

    if (!Object.hasOwn(BOOKING_ROOMS, branchKey)) {
        return;
    }
    if (BOOKING_ROOMS[branchKey].unavailable) {
        showBookingStatus('Cơ sở này hiện không nhận đặt phòng qua website. Vui lòng chọn cơ sở khác.', 'error');
        return;
    }

    branchSelect.value = branchKey;
    updateRoomOptions();

    const roomExists = BOOKING_ROOMS[branchKey].rooms.some(
        (room) => room.value === roomId
    );

    if (roomId && roomExists) {
        roomSelect.value = roomId;
    }
}

/**
 * Chuẩn hóa số điện thoại để kiểm tra.
 */
function normalizePhone(phone) {
    return String(phone || '').replace(/\D/g, '');
}

/**
 * Hiển thị lỗi dưới từng trường.
 */
function showFieldError(field, message) {
    if (!field) return;

    const fieldWrapper = field.closest('.booking-field');
    const errorElement = fieldWrapper?.querySelector('.field-error');

    field.classList.add('has-error');

    if (errorElement) {
        errorElement.textContent = message;
    }
}

/**
 * Xóa lỗi của trường.
 */
function clearFieldError(field) {
    if (!field) return;

    const fieldWrapper = field.closest('.booking-field');
    const errorElement = fieldWrapper?.querySelector('.field-error');

    field.classList.remove('has-error');

    if (errorElement) {
        errorElement.textContent = '';
    }
}

/**
 * Kiểm tra file có phải hình ảnh không.
 */
function isImageFile(file) {
    return Boolean(file?.type?.startsWith('image/'));
}

/**
 * Kiểm tra toàn bộ form.
 */
function validateBookingForm() {
    let isValid = true;

    [
        branchSelect,
        roomSelect,
        dateInput,
        checkoutDateInput,
        checkInHour,
        checkInMinute,
        checkOutHour,
        checkOutMinute,
        nameInput,
        phoneInput,
        emailInput,
        idFrontInput,
        idBackInput,
        privacyConsent
    ].forEach(clearFieldError);

    if (!Object.hasOwn(BOOKING_ROOMS, branchSelect.value) || BOOKING_ROOMS[branchSelect.value].unavailable) {
        showFieldError(branchSelect, 'Vui lòng chọn cơ sở đang nhận đặt phòng.');
        isValid = false;
    }

    if (!roomSelect?.value || !BOOKING_ROOMS[branchSelect?.value]?.rooms.some(room => room.value === roomSelect.value)) {
        showFieldError(roomSelect, 'Vui lòng chọn phòng.');
        isValid = false;
    }

    if (!dateInput?.value) {
        showFieldError(dateInput, 'Vui lòng chọn ngày nhận phòng.');
        isValid = false;
    } else if (dateInput.min && dateInput.value < dateInput.min) {
        showFieldError(
            dateInput,
            'Ngày nhận phòng không được ở trong quá khứ.'
        );
        isValid = false;
    }

    const slot = getBookingSlot();
    if (!slot.checkInTime) {
        showFieldError(checkInHour.value ? checkInMinute : checkInHour, 'Vui lòng chọn giờ và phút nhận phòng.');
        isValid = false;
    }

    if (!checkoutDateInput?.value) {
        showFieldError(
            checkoutDateInput,
            'Vui lòng chọn ngày trả phòng.'
        );
        isValid = false;
    } else if (
        dateInput?.value &&
        checkoutDateInput.value < dateInput.value
    ) {
        showFieldError(
            checkoutDateInput,
            'Ngày trả phòng không được trước ngày nhận phòng.'
        );
        isValid = false;
    }

    if (!slot.checkOutTime) {
        showFieldError(checkOutHour.value ? checkOutMinute : checkOutHour, 'Vui lòng chọn giờ và phút trả phòng.');
        isValid = false;
    }

    if (slot.dateIso && slot.checkInTime && slot.checkOutDateIso &&
        slot.checkOutTime && slot.checkOutDateIso >= slot.dateIso) {
        const slotError = getSlotError(slot);
        if (slotError) {
            showFieldError(slotError === 'invalid_time' ? checkInHour : checkOutHour,
                bookingResultMessage({ code: slotError }));
            isValid = false;
        }
    }

    if ((nameInput?.value.trim().length || 0) < 2) {
        showFieldError(nameInput, 'Vui lòng nhập họ và tên.');
        isValid = false;
    }

    const normalizedPhone = normalizePhone(phoneInput?.value);

    if (
        normalizedPhone.length < 9 ||
        normalizedPhone.length > 11
    ) {
        showFieldError(
            phoneInput,
            'Số điện thoại chưa đúng định dạng.'
        );
        isValid = false;
    }

    const emailValue =
        emailInput.value.trim();

    const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(emailValue)) {
        showFieldError(
            emailInput,
            'Vui lòng nhập địa chỉ email hợp lệ.'
        );

        isValid = false;
    }

    const frontFile = idFrontInput?.files?.[0];
    const backFile = idBackInput?.files?.[0];

    if (!frontFile) {
        showFieldError(
            idFrontInput,
            'Vui lòng tải ảnh mặt trước CCCD.'
        );
        isValid = false;
    } else if (!isImageFile(frontFile)) {
        showFieldError(
            idFrontInput,
            'File mặt trước phải là hình ảnh.'
        );
        isValid = false;
    } else if (frontFile.size > MAX_ID_IMAGE_SIZE) {
        showFieldError(
            idFrontInput,
            'Ảnh mặt trước không được vượt quá 5 MB.'
        );
        isValid = false;
    }

    if (!backFile) {
        showFieldError(
            idBackInput,
            'Vui lòng tải ảnh mặt sau CCCD.'
        );
        isValid = false;
    } else if (!isImageFile(backFile)) {
        showFieldError(
            idBackInput,
            'File mặt sau phải là hình ảnh.'
        );
        isValid = false;
    } else if (backFile.size > MAX_ID_IMAGE_SIZE) {
        showFieldError(
            idBackInput,
            'Ảnh mặt sau không được vượt quá 5 MB.'
        );
        isValid = false;
    }

    if (!privacyConsent?.checked) {
        showFieldError(
            privacyConsent,
            'Vui lòng xác nhận đồng ý cung cấp CCCD để xác minh đặt phòng.'
        );
        isValid = false;
    }

    return isValid;
}

/**
 * Định dạng ngày theo kiểu Việt Nam.
 */
function formatVietnameseDate(dateValue) {
    if (!dateValue) {
        return '';
    }

    const date = new Date(`${dateValue}T00:00:00`);

    return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    }).format(date);
}

/**
 * Lấy tên phòng đang chọn.
 */
function getSelectedRoomName() {
    if (!roomSelect) return '';

    const selectedOption = roomSelect.options[roomSelect.selectedIndex];
    return selectedOption?.textContent.trim() || '';
}

/**
 * Tạo nội dung text để khách gửi Zalo.
 * Ảnh CCCD KHÔNG đưa vào Zalo và KHÔNG lưu localStorage.
 */
function createBookingMessage(slot, requestId) {
    const branch = BOOKING_ROOMS[slot.branchKey];

    const customerName = nameInput.value.trim();
    const customerPhone = phoneInput.value.trim();
    const customerEmail = emailInput.value.trim();
    const note = noteInput.value.trim();

    const messageLines = [
        'YÊU CẦU ĐẶT PHÒNG — MONMEN HOMESTAY',
        `Mã yêu cầu: ${requestId}`,
        '',
        `Cơ sở: ${branch.branchName}`,
        `Phòng: ${getSelectedRoomName()}`,
        `Ngày nhận phòng: ${formatVietnameseDate(slot.dateIso)}`,
        `Giờ nhận phòng: ${slot.checkInTime}`,
        `Ngày trả phòng: ${formatVietnameseDate(slot.checkOutDateIso)}`,
        `Giờ trả phòng: ${slot.checkOutTime}`,
        `Người đặt: ${customerName}`,
        `Số điện thoại: ${customerPhone}`,
        `Email: ${customerEmail}`,
        `CCCD: Đã cung cấp đầy đủ mặt trước và mặt sau`
    ];

    if (note) {
        messageLines.push(`Ghi chú: ${note}`);
    }

    messageLines.push(
        '',
        'Nhờ MonMen xác nhận yêu cầu đặt phòng giúp mình.'
    );

    return messageLines.join('\n');
}

/**
 * Sao chép nội dung Zalo.
 */
async function copyBookingMessage(message) {
    try {
        if (
            navigator.clipboard &&
            window.isSecureContext
        ) {
            await navigator.clipboard.writeText(message);
            return true;
        }
    } catch (error) {
        console.warn('Clipboard API không hoạt động:', error);
    }

    const temporaryTextarea = document.createElement('textarea');

    temporaryTextarea.value = message;
    temporaryTextarea.setAttribute('readonly', '');
    temporaryTextarea.style.position = 'fixed';
    temporaryTextarea.style.opacity = '0';
    temporaryTextarea.style.pointerEvents = 'none';

    document.body.appendChild(temporaryTextarea);

    temporaryTextarea.select();
    temporaryTextarea.setSelectionRange(
        0,
        temporaryTextarea.value.length
    );

    let copied = false;

    try {
        copied = document.execCommand('copy');
    } catch (error) {
        console.warn('Không thể sao chép:', error);
    }

    temporaryTextarea.remove();
    return copied;
}

/**
 * Đọc ảnh thành Data URL Base64 để chuyển tới Apps Script.
 */
async function fileToDataUrl(file) {
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        for (const quality of [0.88, 0.76, 0.64]) {
            const data = canvas.toDataURL('image/jpeg', quality);
            if (data.length < 1400000) return data;
        }
        throw new Error('Ảnh còn quá lớn. Vui lòng chọn ảnh chụp CCCD nhỏ hơn.');
    } finally { URL.revokeObjectURL(url); }
}

/**
 * Tạo payload gửi tới Google Apps Script.
 */
async function createEmailPayload(slot, requestId) {
    const branch = BOOKING_ROOMS[slot.branchKey];
    const frontFile = idFrontInput.files[0];
    const backFile = idBackInput.files[0];
    const payload = {
        ...slot,
        website: document.querySelector('#booking-website').value,
        requestId,
        branchName: branch.branchName,

        roomName: getSelectedRoomName(),

        date: formatVietnameseDate(slot.dateIso),
        checkOutDate: formatVietnameseDate(slot.checkOutDateIso),
        privacyConsent: privacyConsent.checked,
        customerName: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        customerEmail: emailInput.value.trim(),
        note: noteInput.value.trim(),
        submittedAt: new Date().toISOString()
    };

    const [frontData, backData] = await Promise.all([
        fileToDataUrl(frontFile),
        fileToDataUrl(backFile)
    ]);
    payload.idFront = { name: 'cccd-mat-truoc.jpg', type: 'image/jpeg', data: frontData };
    payload.idBack = { name: 'cccd-mat-sau.jpg', type: 'image/jpeg', data: backData };
    return payload;
}

function randomBookingId() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)),
        byte => byte.toString(16).padStart(2, '0')).join('');
}

async function readCalendarStatus(action, data) {
    const response = await fetch(BOOKING_API, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, data }), cache: 'no-store',
        signal: AbortSignal.timeout(35000)
    });
    const result = await response.json();
    if (!response.ok && result.code === 'service_unavailable') throw new Error('Kết nối tạm gián đoạn.');
    return result;
}

function bookingResultMessage(result) {
    const messages = {
        available: 'Khung giờ hiện còn trống. Phòng được xác nhận khi hệ thống nhận đủ tiền thanh toán.',
        busy: 'Phòng đã có lịch đặt hoặc đang chừa giờ dọn phòng.',
        minimum_stay: 'Thời gian sử dụng phòng tối thiểu là 2 giờ.',
        invalid_time_step: 'Chỉ được chọn phút 00 hoặc 30.',
        invalid_time: 'Vui lòng chọn giờ nhận phòng từ thời điểm hiện tại, theo giờ Việt Nam.',
        room_closed: 'Phòng này hiện tạm ngừng nhận đặt.',
        invalid_details: 'Vui lòng kiểm tra thông tin khách và hai ảnh CCCD.',
        rate_limited: 'Bạn đã gửi nhiều yêu cầu. Vui lòng đợi hoặc liên hệ MonMen qua Zalo.',
        request_conflict: 'Yêu cầu này đã có thông tin khác. Vui lòng tải lại trang.',
        images_too_large: 'Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn.',
        cannot_cancel: 'Đơn đã có thanh toán hoặc đang xác nhận. Hãy liên hệ MonMen để đổi thông tin.',
        service_unavailable: 'Chưa kết nối được hệ thống. Vui lòng thử lại.',
        retry: 'Hệ thống đang xử lý yêu cầu khác. Vui lòng thử lại.',
        pending: 'Chưa xác nhận được kết quả giữ lịch. Bạn có thể bấm gửi lại với cùng khung giờ.',
        calendar_unavailable: 'Chưa kết nối được lịch đặt phòng. Vui lòng thử lại hoặc liên hệ MonMen.'
    };
    if (result.code === 'minimum_priced_stay') return `Phòng này có combo từ ${result.hours} giờ. Vui lòng chọn lại giờ trả phòng.`;
    if (result.code === 'price_unavailable') return 'Khung giờ này cần báo giá riêng. Hãy chọn khung giờ theo bảng giá hoặc nhắn MonMen qua Zalo.';
    if (result.code === 'guest_count_required') return 'Vui lòng nhập số khách hợp lệ.';
    if (result.code === 'slot_unavailable') return 'Khung giờ không còn phù hợp. Vui lòng cập nhật lịch trống và chọn lại.';
    if (result.code === 'stay_too_long') return 'Vui lòng liên hệ MonMen cho thời gian ở trên một năm.';
    if (result.code === 'price_changed') return 'Giá phòng đã thay đổi. Vui lòng xem lại số tiền trước khi gửi yêu cầu.';
    if (result.code === 'quote_unavailable') return 'Chưa lấy được giá phòng. Vui lòng thử lại hoặc liên hệ MonMen qua Zalo.';
    if (result.code === 'busy' && Number.isFinite(result.blockedUntil)) {
        return `${messages.busy} Khung giờ bị vướng kết thúc lúc ${vietnamDateTime.format(result.blockedUntil)}. Vui lòng chọn lại giờ.`;
    }
    return messages[result.code] || messages.calendar_unavailable;
}

function scheduleAvailabilityCheck() {
    const version = ++availabilityVersion;
    window.clearTimeout(availabilityTimer);
    const slot = getBookingSlot();
    guestsField.hidden = false;
    guestsSelect.required = true;
    currentQuote = undefined;
    quoteCard.hidden = true;
    priceContact.hidden = true;
    const ready = Object.values(slot).every(Boolean);
    availabilityStatus.textContent = '';
    availabilityStatus.hidden = !ready;
    if (!ready) return;

    const error = getSlotError(slot);
    if (error) {
        availabilityStatus.textContent = bookingResultMessage({ code: error });
        return;
    }

    availabilityStatus.textContent = 'Đang kiểm tra lịch và giá phòng…';
    availabilityTimer = window.setTimeout(async () => {
        let result;
        try {
            result = await readCalendarStatus('availability', slot);
        } catch {
            result = { code: 'calendar_unavailable' };
        }
        if (version !== availabilityVersion || activeOrder) return;
        if (result.code === 'available') {
            const quote = result.quote;
            if (quote && Number.isSafeInteger(quote.total) && quote.total > 0 &&
                quote.paymentPercent === 100 && quote.deposit === quote.total && quote.balance === 0) {
                currentQuote = { slotKey: JSON.stringify(slot), total: quote.total, paymentPercent:quote.paymentPercent };
                document.querySelector('#booking-quote-package').textContent =
                    `${quote.packageName} · ${quote.guests || slot.guests} khách` +
                    (quote.promotion ? ' · Ưu đãi qua đêm thứ Hai' : '') +
                    (quote.discount ? ` · Giảm dài ngày ${quote.discount}%` : '');
                document.querySelector('#booking-quote-total').textContent = money(quote.total);
                document.querySelector('#booking-quote-deposit').textContent = money(quote.deposit);
                document.querySelector('#booking-quote-balance').textContent = money(quote.balance);
                quoteCard.hidden = false;
            } else {
                result = { code: 'quote_unavailable' };
            }
        }
        priceContact.hidden = result.code !== 'price_unavailable';
        availabilityStatus.textContent = bookingResultMessage(result);
    }, 350);
}

/**
 * Hiển thị trạng thái.
 */
function showBookingStatus(message, type = 'success') {
    if (!bookingStatus) return;

    bookingStatus.hidden = false;
    bookingStatus.dataset.type = type;
    bookingStatus.textContent = message;
}

/**
 * Khóa / mở nút submit.
 */
function setSubmitting(isSubmitting) {
    if (!submitButton) return;

    submitButton.disabled = isSubmitting;
    submitButton.textContent = isSubmitting
        ? 'Đang tạo yêu cầu…'
        : 'Gửi yêu cầu đặt phòng';
}

const paymentCard = document.querySelector('#booking-payment');
const paymentQr = document.querySelector('#payment-qr');
const paymentState = document.querySelector('#payment-state');
const paymentRefresh = document.querySelector('#payment-refresh');
const paymentNew = document.querySelector('#payment-new');
const paymentClock = document.querySelector('#payment-clock');
const money = value => new Intl.NumberFormat('vi-VN').format(value) + ' ₫';
let activeOrder;
let activeToken = '';
let originalMessage = '';
let pollingTimer;
let clockTimer;
let polling = false;
let serverOffset = 0;

function lockBookingFields(locked) {
    bookingForm.querySelectorAll('.booking-fields input, .booking-fields select, .booking-fields textarea')
        .forEach(field => { field.disabled = locked; });
    if (!locked && !branchSelect.value) roomSelect.disabled = true;
    guestsSelect.disabled = locked || guestsField.hidden;
    submitButton.hidden = locked;
}
function rememberOrder() {
    try {
        sessionStorage.setItem('monmenPayment', JSON.stringify({ orderId: activeOrder.orderId, token: activeToken }));
    } catch { /* Trình duyệt có thể tắt lưu phiên. */ }
}
function orderMessage(order) {
    return [
        'YÊU CẦU ĐẶT PHÒNG — MONMEN HOMESTAY', `Mã yêu cầu: ${order.orderId}`,
        `Phòng: ${order.roomLabel}`,
        `Nhận phòng: ${formatVietnameseDate(order.slot.dateIso)} ${order.slot.checkInTime}`,
        `Trả phòng: ${formatVietnameseDate(order.slot.checkOutDateIso)} ${order.slot.checkOutTime}`,
        'Nhờ MonMen hỗ trợ yêu cầu đặt phòng giúp mình.'
    ].join('\n');
}
function paymentLabel(order) {
    if (order.quote?.paymentPercent === 100) {
        const labels = {
            waiting: `Chờ thanh toán ${money(order.amount)}`, partial:'Đã nhận một phần tiền thanh toán',
            confirming:'Đã nhận đủ tiền · Đang ghi lịch', confirmed:'Đã thanh toán · Phòng đã được xác nhận',
            expired:'Yêu cầu đã hết hạn thanh toán', review:'Đã nhận tiền · Cần MonMen kiểm tra', cancelled:'Yêu cầu đã hủy'
        };
        return labels[order.status] || 'Đang kiểm tra thanh toán';
    }
    const labels = {
        waiting: `Chờ cọc ${money(order.amount)}`, partial: 'Đã nhận một phần tiền cọc',
        confirming: 'Đã nhận cọc · Đang ghi lịch', confirmed: 'Đã cọc · Phòng đã được xác nhận',
        expired: 'Yêu cầu đã hết hạn thanh toán', review: 'Đã nhận tiền · Cần MonMen kiểm tra',
        cancelled: 'Yêu cầu đã hủy'
    };
    return labels[order.status] || 'Đang kiểm tra thanh toán';
}
function updatePaymentClock() {
    if (!activeOrder) return;
    const left = Math.max(0, activeOrder.expires - (Date.now() + serverOffset));
    const open = ['waiting', 'partial'].includes(activeOrder.status);
    const seconds = Math.ceil(left / 1000);
    paymentClock.textContent = open && left > 0
        ? `Vui lòng chuyển trong ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}.`
        : open || activeOrder.status === 'expired' ? 'Đã hết thời gian thanh toán. Nếu đã chuyển, bấm Kiểm tra thanh toán.' : '';
    paymentQr.hidden = !open || !activeOrder.qrUrl || left <= 0;
    document.querySelector('#payment-bank-details').hidden = !open || left <= 0;
}
function renderOrder(order) {
    activeOrder = order;
    if (Number.isFinite(order.serverNow)) serverOffset = order.serverNow - Date.now();
    paymentCard.hidden = false;
    paymentCard.dataset.state = order.status;
    paymentState.textContent = paymentLabel(order);
    document.querySelector('#payment-order-id').textContent = order.orderId;
    const guests = order.slot.guests ? ` · ${order.slot.guests} khách` : '';
    document.querySelector('#payment-summary').textContent = `${order.roomLabel}${guests} · ${formatVietnameseDate(order.slot.dateIso)} ${order.slot.checkInTime} → ${formatVietnameseDate(order.slot.checkOutDateIso)} ${order.slot.checkOutTime}`;
    const roomPrice = document.querySelector('#payment-room-price');
    roomPrice.hidden = !order.quote;
    roomPrice.textContent = order.quote ? `Tổng tiền phòng ${money(order.quote.total)} · Còn cần thanh toán ${money(Math.max(0,order.quote.total-order.received))}` : '';
    document.querySelector('#payment-amount').textContent = money(order.remaining);
    document.querySelector('#payment-received').textContent = `Số tiền theo đơn ${money(order.amount)} · Đã nhận ${money(order.received)}`;
    document.querySelector('#payment-account').textContent = `${order.bank} · ${order.account}`;
    document.querySelector('#payment-name').textContent = order.accountName;
    document.querySelector('#payment-transfer-code').textContent = order.orderId;
    if (order.qrUrl && paymentQr.getAttribute('src') !== order.qrUrl) paymentQr.src = order.qrUrl;
    const notice = order.status === 'confirmed'
        ? 'Lịch phòng đã được ghi nhận. Bạn có thể gửi tin nhắn Zalo cho MonMen.'
        : order.status === 'confirming'
            ? 'Tiền đã được ghi nhận. Bạn không cần chuyển thêm. Hệ thống đang hoàn tất lịch.'
            : order.status === 'review'
                ? (order.reason || 'Cần đối chiếu khoản chuyển.') + ' Vui lòng gửi mã đơn qua Zalo để đổi giờ hoặc xử lý khoản thanh toán. Không chuyển thêm.'
                : order.status === 'cancelled'
                    ? 'Không chuyển tiền cho mã này. Nếu đã chuyển, hãy liên hệ MonMen để đối chiếu.'
                    : 'Khung giờ chưa được giữ khi chờ thanh toán. Nếu phòng vừa được khách khác đặt, MonMen sẽ hỗ trợ đổi giờ hoặc hoàn tiền.';
    document.querySelector('#payment-notice').textContent = notice +
        (order.received > order.amount ? ` Bạn đã chuyển dư ${money(order.received - order.amount)}. Hãy liên hệ MonMen để đối chiếu phần dư.` : '');
    paymentNew.disabled = order.received > 0 && order.status !== 'confirmed';
    paymentNew.textContent = order.status === 'confirmed' ? 'Đặt thêm phòng' : 'Đổi thông tin đặt phòng';
    bookingHandoff.hidden = false;
    bookingHandoffMessage.value = (originalMessage || orderMessage(order)) +
        (order.quote ? `\nTổng tiền phòng: ${money(order.quote.total)}.\nThanh toán theo đơn: ${money(order.amount)}.` : '') +
        `\n\nTrạng thái trên website: ${paymentLabel(order)}.\nTiền hệ thống đã ghi nhận: ${money(order.received)}.`;
    copyHandoffButton.textContent = 'Sao chép nội dung';
    bookingStatus.hidden = true;
    availabilityStatus.hidden = true;
    quoteCard.hidden = true;
    priceContact.hidden = true;
    lockBookingFields(true);
    rememberOrder();
    updatePaymentClock();
    window.clearInterval(clockTimer);
    clockTimer = window.setInterval(updatePaymentClock, 1000);
}
async function pollPayment() {
    if (!activeOrder || polling) return;
    window.clearTimeout(pollingTimer);
    const id = activeOrder.orderId;
    polling = true;
    paymentRefresh.disabled = true;
    try {
        const result = await readCalendarStatus('status', { orderId: id, token: activeToken });
        if (activeOrder?.orderId !== id) return;
        if (result.code !== 'order') throw new Error('Chưa đọc được đơn.');
        renderOrder(result);
        document.querySelector('#payment-connection').textContent = '';
    } catch {
        document.querySelector('#payment-connection').textContent = 'Chưa cập nhật được trạng thái. Nếu đã chuyển tiền, không chuyển lại; hãy bấm kiểm tra hoặc liên hệ MonMen.';
    } finally {
        polling = false;
        paymentRefresh.disabled = false;
        if (activeOrder?.orderId === id && ['waiting', 'partial', 'confirming'].includes(activeOrder.status)) {
            pollingTimer = window.setTimeout(() => {
                if (!document.hidden) pollPayment();
            }, 12000);
        }
    }
}
async function newPaymentRequest() {
    if (!activeOrder || polling) return;
    paymentNew.disabled = true;
    try {
        if (!['confirmed', 'cancelled'].includes(activeOrder.status)) {
            if (!window.confirm('Chỉ đổi yêu cầu nếu bạn chưa chuyển tiền. Nếu đã chuyển, bấm Hủy và kiểm tra thanh toán. Tiếp tục đổi?')) return;
            const result = await readCalendarStatus('cancel', { orderId: activeOrder.orderId, token: activeToken });
            if (result.code !== 'order' || result.status !== 'cancelled') {
                showBookingStatus(bookingResultMessage(result), 'error');
                await pollPayment();
                return;
            }
        }
        activeOrder = undefined;
        activeToken = '';
        originalMessage = '';
        submittedRequest = undefined;
        window.clearTimeout(pollingTimer);
        window.clearInterval(clockTimer);
        try { sessionStorage.removeItem('monmenPayment'); } catch {}
        paymentCard.hidden = true;
        bookingHandoff.hidden = true;
        bookingStatus.hidden = true;
        lockBookingFields(false);
        await window.MonMenBookingCalendar?.refresh();
        scheduleAvailabilityCheck();
        branchSelect.focus();
    } catch { showBookingStatus('Chưa đổi được yêu cầu. Vui lòng kiểm tra kết nối và thử lại.', 'error'); }
    finally { paymentNew.disabled = Boolean(activeOrder?.received && activeOrder.status !== 'confirmed'); }
}
async function handleBookingSubmit(event) {
    event.preventDefault();
    if (!bookingForm || bookingInProgress || activeOrder) return;
    bookingStatus.hidden = true;
    if (!validateBookingForm()) {
        showBookingStatus('Vui lòng kiểm tra lại các thông tin đã nhập.', 'error');
        bookingForm.querySelector('.has-error')?.focus();
        return;
    }
    const slot = getBookingSlot();
    if (currentQuote?.slotKey !== JSON.stringify(slot)) {
        showBookingStatus('Vui lòng chờ giá phòng hiển thị trước khi gửi yêu cầu.', 'error');
        scheduleAvailabilityCheck();
        return;
    }
    const { total,paymentPercent } = currentQuote;
    const requestKey = JSON.stringify([slot, total, nameInput.value, phoneInput.value, emailInput.value, noteInput.value,
        ...[idFrontInput, idBackInput].map(input => { const file = input.files[0]; return [file.name, file.size, file.lastModified]; })]);
    if (submittedRequest?.requestKey !== requestKey) submittedRequest = { requestKey, id: randomBookingId() };
    bookingInProgress = true;
    setSubmitting(true);
    // Khóa các trường trong lúc chụp thông tin và gửi để tránh QR lệch với nội dung form.
    lockBookingFields(true);
    submitButton.hidden = false;
    showBookingStatus('Đang tạo yêu cầu và mã QR thanh toán…', 'pending');
    try {
        const payload = await createEmailPayload(slot, submittedRequest.id);
        const result = await readCalendarStatus('create', { ...payload, expectedTotal: total,expectedPaymentPercent:paymentPercent });
        if (result.code !== 'order') {
            showBookingStatus(bookingResultMessage(result), 'error');
            if (result.code === 'price_changed' || result.code === 'busy') scheduleAvailabilityCheck();
            return;
        }
        activeToken = result.token;
        originalMessage = createBookingMessage(slot, result.orderId);
        renderOrder(result);
        paymentCard.scrollIntoView({ block: 'start', behavior: 'smooth' });
        pollingTimer = window.setTimeout(pollPayment, 12000);
    } catch {
        showBookingStatus('Chưa hoàn tất tạo yêu cầu. Vui lòng kiểm tra kết nối, ảnh CCCD và bấm gửi lại. Hệ thống dùng lại mã yêu cầu để tránh trùng đơn.', 'error');
    } finally {
        bookingInProgress = false;
        setSubmitting(false);
        lockBookingFields(Boolean(activeOrder));
        window.MonMenBookingCalendar?.sync();
    }
}
async function restorePayment() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem('monmenPayment')); } catch {}
    if (!saved?.orderId || !saved?.token) return;
    // Chặn tạo một đơn mới trong lúc khôi phục đơn đang thanh toán.
    bookingInProgress = true;
    setSubmitting(true);
    try {
        const result = await readCalendarStatus('status', saved);
        if (result.code !== 'order') throw new Error('Chưa đọc được đơn.');
        activeToken = saved.token;
        renderOrder(result);
        pollingTimer = window.setTimeout(pollPayment, 12000);
    } catch {
        showBookingStatus('Chưa khôi phục được đơn đang chờ. Nếu đã chuyển tiền, hãy liên hệ MonMen với mã ' + saved.orderId + ' trước khi tạo đơn mới.', 'error');
    } finally {
        bookingInProgress = false;
        setSubmitting(false);
    }
}

/**
 * Khởi tạo trang booking.
 */
function initBookingPage() {
    openZaloLink.href = `https://zalo.me/${BOOKING_ZALO_PHONE}`;
    priceContact.href = openZaloLink.href;
    for (const [hour, minute] of [[checkInHour, checkInMinute], [checkOutHour, checkOutMinute]]) {
        addTimeOptions(hour, 24, 1);
        addTimeOptions(minute, 60, BOOKING_MINUTE_STEP);
        hour.addEventListener('change', () => clearFieldError(minute));
        minute.addEventListener('change', () => clearFieldError(hour));
    }
    dateInput.min = getLocalTodayIso();
    syncCheckoutDateMinimum();

    // An khoi danh sach lua chon, khong xoa cac option hay du lieu phong.
    if (branchSelect) {
        for (const option of branchSelect.options) {
            if (!option.value) continue;
            option.hidden = BOOKING_HIDDEN_BRANCHES.has(option.value);
            option.disabled = Boolean(BOOKING_ROOMS[option.value]?.unavailable);
            const label = option.textContent.trim();
            if (option.disabled && !option.hidden) {
                option.textContent = `${label} (tạm ngừng đặt phòng)`;
            }
        }
    }

    branchSelect?.addEventListener('change', () => {
        updateRoomOptions();
        clearFieldError(branchSelect);
        clearFieldError(roomSelect);
    });

    dateInput?.addEventListener('change', () => {
        syncCheckoutDateMinimum();
        clearFieldError(dateInput);
        clearFieldError(checkoutDateInput);
        clearFieldError(checkOutHour);
        clearFieldError(checkOutMinute);
    });

    applyBookingFromUrl();
    for (const field of [branchSelect, roomSelect, dateInput, checkInHour, checkInMinute, checkoutDateInput, checkOutHour, checkOutMinute, guestsSelect]) {
        field.addEventListener('change', scheduleAvailabilityCheck);
    }
    copyHandoffButton.addEventListener('click', async () => {
        if (await copyBookingMessage(bookingHandoffMessage.value).catch(() => false)) {
            copyHandoffButton.textContent = 'Đã sao chép';
        } else {
            bookingHandoffMessage.focus();
            bookingHandoffMessage.select();
        }
    });

    bookingForm?.addEventListener('submit', handleBookingSubmit);
    paymentRefresh.addEventListener('click', pollPayment);
    paymentNew.addEventListener('click', newPaymentRequest);
    document.querySelector('#payment-copy-code').addEventListener('click', async event => {
        const button = event.currentTarget;
        if (activeOrder && await copyBookingMessage(activeOrder.orderId)) button.textContent = 'Đã sao chép mã';
    });
    paymentQr.addEventListener('error', () => {
        document.querySelector('#payment-connection').textContent = 'Ảnh QR chưa tải được. Bạn có thể chuyển theo số tài khoản, số tiền và mã nội dung bên dưới.';
    });
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && activeOrder) pollPayment();
    });
    restorePayment();

    [
        branchSelect,
        roomSelect,
        dateInput,
        checkoutDateInput,
        checkInHour,
        checkInMinute,
        checkOutHour,
        checkOutMinute,
        nameInput,
        phoneInput,
        emailInput,
        idFrontInput,
        idBackInput,
        privacyConsent
    ].filter(Boolean).forEach((field) => {
        field.addEventListener('input', () => {
            clearFieldError(field);
        });

        field.addEventListener('change', () => {
            clearFieldError(field);
        });
    });
}

initBookingPage();
