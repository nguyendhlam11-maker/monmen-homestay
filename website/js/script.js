const rooms = [
    {
        id: 'clause',
        branch: 'dai-nghia',
        address: '166 Trần Đại Nghĩa',
        tier: 'Superior',
        tierKey: 'superior',
        number: '201',
        name: 'Clause Room',

        poster: 'assets/posters/hai-ba-trung/clause_room.jpg',

        image: ROOM_IMAGES.clause[0],
        gallery: ROOM_IMAGES.clause,
        amenities: ['Tivi', 'Lò sưởi', 'Giường kingsize', 'Bếp in-house', 'Gương body', 'Ban công', 'Tủ lạnh', 'Bàn ăn',
            'Bộ tẩy trang', 'Máy sấy', 'Boardgame', 'Netflix / YouTube Premium', 'Bồn tắm', 'Chỗ để xe ô tô'],
        prices: [
            ['Combo 2H', '249K', '299K'],
            ['Combo 4H', '329K', '359K'],
            ['Qua đêm / Combo 8H trong ngày', '499K', '549K', '22:00–10:00'],
            ['2 ngày 1 đêm', '699K', '759K', '14:00–12:00'],
            ['Thêm giờ', '60K', '70K']
        ]
    },
    {
        id: 'vinyl',
        branch: 'dai-nghia',
        address: '166 Trần Đại Nghĩa',
        tier: 'Deluxe',
        tierKey: 'deluxe',
        number: '301',
        name: 'Vinyl Room',

        poster: 'assets/posters/hai-ba-trung/vinyl_room.jpg',

        image: ROOM_IMAGES.vinyl[0],
        gallery: ROOM_IMAGES.vinyl,
        amenities: ['Máy chiếu', 'Máy đĩa than', 'Giường kingsize', 'Bếp in-house', 'Gương body', 'Ban công', 'Tủ lạnh', 'Bàn ăn',
            'Bộ tẩy trang', 'Máy sấy', 'Boardgame', 'Netflix / YouTube Premium', 'Chỗ để xe ô tô'],
        prices: [
            ['Combo 2H', '239K', '259K'],
            ['Combo 4H', '299K', '329K'],
            ['Qua đêm', '459K', '499K', '22:00–10:00'],
            ['2 ngày 1 đêm', '649K', '699K', '14:00–12:00'],
            ['Thêm giờ', '60K', '70K']
        ]
    },
    {
        id: 'dreamy',
        branch: 'binh-khiem',
        address: '35 Nguyễn Bỉnh Khiêm',
        tier: 'Suite',
        tierKey: 'suite',
        number: '301',
        name: 'Dreamy Room',

        poster: 'assets/posters/nguyen-binh-khiem/dreamy-room.jpg',

        image: ROOM_IMAGES.dreamy[0],
        gallery: ROOM_IMAGES.dreamy,
        amenities: ['Phòng 25m²', 'Smart TV', 'Giường kingsize', 'Bếp in-house', 'Máy cafe', 'Ban công'],
        prices: [
            ['Combo 3H', '379K', '479K'],
            ['Combo 7H', '719K', '819K'],
            ['Qua đêm', '669K', '769K', '21:00–09:00 / 22:00–10:00'],
            ['Ngày đêm', '859K', '959K', '14:00–12:00'],
            ['Thêm giờ', '100K', '120K']
        ]
    },
    {
        id: 'refined',
        branch: 'binh-khiem',
        address: '35 Nguyễn Bỉnh Khiêm',
        tier: 'Suite',
        tierKey: 'suite',
        number: '401',
        name: 'Refined Room',

        poster: 'assets/posters/nguyen-binh-khiem/refined-room.jpg',

        image: ROOM_IMAGES.refined[0],
        gallery: ROOM_IMAGES.refined,
        amenities: ['Phòng 25m²', 'Smart TV', 'Giường kingsize', 'Bếp in-house', 'Máy cafe', 'Ban công'],
        prices: [
            ['Combo 3H', '379K', '479K'],
            ['Combo 7H', '719K', '819K'],
            ['Qua đêm', '669K', '769K', '21:00–09:00 / 22:00–10:00'],
            ['Ngày đêm', '859K', '959K', '14:00–12:00'],
            ['Thêm giờ', '100K', '120K']
        ]
    },
    {
        id: 'playful',
        branch: 'binh-khiem',
        address: '35 Nguyễn Bỉnh Khiêm',
        tier: 'Superior',
        tierKey: 'superior',
        number: '301',
        name: 'Playful Room',

        poster: 'assets/posters/nguyen-binh-khiem/playful-room.jpg',

        image: ROOM_IMAGES.playful[0],
        gallery: ROOM_IMAGES.playful,

        amenities: [
            'Phòng 23m²',
            'Máy chiếu',
            'Giường kingsize',
            'Bếp in-house',
            'Gương body',
            'Cửa sổ'
        ],

        prices: [
            ['Combo 3H', '339K', '439K'],
            ['Combo 7H', '619K', '719K'],
            ['Qua đêm', '569K', '669K', '21:00–09:00 / 22:00–10:00'],
            ['Ngày đêm', '759K', '859K', '14:00–12:00'],
            ['Thêm giờ', '90K', '110K']
        ]
    },
    {
        id: 'thoughtful',
        branch: 'binh-khiem',
        address: '35 Nguyễn Bỉnh Khiêm',
        tier: 'Superior',
        tierKey: 'superior',
        number: '401',
        name: 'Thoughtful Room',

        poster: 'assets/posters/nguyen-binh-khiem/thoughtful-room.jpg',

        image: ROOM_IMAGES.thoughtful[0],
        gallery: ROOM_IMAGES.thoughtful,
        amenities: ['Phòng 23m²', 'Máy chiếu', 'Giường kingsize', 'Bếp in-house', 'Gương body', 'Cửa sổ'],
        prices: [
            ['Combo 3H', '339K', '439K'],
            ['Combo 7H', '619K', '719K'],
            ['Qua đêm', '569K', '669K', '21:00–09:00 / 22:00–10:00'],
            ['Ngày đêm', '759K', '859K', '14:00–12:00'],
            ['Thêm giờ', '90K', '110K']
        ]
    }
];

