

const ROOM_IMAGES = {
    clause: [
        'assets/rooms_web/clause/clause-01.webp',
        'assets/rooms_web/clause/clause-03.webp',
        'assets/rooms_web/clause/clause-02.webp',
        'assets/rooms_web/clause/clause-04.webp',
        'assets/rooms_web/clause/clause-05.webp',
        'assets/rooms_web/clause/clause-06.webp',
        'assets/rooms_web/clause/clause-07.webp'
    ],


    vinyl: [
        "assets/rooms_web/vinyl/DSCF4185.webp",
        "assets/rooms_web/vinyl/IMG_6295.webp",
        "assets/rooms_web/vinyl/DSCF4097.webp",
        "assets/rooms_web/vinyl/DSCF4172.webp",
        "assets/rooms_web/vinyl/IMG_6292.webp",
        "assets/rooms_web/vinyl/IMG_6263.webp",
        "assets/rooms_web/vinyl/DSCF4000.jpg",
    ],


    dreamy: [
        'assets/rooms_web/dreamy/dreamy-01.webp',
        'assets/rooms_web/dreamy/dreamy-02.webp',
        'assets/rooms_web/dreamy/dreamy-03.webp',
        'assets/rooms_web/dreamy/dreamy-04.webp',
        'assets/rooms_web/dreamy/dreamy-05.webp',
        'assets/rooms_web/dreamy/dreamy-06.webp',
        'assets/rooms_web/dreamy/dreamy-07.webp'
    ],


    refined: [
        'assets/rooms_web/refined/DSCF3320.webp',
        'assets/rooms_web/refined/DSCF3331.webp',
        'assets/rooms_web/refined/DSCF3333.webp',
        'assets/rooms_web/refined/DSCF3341.webp',
        'assets/rooms_web/refined/DSCF3347.webp',
        'assets/rooms_web/refined/DSCF3350.webp',
        'assets/rooms_web/refined/DSCF3358.webp',
        'assets/rooms_web/refined/DSCF3366.webp',
        'assets/rooms_web/refined/DSCF3368.webp'
    ],


    playful: [
        'assets/rooms_web/playful/DSCF3214.webp',
        'assets/rooms_web/playful/DSCF3221.webp',
        'assets/rooms_web/playful/DSCF3224.webp',
        'assets/rooms_web/playful/DSCF3227.webp',
        'assets/rooms_web/playful/DSCF3232.webp',
        'assets/rooms_web/playful/DSCF3236.webp',
        'assets/rooms_web/playful/DSCF3244.webp',
        'assets/rooms_web/playful/DSCF3248.webp'
    ],


    thoughtful: [
        'assets/rooms_web/thoughtful/DSCF3431.webp',
        'assets/rooms_web/thoughtful/DSCF3434.webp',
        'assets/rooms_web/thoughtful/DSCF3446.webp',
        'assets/rooms_web/thoughtful/DSCF3457.webp',
        'assets/rooms_web/thoughtful/DSCF3463.webp',
        'assets/rooms_web/thoughtful/DSCF3485.webp',
        'assets/rooms_web/thoughtful/DSCF3488.webp',
        'assets/rooms_web/thoughtful/DSCF3489.webp',
        'assets/rooms_web/thoughtful/DSCF3532.webp'
    ]
};

// Cầu Giấy: mỗi phòng có 5 ảnh gallery; poster thông tin đặt riêng trong script.js.
['401', '402', '501', '502', '601', '701'].forEach(number => {
    // Phòng 501 dùng ảnh toàn cảnh làm đại diện, ảnh phòng tắm đặt cuối.
    const imageNumbers = number === '501' ? [3, 4, 2, 5, 1] : [1, 2, 3, 4, 5];
    ROOM_IMAGES[`cau-giay-${number}`] = imageNumbers.map(imageNumber =>
        `assets/rooms_web/cau-giay/${number}/${number}-${String(imageNumber).padStart(2, '0')}.webp`
    );
});

// Hoàn Kiếm 303 Bali: 10 ảnh, ảnh phòng ngủ toàn cảnh làm ảnh đại diện.
ROOM_IMAGES['hoan-kiem-303'] = Array.from({ length: 10 }, (_, index) =>
    `assets/rooms_web/hoan-kiem/303/303-${String(index + 1).padStart(2, '0')}.webp`
);

// Hoan Kiem: use the wide room overview as the cover; retain all 5 supplied photos.
ROOM_IMAGES['hoan-kiem-403'] = [2, 4, 5, 1, 3].map(imageNumber =>
    `assets/rooms_web/hoan-kiem/403/403-${String(imageNumber).padStart(2, '0')}.webp`
);
