// MONMEN HOMESTAY - CAU HINH HIEN/AN CO SO
// Mac dinh: AN HOAN TOAN co so 35 Nguyen Binh Khiem khoi website.
// De MO LAI co so va ca 4 phong, chi can sua:
//     hiddenBranches: ['binh-khiem'],  ->  hiddenBranches: [],
// Cap nhat ca MONMEN_CLOSED_BRANCHES trong Apps Script, chay monmenSetupCalendars
// neu mo them phong, roi deploy lai Apps Script va website.
// Neu chi muon HIEN nhung TAM KHOA dat phong:
//     hiddenBranches: [], pausedBranches: ['binh-khiem']
// Giu nguyen tat ca ma phong, hinh anh, bang gia trong source code.
window.MONMEN_SITE_CONFIG = {
    hiddenBranches: ['binh-khiem'],
    pausedBranches: []
};