// Thông tin cơ sở Cầu Giấy được đối chiếu với các poster do MonMen cung cấp.
const cauGiayRoomInfo = [
    {
        number: '401', name: 'Midori Room', tier: 'Premium', tierKey: 'premium',
        amenities: ['Máy chiếu', 'Chỗ để xe ô tô', 'Giường kingsize', 'Bếp in-house', 'Netflix / YouTube Premium', 'Ban công',
            'Tủ lạnh', 'Bàn ăn', 'Bộ tẩy trang', 'Máy sấy', 'Boardgame', 'Thang máy'],
        prices: [
            ['Combo 2H', '249K', '299K'],
            ['Combo 4H', '349K', '399K'],
            ['Qua đêm', '539K', '589K', '22:00–10:00'],
            ['2 ngày 1 đêm', '699K', '799K', '14:00–12:00'],
            ['Thêm giờ', '70K', '80K']
        ]
    },
    {
        number: '402', name: 'Sherry Room', tier: 'Superior', tierKey: 'superior',
        amenities: ['Tivi', 'Chỗ để xe ô tô', 'Giường kingsize', 'Bếp in-house', 'PS / Nintendo', 'Ban công', 'Tủ lạnh', 'Bàn ăn',
            'Bộ tẩy trang', 'Máy sấy', 'Boardgame', 'Netflix / YouTube Premium', 'Sofa', 'Thang máy'],
        prices: [
            ['Combo 2H', '249K', '289K'],
            ['Combo 4H', '349K', '389K'],
            ['Qua đêm', '529K', '579K', '21:00–09:00 / 22:00–10:00'],
            ['2 ngày 1 đêm', '689K', '789K', '14:00–12:00'],
            ['Thêm giờ', '60K', '70K']
        ]
    },
    {
        number: '501', name: 'Bourbon Room', tier: 'Premium', tierKey: 'premium',
        amenities: ['Tivi', 'Chỗ để xe ô tô', 'Giường kingsize', 'Bếp in-house', 'Gương body', 'Ban công', 'Tủ lạnh', 'Bàn ăn',
            'Bộ tẩy trang', 'Máy sấy', 'Boardgame', 'Netflix / YouTube Premium', 'Sofa', 'PS / Nintendo', 'Thang máy'],
        prices: [
            ['Combo 2H', '259K', '289K'],
            ['Combo 4H', '369K', '399K'],
            ['Qua đêm', '549K', '609K', '22:00–10:00'],
            ['2 ngày 1 đêm', '699K', '829K', '14:00–12:00'],
            ['Thêm giờ', '70K', '80K']
        ]
    },
    {
        number: '502', name: 'Spritez Room', tier: 'Superior', tierKey: 'superior',
        amenities: ['Máy chiếu', 'Chỗ để xe ô tô', 'Giường kingsize', 'Bếp in-house', 'Ban công', 'PS / Nintendo', 'Tủ lạnh', 'Bàn ăn',
            'Bộ tẩy trang', 'Máy sấy', 'Boardgame', 'Netflix / YouTube Premium', 'Sofa', 'Thang máy'],
        prices: [
            ['Combo 2H', '239K', '269K'],
            ['Combo 4H', '329K', '369K'],
            ['Qua đêm', '499K', '549K', '22:00–10:00'],
            ['2 ngày 1 đêm', '659K', '759K', '14:00–12:00'],
            ['Thêm giờ', '60K', '70K']
        ]
    },
    {
        number: '601', name: 'Arcade Group Room', tier: 'Full-size Suite', tierKey: 'full-size-suite',
        amenities: ['Chỗ để xe máy/ô tô', 'Thang máy riêng', 'Bếp gia đình', 'Bàn ăn', 'Sofa bed', 'Giường kingsize', 'Ban công',
            'TV 60 inch', 'Boardgame', 'Tủ lạnh', 'Nintendo 4 người', 'Table football', 'Ghế lười', 'Gương toàn thân'],
        prices: [
            ['Combo 4H · 2 người', '379K', '459K'],
            ['Qua đêm · 2 người', '629K', '699K'],
            ['Ngày đêm · 2 người', '789K', '899K'],
            ['Thêm giờ · 2 người', '80K', '90K'],
            ['Combo 4H · 3–8 người', '579K', '659K'],
            ['Qua đêm · 3–8 người', '799K', '899K'],
            ['Ngày đêm · 3–8 người', '989K', '1299K'],
            ['Thêm giờ · 3–8 người', '100K', '120K']
        ]
    },
    {
        number: '701', name: 'Sunset Room', tier: 'Deluxe', tierKey: 'deluxe',
        amenities: ['Tự động check-in', 'Thang máy', 'Chỗ để xe máy/ô tô', 'View hoàng hôn', 'Máy chiếu 100 inch', 'Giường / sofa',
            'Bàn ăn', 'Gương toàn thân'],
        prices: [
            ['Combo 2H', '199K', '249K'],
            ['Combo 4H', '299K', '349K'],
            ['Qua đêm', '459K', '499K', '22:00–10:00'],
            ['2 ngày 1 đêm', '629K', '709K', '14:00–12:00'],
            ['Thêm giờ', '60K', '70K']
        ]
    }
];

cauGiayRoomInfo.forEach(info => {
    const id = `cau-giay-${info.number}`;
    rooms.push({
        ...info,
        id,
        branch: 'cau-giay',
        address: '43 Doãn Kế Thiện, Cầu Giấy',
        poster: `assets/posters/cau-giay/${info.number}.jpg`,
        image: ROOM_IMAGES[id][0],
        gallery: ROOM_IMAGES[id]
    });
});

