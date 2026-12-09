/* 自主檢查表：介面與列印用語（中文／越南文／英文），以及類別與檢查表名稱翻譯
   檢查點內容（項目、標準）目前只有中文，列印時維持中文 */
(function () {
  'use strict';
  const XY = window.XY;

  const L = {
    title: ['自主檢查表', 'Phiếu tự kiểm tra', 'Self-Inspection Checklist'],
    tplTab: ['檢查表', 'Phiếu kiểm tra', 'Checklists'],
    recTab: ['已填紀錄', 'Đã kiểm tra', 'Records'],
    search: ['搜尋檢查項目', 'Tìm hạng mục', 'Search'],
    addExist: ['增加既有檢查表', 'Thêm từ mẫu có sẵn', 'Copy a checklist'],
    addBlank: ['自訂空白檢查表', 'Tạo phiếu trống', 'New blank checklist'],
    all: ['全部', 'Tất cả', 'All'],
    cat: ['類別', 'Loại', 'Category'],
    item: ['檢查項目', 'Hạng mục kiểm tra', 'Inspection item'],
    status: ['狀態', 'Trạng thái', 'Status'],
    fill: ['填表', 'Điền', 'Fill'],
    notFilled: ['未填', 'Chưa điền', 'Not filled'],
    done: ['完成', 'Hoàn thành', 'Done'],
    hasNg: ['有缺失', 'Có lỗi', 'Issues'],
    points: ['個檢查點', 'điểm kiểm tra', 'points'],
    noMatch: ['找不到符合的檢查表', 'Không tìm thấy', 'No checklist found'],
    project: ['工程名稱', 'Tên công trình', 'Project'],
    checklist: ['檢查表', 'Phiếu kiểm tra', 'Checklist'],
    date: ['檢查日期', 'Ngày kiểm tra', 'Date'],
    location: ['檢查位置', 'Vị trí kiểm tra', 'Location'],
    locPh: ['例如：3F C3–D4 柱', 'VD: Tầng 3, cột C3–D4', 'e.g. 3F, column C3–D4'],
    timing: ['檢查時機', 'Thời điểm kiểm tra', 'Timing'],
    before: ['施工前', 'Trước thi công', 'Before'],
    during: ['施工中', 'Trong thi công', 'During'],
    after: ['施工完成', 'Sau thi công', 'After'],
    inspector: ['檢查人員', 'Người kiểm tra', 'Inspector'],
    namePh: ['姓名', 'Họ tên', 'Name'],
    marked: ['已標記', 'Đã đánh dấu', 'Marked'],
    items: ['項', 'mục', 'items'],
    preview: ['預覽／列印', 'Xem / In', 'Preview / Print'],
    save: ['儲存', 'Lưu', 'Save'],
    ok: ['合格', 'Đạt', 'Pass'],
    ng: ['不合格', 'Không đạt', 'Fail'],
    na: ['不適用', 'Không áp dụng', 'N/A'],
    hold: ['檢驗停留點', 'Điểm dừng kiểm tra', 'Hold point'],
    std: ['規定標準', 'Tiêu chuẩn', 'Standard'],
    mgmtStd: ['管理標準', 'Tiêu chuẩn quản lý', 'Standard'],
    stdEdited: ['已修改', 'đã sửa', 'edited'],
    editStd: ['修改標準', 'Sửa tiêu chuẩn', 'Edit standard'],
    actual: ['實際檢查情形', 'Tình trạng thực tế', 'Actual condition'],
    optional: ['可空白', 'có thể để trống', 'optional'],
    result: ['檢查結果', 'Kết quả', 'Result'],
    photos: ['施工照片', 'Ảnh thi công', 'Photos'],
    allOk: ['全部合格', 'Tất cả đạt', 'All pass'],
    clear: ['清除', 'Xóa', 'Clear'],
    quick: ['快速判定', 'Chọn nhanh', 'Quick'],
    addPt: ['增加檢查點', 'Thêm điểm kiểm tra', 'Add item'],
    otherPhotos: ['其他現場照片', 'Ảnh hiện trường khác', 'Other site photos'],
    remark: ['備註／缺失說明', 'Ghi chú / mô tả lỗi', 'Remarks'],
    sign: ['簽名', 'Chữ ký', 'Signatures'],
    worker: ['施工人員', 'Công nhân thi công', 'Worker'],
    chief: ['工地主任', 'Chỉ huy trưởng', 'Site manager'],
    tapSign: ['點此簽名', 'Chạm để ký', 'Tap to sign'],
    no: ['項次', 'STT', 'No.'],
    photoRecord: ['照片紀錄', 'Ảnh ghi nhận', 'Photo record'],
    photoNo: ['照片編號', 'Số ảnh', 'Photo No.'],
    photoDate: ['拍照日期', 'Ngày chụp', 'Date taken'],
    page: ['頁', 'Trang', 'Page'],
    printLang: ['列印語言', 'Ngôn ngữ in', 'Print language'],
    print: ['列印', 'In', 'Print'],
    remarkShort: ['備註', 'Ghi chú', 'Remarks'],
  };
  const CATS = {
    假設工程: ['Công trình tạm', 'Temporary works'], 基礎工程: ['Công trình móng', 'Foundation works'], 模板: ['Cốp pha', 'Formwork'],
    鋼筋: ['Cốt thép', 'Rebar'], 混凝土: ['Bê tông', 'Concrete'], 裝修: ['Hoàn thiện', 'Finishing'], 門窗外牆: ['Cửa & tường ngoài', 'Doors, windows & facade'],
    防水: ['Chống thấm', 'Waterproofing'], 機電設備: ['Cơ điện', 'MEP'], 工安環保: ['An toàn & môi trường', 'Safety & environment'], 自訂: ['Tự tạo', 'Custom'],
  };
  const NAMES = {
    放樣: ['Định vị', 'Setting out'], 施工圍籬: ['Hàng rào công trường', 'Site hoarding'], 施工架搭設: ['Lắp dựng giàn giáo', 'Scaffolding erection'],
    土方開挖: ['Đào đất', 'Excavation'], 基礎: ['Móng', 'Foundation'], 回填夯實: ['Lấp đất và đầm chặt', 'Backfill & compaction'],
    柱模板: ['Cốp pha cột', 'Column formwork'], 梁模板: ['Cốp pha dầm', 'Beam formwork'], 板模板: ['Cốp pha sàn', 'Slab formwork'], 拆模: ['Tháo cốp pha', 'Formwork removal'],
    柱鋼筋: ['Cốt thép cột', 'Column rebar'], 梁鋼筋: ['Cốt thép dầm', 'Beam rebar'], 板鋼筋: ['Cốt thép sàn', 'Slab rebar'], 牆鋼筋: ['Cốt thép tường', 'Wall rebar'],
    混凝土澆置: ['Đổ bê tông', 'Concrete pouring'], 混凝土養護: ['Bảo dưỡng bê tông', 'Concrete curing'],
    輕隔間: ['Vách ngăn nhẹ', 'Lightweight partition'], 天花板: ['Trần', 'Ceiling'], 水泥粉刷: ['Trát vữa xi măng', 'Cement plastering'], 磁磚: ['Ốp lát gạch', 'Tiling'], 油漆: ['Sơn', 'Painting'],
    鋁門窗: ['Cửa nhôm', 'Aluminium doors & windows'], 帷幕牆: ['Tường kính', 'Curtain wall'], 屋頂防水: ['Chống thấm mái', 'Roof waterproofing'], 浴廁防水: ['Chống thấm nhà vệ sinh', 'Bathroom waterproofing'],
    'RC 水電配管': ['Đi ống điện nước trong BTCT', 'MEP conduits in RC'], 給水管試壓: ['Thử áp ống cấp nước', 'Water pipe pressure test'], 排水管試水: ['Thử nước ống thoát', 'Drain pipe water test'],
    絕緣電阻測試: ['Đo điện trở cách điện', 'Insulation resistance test'], 接地系統: ['Hệ thống tiếp địa', 'Earthing system'],
    每日工安巡查: ['Tuần tra an toàn hằng ngày', 'Daily safety patrol'], 環境保護: ['Bảo vệ môi trường', 'Environmental protection'],
  };
  const IDX = { zh: 0, vi: 1, en: 2 };

  /* 單一語言：t('ok','vi') */
  const t = (k, lang = 'zh') => (L[k] ? L[k][IDX[lang]] || L[k][0] : k);
  /* 列印模式：zh / vi / en / zh-vi / zh-en；雙語時中文在上、外文小字在下 */
  const p = (k, mode, inline) => {
    const [a, b] = mode.split('-');
    if (!b) return t(k, a);
    return inline ? `${t(k, 'zh')} / ${t(k, b)}` : `${t(k, 'zh')}<br><span class="pr-tr">${t(k, b)}</span>`;
  };
  const tr = (dict, zh, lang) => (lang === 'zh' || !dict[zh] ? zh : dict[zh][lang === 'vi' ? 0 : 1]);
  const pm = (dict, zh, mode) => {
    const [a, b] = mode.split('-');
    if (!b) return tr(dict, zh, a);
    const o = tr(dict, zh, b);
    return o === zh ? zh : `${zh}<br><span class="pr-tr">${o}</span>`;
  };

  XY.ck = {
    t, p,
    cat: (zh, lang) => tr(CATS, zh, lang),
    name: (zh, lang) => tr(NAMES, zh, lang),
    pCat: (zh, mode) => pm(CATS, zh, mode),
    pName: (zh, mode) => pm(NAMES, zh, mode),
    LANGS: [['zh', '中文'], ['vi', 'Tiếng Việt'], ['en', 'English']],
    PRINT_LANGS: [['zh', '中文'], ['vi', 'Tiếng Việt'], ['zh-vi', '中越對照'], ['en', 'English'], ['zh-en', '中英對照']],
  };
})();
