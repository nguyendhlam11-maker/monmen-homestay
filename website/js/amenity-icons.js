'use strict';

/**
 * MonMen amenities — white outline pictograms inspired by the supplied room poster.
 * SVGs are bundled locally, so icons work even if a guest's phone is offline.
 * All names and prices still come from script.js's existing room data.
 */
const AMENITY_ICON_PATHS = Object.freeze({
    tv: '<rect x="2.5" y="4" width="19" height="14" rx="2"/><path d="M7 21h10M12 18v3"/><path d="M7.5 8.5h9"/>',
    bath: '<path d="M3 12h18v2a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7v-2Z"/><path d="M6 12V6a3 3 0 0 1 6 0v1M10 7h4M6 21l-1 1M18 21l1 1"/>',
    bed: '<rect x="3" y="12" width="18" height="7" rx="1"/><path d="M3 15V8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v7M7 12V9h4v3m2 0V9h4v3M4 19v2M20 19v2"/>',
    kitchen: '<path d="M3 11h18v10H3zM3 11V5h18v6M8 5V3m9 2V3M3 14h18M8 14v7M16 14v7M5 8h4m4 0h6"/><circle cx="5.5" cy="12.8" r=".5" fill="currentColor" stroke="none"/><circle cx="14" cy="12.8" r=".5" fill="currentColor" stroke="none"/>',
    heater: '<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M7 10v8m3-8v8m4-8v8m3-8v8M8 3c2 1 0 2 0 3m4-3c2 1 0 2 0 3m4-3c2 1 0 2 0 3"/>',
    balcony: '<rect x="3" y="3" width="18" height="13" rx="1"/><path d="M12 3v13M3 10h18M2 18h20M5 18v3m5-3v3m5-3v3m4-3v3"/><path d="m6 7 2-2"/>',
    area: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="m8 8 8 8m0-8-8 8m-1-5V7h4m2 10h4v-4"/>',
    projector: '<rect x="3" y="8" width="18" height="10" rx="2"/><circle cx="14" cy="13" r="3"/><path d="M6 13h2M8 18v2m8-2v2M7 5h10"/>',
    vinyl: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M4 12a8 8 0 0 1 8-8m8 8a8 8 0 0 1-8 8"/>',
    mirror: '<rect x="6" y="2" width="12" height="17" rx="6"/><path d="M12 19v3M8 22h8M9 6c-1 1-2 3-2 5"/>',
    window: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M12 3v18M3 12h18M6 6l2-2"/>',
    coffee: '<path d="M4 9h13v5a6 6 0 0 1-12 0V9Z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2M3 21h17M8 3c-2 2 2 3 0 5m5-5c-2 2 2 3 0 5"/>',
    parking: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 18V6h4a4 4 0 0 1 0 8H9"/>',
    robe: '<path d="m8 3-3 2-3 8 4 2 2-4v10h8V11l2 4 4-2-3-8-3-2-4 5-4-5Z"/><path d="M8 3l4 8 4-8m-9 12h10m-4-3 4 5"/>',
    fridge: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M6 11h12M9 5v3m0 6v3"/>',
    game: '<path d="M7 8h10a5 5 0 0 1 4.8 4l.8 5a2 2 0 0 1-3.2 2l-3.2-2H8l-3.2 2a2 2 0 0 1-3.2-2l.8-5A5 5 0 0 1 7 8Z"/><path d="M7 12v5m-2.5-2.5h5M16 13h.01M19 15h.01"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="16" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="8" cy="16" r="1" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="1" fill="currentColor" stroke="none"/>',
    sofa: '<path d="M5 11V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4"/><path d="M3 11h2a2 2 0 0 1 2 2v3h10v-3a2 2 0 0 1 2-2h2v8H3v-8ZM5 19v2m14-2v2"/>',
    table: '<path d="M3 9h18v3H3zM6 12l-2 9m14-9 2 9M8 6h8"/>',
    elevator: '<rect x="3" y="2" width="18" height="20" rx="1"/><path d="M12 2v20M6 8l2-2 2 2M8 6v6m6 4 2 2 2-2m-2-4v6"/>',
    key: '<circle cx="8" cy="9" r="5"/><path d="m11.5 12.5 9 9M17 18l2-2m-5 0 2-2"/>',
    sunset: '<path d="M2 18h20M3 22h18M6 18a6 6 0 0 1 12 0M12 2v3m-7 2 2 2m10-2-2 2M2 13h3m14 0h3"/>',
    chair: '<path d="M5 16V8a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v8M5 16h14v4H5zM7 20v2m10-2v2"/>',
    home: '<path d="m3 10 9-7 9 7v11H3V10Z"/><path d="M9 21v-8h6v8"/>',
    dryer: '<path d="M4 6h9a4 4 0 0 1 0 8H9l-1 7H5l1-7H4a4 4 0 0 1 0-8Z"/><circle cx="12" cy="10" r="1.5"/><path d="M19 8h3M19 11h3M19 14h2"/>',
    makeup: '<path d="M7 9h4v12H7zM8 9V5h2v4M8 5l1-2 1 2"/><rect x="13" y="14" width="8" height="7" rx="2"/><path d="M14 14v-2h6v2M17 3l3 3-4 4-3-3z"/>',
    sparkle: '<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2Z"/>'
});

function amenityIconType(label) {
    const text = String(label).toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    if (/phong.*m[²2]|\bm[²2]\b/.test(text)) return 'area';
    if (/bon tam/.test(text)) return 'bath';
    if (/may chieu|projector/.test(text) && !/tv/.test(text)) return 'projector';
    if (/tv|tivi|netflix|youtube/.test(text)) return 'tv';
    if (/lo suoi/.test(text)) return 'heater';
    if (/ban cong/.test(text)) return 'balcony';
    if (/ghe luoi/.test(text)) return 'chair';
    if (/sofa/.test(text)) return 'sofa';
    if (/giuong|bed/.test(text)) return 'bed';
    if (/bep|dung cu bep/.test(text)) return 'kitchen';
    if (/tu lanh/.test(text)) return 'fridge';
    if (/cafe|coffee/.test(text)) return 'coffee';
    if (/dia than/.test(text)) return 'vinyl';
    if (/guong/.test(text)) return 'mirror';
    if (/cua so/.test(text)) return 'window';
    if (/ban an/.test(text)) return 'table';
    if (/cho de xe|do xe/.test(text)) return 'parking';
    if (/ao choang/.test(text)) return 'robe';
    if (/check.in/.test(text)) return 'key';
    if (/thang may/.test(text)) return 'elevator';
    if (/hoang hon|sunset/.test(text)) return 'sunset';
    if (/may say/.test(text)) return 'dryer';
    if (/tay trang/.test(text)) return 'makeup';
    if (/boardgame|table football/.test(text)) return 'dice';
    if (/ps4|nintendo|game/.test(text)) return 'game';
    return 'sparkle';
}

function amenityIconMarkup(label) {
    const path = AMENITY_ICON_PATHS[amenityIconType(label)];
    return `<svg class="amenity-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" role="presentation" aria-hidden="true" focusable="false">${path}</svg>`;
}