// Hoàn Kiếm: thông tin và giá chép từ poster 303.jpg và 403.jpg.
const hoanKiemRoomInfo = [
    {
        number: '303', name: 'Bali Room', tier: 'Suite', tierKey: 'suite',
        description: 'Bali Room mang không khí nghỉ dưỡng giữa phố: bồn tắm đặt dưới giếng trời đầy nắng, hàng trúc xanh, bức tường kệ rượu phát sáng và đèn lồng giấy. Phòng có bếp in-house, tủ lạnh, TV Netflix / YouTube Premium cùng gương toàn thân.',
        amenities: ['Tivi', 'Bồn tắm', 'Giường', 'Bếp in-house', 'Áo choàng tắm', 'Ban công', 'Tủ lạnh', 'Bộ tẩy trang', 'Máy sấy',
            'Netflix / YouTube Premium', 'Gương toàn thân', 'Bàn ăn'],
        prices: [
            ['Combo 4H', '369K', '429K'],
            ['Combo trong ngày (10H)', '649K', '699K'],
            ['Qua đêm', '649K', '709K', '22:00–10:00'],
            ['2 ngày 1 đêm', '849K', '959K', '14:00–12:00']
        ]
    },
    {
        number: '403', name: 'HoiAn Room', tier: 'Suite', tierKey: 'suite',
        description: 'Một góc Hội An ấm áp giữa lòng Hoàn Kiếm, với nội thất gỗ, ánh nắng tự nhiên và khung cửa nhìn ra cây xanh. HoiAn Room có bồn tắm, bếp in-house, tủ lạnh cùng ban công vườn cây — một không gian nhẹ nhàng để thư giãn và nghỉ ngơi.',
        amenities: ['Tivi', 'Bồn tắm', 'Giường', 'Bếp in-house', 'Áo choàng tắm', 'Ban công', 'Tủ lạnh', 'Bàn ăn', 'Bộ tẩy trang',
            'Máy sấy', 'Netflix / YouTube Premium'],
        prices: [
            ['Combo 4H', '349K', '399K'],
            ['Combo trong ngày (10H)', '629K', '689K'],
            ['Qua đêm', '629K', '679K', '22:00–10:00'],
            ['2 ngày 1 đêm', '829K', '929K', '14:00–12:00']
        ]
    }
];

hoanKiemRoomInfo.forEach(info => {
    const id = `hoan-kiem-${info.number}`;
    rooms.push({
        ...info,
        id,
        branch: 'hoan-kiem',
        address: '55 Hai Bà Trưng, Hoàn Kiếm',
        poster: `assets/posters/hoan-kiem/${info.number}.jpg`,
        image: ROOM_IMAGES[id][0],
        gallery: ROOM_IMAGES[id]
    });
});

// V8: Tat ca du lieu phong van duoc giu trong 'rooms'.
// Dieu khien an/hien va tam ngung dat phong chi tai file site-config.js.
const HIDDEN_BRANCHES = new Set(window.MONMEN_SITE_CONFIG?.hiddenBranches || []);
const PAUSED_BRANCHES = new Set(window.MONMEN_SITE_CONFIG?.pausedBranches || []);
const UNAVAILABLE_BRANCHES = new Set([...HIDDEN_BRANCHES, ...PAUSED_BRANCHES]);
function isBranchHidden(branch) {
    return HIDDEN_BRANCHES.has(branch);
}
function isRoomHidden(room) {
    return isBranchHidden(room.branch);
}
function isRoomUnavailable(room) {
    return UNAVAILABLE_BRANCHES.has(room.branch);
}

// Cac vi tri tinh (menu co so, footer, anh va ten phong noi bat)
// duoc dong bo theo cung cau hinh, khong can xoa ma khi tam an.
document.querySelectorAll('.branch-card[data-branch], [data-branch-link]').forEach(element => {
    const branch = element.dataset.branch || element.dataset.branchLink;
    if (branch !== 'all') element.hidden = isBranchHidden(branch);
});
// Danh so lien tuc 01-03 khi an, 01-04 khi bat lai (giu 00 = Tat ca).
let visibleBranchNumber = 1;
document.querySelectorAll('.branch-card[data-branch]').forEach(button => {
    if (button.dataset.branch === 'all' || button.hidden) return;
    const index = button.querySelector('.branch-index');
    if (index) index.textContent = String(visibleBranchNumber++).padStart(2, '0');
});
const showNguyenBinhKhiem = !isBranchHidden('binh-khiem');
document.body.classList.toggle('site-show-binh-khiem', showNguyenBinhKhiem);
document.querySelectorAll('[data-showcase-hidden][data-showcase-restored]').forEach(element => {
    element.textContent = showNguyenBinhKhiem
        ? element.dataset.showcaseRestored
        : element.dataset.showcaseHidden;
});

rooms.forEach(room => { room.prices = MonMenPricing.table(room.id) || room.prices; });
const state = { branch: 'all', tier: 'all', availability: null, searchSlot: null };

function bookingLink(room) {
    const url = new URL('booking.html',window.location.href);
    url.searchParams.set('branch',room.branch);
    url.searchParams.set('room',room.id);
    for (const [key,value] of Object.entries(state.searchSlot || {})) url.searchParams.set(key,String(value));
    return url.href;
}
const grid = document.querySelector('#rooms-grid');
const modal = document.querySelector('#room-modal');
const modalImage = document.querySelector('#modal-image');
const modalAmenities = document.querySelector('#modal-amenities');
const modalPrices = document.querySelector('#modal-prices');
const modalGallery = document.querySelector('#modal-gallery');
const galleryCount = document.querySelector('#gallery-count');
const modalBookingButton = document.querySelector('.detail-call');
const modalIntro = document.querySelector('#modal-intro');

const lightbox = document.querySelector('#image-lightbox');
const lightboxImage = document.querySelector('#lightbox-image');
const lightboxCaption = document.querySelector('#lightbox-caption');
const lightboxCounter = document.querySelector('#lightbox-counter');

let lastFocusedElement = null;
let activeRoom = null;
let activeGallery = [];
let lightboxGallery = [];
let activeImageIndex = 0;
let lastLightboxTrigger = null;


// V5: Shareable room URLs. Keep these IDs stable once a link has been shared.
// Query-string URLs work on static hosting without server-side rewrite rules.
// The hash variant also supports previews opened directly from a local file.
const pageTitle = document.title;
const roomLinkInput = document.querySelector('#room-share-link');
const roomCopyButton = document.querySelector('#room-copy-link');
const roomShareStatus = document.querySelector('#room-share-status');
const roomRouteNotice = document.querySelector('#room-route-notice');
const roomRouteSession = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
let pendingModalClose = null;

function hasRoomHash(url) {
    return url.hash.startsWith('#room=');
}

function getRoomIdFromUrl(url = new URL(window.location.href)) {
    if (url.searchParams.has('room')) return url.searchParams.get('room');
    if (hasRoomHash(url)) return new URLSearchParams(url.hash.slice(1)).get('room');
    return null;
}

// V6: Do not carry referral/campaign tags into a room's shareable URL.
// These tags are optional analytics metadata, not room-routing parameters.
const referralParameterNames = new Set([
    'zarsrc', 'gidzl', 'fbclid', 'gclid', 'dclid', 'msclkid', 'ttclid'
]);

function removeReferralParameters(url) {
    // Snapshot the keys before deletion so adjacent tracking keys are not skipped.
    for (const key of [...url.searchParams.keys()]) {
        const normalizedKey = key.toLowerCase();
        if (normalizedKey.startsWith('utm_') || referralParameterNames.has(normalizedKey)) {
            url.searchParams.delete(key);
        }
    }
    return url;
}

function cleanCurrentReferralUrl() {
    const url = new URL(window.location.href);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    removeReferralParameters(url);
    if (url.href === window.location.href) return;

    try {
        // Keep history state and the current entry: no reload or extra Back step.
        // Keep functional parameters (room, branch, etc.) and section anchors.
        window.history.replaceState(window.history.state, '', url.href);
    } catch (_) {
        // Some embedded browsers restrict History APIs. Shared links are still
        // generated cleanly below even when the address bar cannot be updated.
    }
}

function clearRoomFromUrl(url) {
    url.searchParams.delete('room');
    if (hasRoomHash(url)) url.hash = '';
    return removeReferralParameters(url);
}

function getRoomUrl(roomId) {
    const url = new URL(window.location.href);
    // Build from this site's origin + pathname, NEVER its current query string.
    // This also excludes unknown referral tags and preserves subfolder hosting.
    url.search = '';
    url.hash = '';
    if (url.protocol === 'file:') {
        url.hash = `room=${encodeURIComponent(roomId)}`;
    } else {
        url.searchParams.set('room', roomId);
    }
    return url;
}

function escapeHtmlAttribute(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
}

function historyStateWithoutRoom() {
    const nextState = { ...window.history.state };
    delete nextState.monmenRoomRoute;
    return nextState;
}

function pushRoomUrl(roomId) {
    cleanCurrentReferralUrl();
    if (getRoomIdFromUrl() === roomId) return;
    const nextState = {
        ...historyStateWithoutRoom(),
        monmenRoomRoute: {
            session: roomRouteSession,
            roomId,
            returnUrl: window.location.href
        }
    };
    window.history.pushState(nextState, '', getRoomUrl(roomId).href);
}

function updateRoomShare(room) {
    roomLinkInput.value = getRoomUrl(room.id).href;
    roomCopyButton.disabled = false;
    roomCopyButton.textContent = 'Sao chép link';
    roomShareStatus.textContent = window.location.protocol === 'file:'
        ? 'Đây là link trên máy. Hãy đưa website lên hosting trước khi gửi cho khách.'
        : 'Gửi link này để người nhận mở đúng chi tiết phòng.';
}

async function copyActiveRoomLink() {
    if (!activeRoom || roomCopyButton.disabled) return;
    cleanCurrentReferralUrl();
    const roomId = activeRoom.id;
    const url = getRoomUrl(roomId).href;
    roomLinkInput.value = url;
    roomCopyButton.disabled = true;
    let copied = false;

    try {
        if (window.isSecureContext && navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(url);
            copied = true;
        }
    } catch (_) {
        // Clipboard permission can be denied, including in an embedded browser.
    }

    // A room may have been closed or changed while the permission prompt was open.
    if (!activeRoom || activeRoom.id !== roomId) return;

    if (!copied) {
        roomLinkInput.focus({ preventScroll: true });
        roomLinkInput.select();
        roomLinkInput.setSelectionRange(0, roomLinkInput.value.length);
        try {
            copied = document.execCommand('copy');
        } catch (_) {
            copied = false;
        }
    }

    roomCopyButton.disabled = false;
    roomCopyButton.textContent = copied ? 'Đã sao chép' : 'Sao chép link';
    roomShareStatus.textContent = copied
        ? (window.location.protocol === 'file:'
            ? 'Đã sao chép link trên máy. Cần đưa website lên hosting để chia sẻ cho khách.'
            : 'Đã sao chép link phòng. Bạn có thể dán vào Zalo, Messenger hoặc tin nhắn.')
        : 'Chưa sao chép tự động được. Nhấn giữ ô link để sao chép, hoặc nhấn Ctrl+C / Cmd+C.';
}

function scrollToPageSection(hash) {
    const section = document.getElementById(hash.replace(/^#/, ''));
    section?.scrollIntoView({ behavior: 'auto', block: 'start' });
}

function syncRoomFromUrl() {
    cleanCurrentReferralUrl();
    const roomId = getRoomIdFromUrl();
    if (roomId === null) {
        roomRouteNotice.hidden = true;
        if (modal.classList.contains('open')) closeModal({ updateUrl: false });
        return;
    }

    const room = rooms.find(item => item.id === roomId);
    if (!room) {
        // Never interpolate a URL-provided value into the page or open a wrong room.
        const cleanUrl = clearRoomFromUrl(new URL(window.location.href));
        cleanUrl.hash = '#rooms';
        window.history.replaceState(historyStateWithoutRoom(), '', cleanUrl.href);
        closeModal({ updateUrl: false });
        roomRouteNotice.textContent = 'Không tìm thấy phòng từ đường dẫn này. Bạn vui lòng chọn lại phòng bên dưới.';
        roomRouteNotice.hidden = false;
        requestAnimationFrame(() => scrollToPageSection('#rooms'));
        return;
    }

    if (isRoomUnavailable(room)) {
        // Link cu den phong dang an / tam khoa khong the mo chi tiet.
        const cleanUrl = clearRoomFromUrl(new URL(window.location.href));
        cleanUrl.hash = '#rooms';
        window.history.replaceState(historyStateWithoutRoom(), '', cleanUrl.href);
        closeModal({ updateUrl: false });
        // Luon chuyen ve danh sach phong dang hoat dong, khong loc co so bi an.
        state.branch = 'all';
        state.tier = 'all';
        document.querySelectorAll('.branch-card').forEach(button => {
            button.classList.toggle('active', button.dataset.branch === 'all');
        });
        document.querySelectorAll('.filter-chip').forEach(button => {
            button.classList.toggle('active', button.dataset.tier === 'all');
        });
        renderRooms();
        roomRouteNotice.textContent = 'Phòng này hiện không nhận đặt phòng qua website. Mời bạn tham khảo các phòng khác bên dưới.';
        roomRouteNotice.hidden = false;
        requestAnimationFrame(() => scrollToPageSection('#rooms'));
        return;
    }

    roomRouteNotice.hidden = true;
    if (activeRoom?.id !== roomId || !modal.classList.contains('open')) {
        openRoom(roomId, { updateUrl: false });
    }
}

function handleRoomHistoryChange() {
    const closeRequest = pendingModalClose;
    pendingModalClose = null;
    if (closeRequest?.targetHash) {
        const url = clearRoomFromUrl(new URL(window.location.href));
        url.hash = closeRequest.targetHash;
        window.history.replaceState(historyStateWithoutRoom(), '', url.href);
    }
    syncRoomFromUrl();
    if (closeRequest?.targetHash) {
        requestAnimationFrame(() => scrollToPageSection(closeRequest.targetHash));
    }
}

// Native Back / Forward must change both the URL and the visible room.
window.addEventListener('popstate', handleRoomHistoryChange);
window.addEventListener('hashchange', syncRoomFromUrl);
window.addEventListener('pageshow', event => {
    if (event.persisted) syncRoomFromUrl();
});
roomCopyButton.addEventListener('click', copyActiveRoomLink);
roomLinkInput.addEventListener('click', () => roomLinkInput.select());

function lowestPrice(room) {
    const first = room.prices?.[0];

    return first?.[1] || 'Liên hệ';
}

function getRoomGallery(room) {
    return room.gallery?.length ? room.gallery : [room.image];
}

function roomCard(room) {
    const unavailable = isRoomUnavailable(room);
    const quote = state.availability?.get(room.id);
    const quotedPrice = quote ? `<p class="room-quoted-price">Tiền phòng <strong>${new Intl.NumberFormat('vi-VN').format(quote.total)} ₫</strong> · Thanh toán trước <strong>${new Intl.NumberFormat('vi-VN').format(quote.deposit)} ₫</strong></p><a class="btn btn-primary btn-sm" href="${escapeHtmlAttribute(bookingLink(room))}">Đặt khung giờ này</a>` : '';
    const features = room.amenities
        .slice(0, 4)
        .map(item => `<span class="feature-chip">${item}</span>`)
        .join('');

    // Phòng tạm khóa chỉ hiển thị ảnh tĩnh, không còn điều khiển ảnh.
    const gallery = unavailable ? [room.image] : getRoomGallery(room);
    const slides = gallery.map((src, index) => `
    <div
      class="room-slide${index === 0 ? ' is-active' : ''}"
      data-carousel-slide
      aria-hidden="${index === 0 ? 'false' : 'true'}"
    >
      <img
        src="${src}"
        alt="${room.name} — ảnh ${index + 1}"
        loading="lazy"
        draggable="false"
      >
    </div>
  `).join('');

    const dots = !unavailable && gallery.length > 1
        ? gallery.map((_, index) => `
      <button
        class="room-carousel-dot${index === 0 ? ' is-active' : ''}"
        type="button"
        data-carousel-dot="${index}"
        aria-label="Xem ảnh ${index + 1} của ${room.name}"
        aria-current="${index === 0 ? 'true' : 'false'}"
      ></button>
    `).join('')
        : '';

    return `
    <article class="room-card reveal visible${unavailable ? ' is-unavailable' : ''}" data-branch="${room.branch}" data-tier="${room.tierKey}"${unavailable ? ` aria-label="${room.name}, tạm ngừng nhận đặt phòng"` : ''}>
      <div class="room-cover" ${unavailable ? '' : 'data-room-carousel data-carousel-index="0"'}>
        <div
          class="room-carousel-track"
          ${unavailable ? '' : `data-carousel-track tabindex="0" aria-label="Thư viện ảnh ${room.name}. Vuốt ngang để xem thêm."`}
        >
          ${slides}
        </div>

        ${room.tier ? `<span class="room-badge">${room.tier}</span>` : ''}
        ${unavailable ? `<div class="room-unavailable-overlay" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><strong>TẠM NGỪNG ĐẶT PHÒNG</strong></div>` : `<span class="room-carousel-counter" data-carousel-counter aria-live="polite">1 / ${gallery.length}</span>`}

        ${!unavailable && gallery.length > 1 ? `
          <button class="room-carousel-nav room-carousel-prev" type="button" data-carousel-prev aria-label="Ảnh trước của ${room.name}">‹</button>
          <button class="room-carousel-nav room-carousel-next" type="button" data-carousel-next aria-label="Ảnh tiếp theo của ${room.name}">›</button>
          <div class="room-carousel-dots" aria-label="Vị trí ảnh">${dots}</div>
        ` : ''}
      </div>

      <div class="room-body">
        <p class="room-address">${room.address} • Phòng ${room.number}</p>
        <h3 class="room-title">${room.name}</h3>
        ${room.tier ? `<p class="room-sub">${room.tier} Room</p>` : ''}
        ${features ? `<div class="room-features">${features}</div>` : ''}
        <div class="room-footer">
          ${quote ? '' : room.prices?.length ? `<div class="room-price">Từ<strong>${lowestPrice(room)}</strong></div>` : ''}
          ${unavailable
              ? `<button class="room-open room-open-disabled" type="button" disabled aria-label="${room.name} tạm ngừng đặt phòng">Tạm ngừng</button>`
              : `<a class="room-open" href="${escapeHtmlAttribute(getRoomUrl(room.id).href)}" data-room="${room.id}" aria-haspopup="dialog">Xem chi tiết</a>`}
        </div>
        ${quotedPrice}
      </div>
    </article>`;
}

function initRoomCarousels() {
    grid.querySelectorAll('[data-room-carousel]').forEach(carousel => {
        const track = carousel.querySelector('[data-carousel-track]');
        const slides = [...carousel.querySelectorAll('[data-carousel-slide]')];
        const counter = carousel.querySelector('[data-carousel-counter]');
        const dots = [...carousel.querySelectorAll('[data-carousel-dot]')];
        const previousButton = carousel.querySelector('[data-carousel-prev]');
        const nextButton = carousel.querySelector('[data-carousel-next]');

        if (!track || !slides.length) return;

        let activeIndex = 0;
        let scrollFrame = 0;

        const setActiveIndex = index => {
            activeIndex = Math.max(0, Math.min(index, slides.length - 1));
            carousel.dataset.carouselIndex = String(activeIndex);

            if (counter) counter.textContent = `${activeIndex + 1} / ${slides.length}`;

            slides.forEach((slide, slideIndex) => {
                const isActive = slideIndex === activeIndex;
                slide.classList.toggle('is-active', isActive);
                slide.setAttribute('aria-hidden', String(!isActive));
            });

            dots.forEach((dot, dotIndex) => {
                const isActive = dotIndex === activeIndex;
                dot.classList.toggle('is-active', isActive);
                dot.setAttribute('aria-current', String(isActive));
            });

            if (previousButton) previousButton.disabled = activeIndex === 0;
            if (nextButton) nextButton.disabled = activeIndex === slides.length - 1;
        };

        const nearestSlideIndex = () => {
            const currentLeft = track.scrollLeft;
            let nearestIndex = 0;
            let nearestDistance = Number.POSITIVE_INFINITY;

            slides.forEach((slide, index) => {
                const distance = Math.abs(slide.offsetLeft - currentLeft);
                if (distance < nearestDistance) {
                    nearestDistance = distance;
                    nearestIndex = index;
                }
            });

            return nearestIndex;
        };

        const scrollToIndex = index => {
            const targetIndex = Math.max(0, Math.min(index, slides.length - 1));
            track.scrollTo({
                left: slides[targetIndex].offsetLeft,
                behavior: 'smooth'
            });
            setActiveIndex(targetIndex);
        };

        track.addEventListener('scroll', () => {
            cancelAnimationFrame(scrollFrame);
            scrollFrame = requestAnimationFrame(() => {
                setActiveIndex(nearestSlideIndex());
            });
        }, { passive: true });

        track.addEventListener('keydown', event => {
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                scrollToIndex(activeIndex - 1);
            }

            if (event.key === 'ArrowRight') {
                event.preventDefault();
                scrollToIndex(activeIndex + 1);
            }
        });

        previousButton?.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            scrollToIndex(activeIndex - 1);
        });

        nextButton?.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            scrollToIndex(activeIndex + 1);
        });

        dots.forEach(dot => {
            dot.addEventListener('click', event => {
                event.preventDefault();
                event.stopPropagation();
                scrollToIndex(Number(dot.dataset.carouselDot));
            });
        });

        setActiveIndex(0);
    });
}

function renderRooms() {
    const filtered = rooms.filter(room =>
        !isRoomHidden(room) &&
        (!state.availability || state.availability.has(room.id)) &&
        (state.branch === 'all' || room.branch === state.branch) &&
        (state.tier === 'all' || room.tierKey === state.tier)
    );

    if (!filtered.length) {
        grid.innerHTML = `<div class="empty-state">Chưa có phòng phù hợp với bộ lọc này.</div>`;
        return;
    }

    grid.innerHTML = filtered.map(roomCard).join('');
    requestAnimationFrame(initRoomCarousels);
}

function renderGallery(room) {
    activeGallery = getRoomGallery(room);
    galleryCount.textContent = `${activeGallery.length} ảnh`;

    modalGallery.innerHTML = activeGallery.map((src, index) => `
    <button class="gallery-item gallery-item-${index + 1}" type="button" data-gallery-index="${index}" aria-label="Phóng to ảnh ${index + 1} của ${room.name}">
      <img src="${src}" alt="${room.name} — ảnh ${index + 1}" loading="lazy">
      <span>${String(index + 1).padStart(2, '0')}</span>
    </button>
  `).join('');
}

function openRoom(roomId, { updateUrl = true } = {}) {
    const room = rooms.find(item => item.id === roomId);

    if (!room || isRoomUnavailable(room) || pendingModalClose) return;
    if (updateUrl) pushRoomUrl(room.id);
    if (activeRoom?.id === room.id && modal.classList.contains('open')) return;

    closeLightbox(false);
    if (!modal.classList.contains('open')) lastFocusedElement = document.activeElement;
    activeRoom = room;
    activeGallery = getRoomGallery(room);
    roomRouteNotice.hidden = true;
    document.title = `${room.name} | Phòng ${room.number} | MonMen Homestay`;
    updateRoomShare(room);

    // Optional introductory text: only rooms with a description show this block.
    // Clear it on every open so the previous room's text is never carried over.
    modalIntro.hidden = !room.description;
    modal.classList.toggle('has-room-intro', Boolean(room.description));
    document.querySelector('#modal-room-tier').textContent = room.tier || '';
    document.querySelector('#modal-room-name').textContent = `No.${room.number} · ${room.name}`;
    document.querySelector('#modal-room-address').textContent = room.address;
    document.querySelector('#modal-room-description').textContent = room.description || '';
    if (room.description) {
        modal.setAttribute('aria-labelledby', 'modal-room-name');
        modal.setAttribute('aria-describedby', 'modal-room-description');
    } else {
        modal.removeAttribute('aria-labelledby');
        modal.removeAttribute('aria-describedby');
    }

    // Nút Đặt phòng trong popup: truyền sẵn cơ sở + phòng sang booking.html.
    if (modalBookingButton) {
        const bookingUrl = new URL(bookingLink(room));
        bookingUrl.searchParams.set('branch', room.branch);
        bookingUrl.searchParams.set('room', room.id);

        modalBookingButton.href = bookingUrl.href;
        modalBookingButton.textContent = 'Đặt phòng';
        modalBookingButton.removeAttribute('target');
        modalBookingButton.removeAttribute('rel');
    }


    // Luôn hiện poster thông tin phòng khi bấm Xem chi tiết; ảnh phòng vẫn có trong phần gallery.
    const usePoster = Boolean(room.poster);
    modalImage.src = usePoster ? room.poster : room.image;
    modalImage.alt = usePoster
        ? `${room.name} — bảng thông tin phòng`
        : `${room.name} — ${room.address}`;
    modal.classList.toggle('photo-only', !usePoster);
    modal.setAttribute('aria-label', `${room.name} — ${room.address}`);
    modalPrices.closest('.detail-block').hidden = !room.prices?.length;
    modalAmenities.closest('.detail-block').hidden = !room.amenities?.length;
    document.querySelector('#gallery-heading').textContent = ['cau-giay', 'hoan-kiem'].includes(room.branch)
        ? `Phòng ${room.number} · ${room.name}`
        : 'Gallery phòng';


    // Biểu tượng nét trắng theo tiện ích thực tế của từng phòng, không còn số 01-06.
    modalAmenities.innerHTML = room.amenities.map(item => `
    <div class="amenity-tile">
      ${amenityIconMarkup(item)}
      <span class="amenity-label">${escapeHtmlAttribute(item)}</span>
    </div>
  `).join('');


    if (room.prices?.length) {

        modalPrices.innerHTML = room.prices.map(
            ([label, weekday, weekend, note]) => `
      <tr>
        <td>
          ${label}
          ${note ? `<span class="price-note">${note}</span>` : ''}
        </td>
        <td>${weekday}</td>
        <td>${weekend}</td>
      </tr>
    `
        ).join('');

    } else {

        modalPrices.innerHTML = `
    <tr>
      <td colspan="3">Vui lòng liên hệ để xem giá phòng.</td>
    </tr>
  `;

    }


    renderGallery(room);

    modal.querySelector('.room-detail-panel').scrollTop = 0;


    modal.inert = false;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    modal.querySelector('.modal-close').focus({ preventScroll: true });
}

function closeModal({ updateUrl = true, targetHash = null } = {}) {
    if (pendingModalClose) return;

    if (updateUrl && getRoomIdFromUrl() !== null) {
        const route = window.history.state?.monmenRoomRoute;
        // Only go back when THIS page created the room entry. A direct/shared
        // landing or a refreshed page must never send the visitor off-site.
        const canGoBack = route?.session === roomRouteSession
            && route.roomId === getRoomIdFromUrl()
            && route.returnUrl
            && getRoomIdFromUrl(new URL(route.returnUrl)) === null;

        if (canGoBack) {
            pendingModalClose = { targetHash };
            window.history.back();
            return;
        }

        const url = clearRoomFromUrl(new URL(window.location.href));
        url.hash = targetHash || '#rooms';
        window.history.replaceState(historyStateWithoutRoom(), '', url.href);
        requestAnimationFrame(() => scrollToPageSection(url.hash));
    }

    const wasOpen = modal.classList.contains('open');
    const previousRoom = activeRoom;
    closeLightbox(false);
    modal.classList.remove('open');
    document.body.classList.remove('modal-open');
    activeRoom = null;
    document.title = pageTitle;

    if (wasOpen) {
        const fallback = [...grid.querySelectorAll('[data-room]')]
            .find(link => link.dataset.room === previousRoom?.id);
        const focusTarget = lastFocusedElement?.isConnected && lastFocusedElement !== document.body
            ? lastFocusedElement
            : fallback;
        focusTarget?.focus({ preventScroll: true });
    }
    modal.inert = true;
    modal.setAttribute('aria-hidden', 'true');
}

function updateLightbox() {
    if (!lightboxGallery.length || !activeRoom) return;
    const src = lightboxGallery[activeImageIndex];
    lightboxImage.src = src;
    lightboxImage.alt = src === activeRoom.poster
        ? `${activeRoom.name} — bảng thông tin phòng`
        : `${activeRoom.name} — ảnh ${activeImageIndex + 1}`;
    lightboxCaption.textContent = `${activeRoom.name} • ${activeRoom.address}`;
    lightboxCounter.textContent = `${activeImageIndex + 1} / ${lightboxGallery.length}`;
}

function openLightbox(index, trigger = null, images = activeGallery) {
    if (!images.length) return;
    lightboxGallery = images;
    activeImageIndex = Math.max(0, Math.min(Number(index) || 0, lightboxGallery.length - 1));
    const isPoster = images.length === 1 && images[0] === activeRoom?.poster;
    lightbox.classList.toggle('poster-view', isPoster);
    lightbox.querySelector('[data-lightbox-prev]').hidden = images.length < 2;
    lightbox.querySelector('[data-lightbox-next]').hidden = images.length < 2;
    lightbox.scrollTop = 0;
    lastLightboxTrigger = trigger || document.activeElement;
    updateLightbox();
    lightbox.inert = false;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    lightbox.querySelector('.lightbox-close').focus({ preventScroll: true });
}

function closeLightbox(restoreFocus = true) {
    if (!lightbox.classList.contains('open')) return;
    lightbox.classList.remove('open');
    lightboxImage.src = '';
    if (!modal.classList.contains('open')) document.body.classList.remove('modal-open');
    if (restoreFocus) lastLightboxTrigger?.focus({ preventScroll: true });
    lightbox.inert = true;
    lightbox.setAttribute('aria-hidden', 'true');
}

function changeLightboxImage(step) {
    if (!lightboxGallery.length) return;
    activeImageIndex = (activeImageIndex + step + lightboxGallery.length) % lightboxGallery.length;
    updateLightbox();
}

document.addEventListener('click', event => {
    const roomButton = event.target.closest('[data-room]');
    if (roomButton) {
        // Bảo vệ thêm nếu có link phòng tạm khóa cũ sót lại trong DOM.
        const linkedRoom = rooms.find(room => room.id === roomButton.dataset.room);
        if (!linkedRoom || isRoomUnavailable(linkedRoom)) {
            event.preventDefault();
            return;
        }
        // Leave Ctrl/Cmd-click, Shift-click and native link menus untouched.
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openRoom(roomButton.dataset.room);
        return;
    }

    const galleryButton = event.target.closest('[data-gallery-index]');
    if (galleryButton && modal.classList.contains('open')) {
        openLightbox(galleryButton.dataset.galleryIndex, galleryButton);
    }

    const posterButton = event.target.closest('[data-room-poster]');
    if (posterButton && modal.classList.contains('open') && activeRoom) {
        openLightbox(0, posterButton, [modalImage.src]);
    }

    const closeLightboxButton = event.target.closest('[data-close-lightbox]');
    if (closeLightboxButton) closeLightbox();

    if (event.target.closest('[data-lightbox-prev]')) changeLightboxImage(-1);
    if (event.target.closest('[data-lightbox-next]')) changeLightboxImage(1);

    const closeButton = event.target.closest('[data-close-modal]');
    if (closeButton) {
        const targetHash = closeButton.matches('a[href^="#"]')
            ? closeButton.getAttribute('href')
            : null;
        event.preventDefault();
        closeModal({ targetHash });
        return;
    }

    const branchLink = event.target.closest('[data-select-branch]');
    if (branchLink) {
        event.preventDefault();
        const targetCard = [...document.querySelectorAll('.branch-card')]
            .find(button => button.dataset.branch === branchLink.dataset.selectBranch);
        targetCard?.click();
    }

    const branchButton = event.target.closest('[data-branch]');

    if (branchButton?.classList.contains('branch-card')) {
        // Bao ve ca khi co script thu ba co gang click co so dang an.
        if (isBranchHidden(branchButton.dataset.branch)) {
            event.preventDefault();
            return;
        }
        roomRouteNotice.hidden = true;

        document
            .querySelectorAll('.branch-card')
            .forEach(btn => btn.classList.remove('active'));

        branchButton.classList.add('active');


        state.branch = branchButton.dataset.branch;


        state.tier = 'all';

        document
            .querySelectorAll('.filter-chip')
            .forEach(btn => btn.classList.remove('active'));

        document
            .querySelector('.filter-chip[data-tier="all"]')
            ?.classList.add('active');


        renderRooms();


        requestAnimationFrame(() => {
            document.querySelector('#rooms')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        });
    }

    const tierButton = event.target.closest('[data-tier]');
    if (tierButton?.classList.contains('filter-chip')) {
        roomRouteNotice.hidden = true;
        document.querySelectorAll('.filter-chip').forEach(btn => btn.classList.remove('active'));
        tierButton.classList.add('active');
        state.tier = tierButton.dataset.tier;
        renderRooms();
    }
});

document.addEventListener('keydown', event => {
    const activeDialog = lightbox.classList.contains('open')
        ? lightbox
        : (modal.classList.contains('open') ? modal : null);
    if (event.key === 'Tab' && activeDialog) {
        const focusable = [...activeDialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]')]
            .filter(element => element.getClientRects().length && !element.hidden);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (first && (event.shiftKey
            ? document.activeElement === first || !activeDialog.contains(document.activeElement)
            : document.activeElement === last || !activeDialog.contains(document.activeElement))) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
        }
    }
    if (lightbox.classList.contains('open')) {
        if (event.key === 'Escape') closeLightbox();
        if (event.key === 'ArrowLeft') changeLightboxImage(-1);
        if (event.key === 'ArrowRight') changeLightboxImage(1);
        return;
    }

    if (event.key === 'Escape' && modal.classList.contains('open')) closeModal();
});

const menuToggle = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('#mobile-menu');
menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    mobileMenu.hidden = isOpen;
});
mobileMenu.addEventListener('click', event => {
    if (event.target.matches('a')) {
        mobileMenu.hidden = true;
        menuToggle.setAttribute('aria-expanded', 'false');
    }
});

const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// Chi dem co so/phong/hang phong dang hien thi cho khach.
const visibleRooms = rooms.filter(room => !isRoomHidden(room));
const siteStats = {
    branches: new Set(visibleRooms.map(room => room.branch)).size,
    rooms: visibleRooms.length,
    tiers: new Set(visibleRooms.map(room => room.tierKey)).size
};
document.querySelectorAll('[data-site-stat]').forEach(element => {
    const value = siteStats[element.dataset.siteStat];
    if (value !== undefined) {
        element.textContent = element.dataset.siteStat === 'branches'
            ? String(value).padStart(2, '0')
            : String(value);
    }
});

document.querySelector('#year').textContent = new Date().getFullYear();
renderRooms();
syncRoomFromUrl();
