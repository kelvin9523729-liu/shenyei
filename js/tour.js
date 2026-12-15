/* 分頁導引：按頁首「導引」鈕，逐步介紹目前分頁（框出位置＋說明）；不會自動跳出 */
(function () {
  'use strict';
  const XY = window.XY;
  const SEEN = 'xunyi-tour-seen';
  const OFF = 'xunyi-tour-off';
  const BACKUP = { sel: '.subbar', title: '備份與離線狀態', text: '「備份」把全部資料（含照片）匯出成一個檔案，手機可直接分享到 LINE 或雲端。旁邊顯示這台裝置能不能離線使用。' };

  /* ---------- 各分頁步驟 ---------- */
  const TOURS = {
    home: [
      { title: '歡迎使用巡邑營造工具箱', text: '工地巡查需要的工具都在這裡，資料存在這台裝置，沒有網路也能用。接下來用幾步帶你認識首頁。' },
      { sel: '.hero-top .site-chip', title: '切換／新增工地', text: '每個工地的資料分開保存。點這裡切換或新增工地；在工地清單中向左滑可編輯或刪除。' },
      { sel: '.stats', title: '今日概況', text: '檢查紀錄數、待改善與已逾期的缺失，一眼掌握。點數字可直接跳到對應頁面。' },
      { sel: '.tools', title: '工具清單', text: '自主檢查、缺失追蹤、平面圖、疊圖、鋼筋快查、施工日誌、進度表，點卡片進入。每個工具頁都有「導引」鈕可看說明。' },
      { sel: '.news', title: '最新更新', text: '每次改版的新功能都會列在這裡；按「查看全部更新」看完整紀錄。' },
      { sel: '.backup', title: '資料備份', text: '資料只存在這台裝置，建議定期「匯出」備份檔；換手機時用「匯入」還原。' },
      { sel: '[data-act="tour"]', title: '隨時再看導引', text: '忘記怎麼用時，按這個「導引」鈕就會再介紹一次目前這一頁。' },
    ],
    'self-check': [
      { sel: '.lang-tabs', title: '介面語言', text: '可切換中文、Tiếng Việt、English，方便外籍移工一起看。' },
      { sel: '.seg', title: '檢查表／已填紀錄', text: '「檢查表」是可填寫的範本清單；「已填紀錄」是填過的每一份檢查表。' },
      { sel: '.sc-tools', title: '搜尋與自訂', text: '用關鍵字找檢查表；「增加既有檢查表」複製範本再修改，「自訂空白檢查表」從零建立。' },
      { sel: '.chips', title: '依類別篩選', text: '假設工程、模板、鋼筋、混凝土…點一下只看該類別，數字是張數。' },
      { sel: '.sc-st', title: '填寫狀態', text: '顯示「未填」或最近一次「完成／有缺失」的日期，點日期可打開那份紀錄。' },
      { sel: '.sc-fill', title: '開始填表', text: '按「填表」建立一份新的檢查紀錄。' },
      BACKUP,
    ],
    'self-check/form': [
      { sel: '.sc-head', title: '填寫進度與存檔', text: '顯示已判定幾項；隨時可「預覽／列印」或「儲存」。' },
      { sel: '.sc-form .card.grid2', title: '基本資料', text: '檢查日期、位置、檢查時機（可複選施工前／中／完成）與檢查人員。' },
      { sel: '.sc-legend', title: '判定符號', text: '○ 合格、× 不合格、／ 不適用；★ 代表檢驗停留點，需檢驗合格才能進行下一步。' },
      { sel: '.quick', title: '快速判定', text: '全部合格時一鍵帶入，再個別修改不合格的項目。' },
      { sel: '.point .judge', title: '逐項判定', text: '點選判定結果，再點一次可取消。判為「不合格」的項目，儲存後會自動加入「缺失改善追蹤」。' },
      { sel: '.point .hold-btn', title: '檢驗停留點', text: '點 ★ 標成停留點，列印時會標註。' },
      { sel: '.point .pt-measure', title: '實際檢查情形', text: '填實測值或說明，可空白。' },
      { sel: '.point .pt-tools', title: '修改標準與施工照片', text: '「修改標準」只改這一份紀錄；「施工照片」可逐項拍照，列印時附在照片紀錄頁。' },
      { sel: '.signs', title: '簽名', text: '施工人員與工地主任直接在手機上手寫簽名。' },
      { sel: '.sticky-actions', title: '儲存與列印', text: '填完按「儲存」；「預覽／列印」可選列印語言並存成 PDF。' },
    ],
    'self-check/preview': [
      { sel: '#pv-lang', title: '列印語言', text: '中文、越文、中越對照、英文、中英對照，選了下方預覽會立即更新。' },
      { sel: '.pv-paper', title: '列印預覽', text: '第一頁是檢查表，之後是照片紀錄頁（照片＋項目、標準、結果、日期），每頁有頁碼。' },
      { sel: '#pv-print', title: '列印／存 PDF', text: '按下後在列印視窗選印表機，或選「另存為 PDF」。' },
    ],
    defects: [
      { sel: '.kpis', title: '狀態篩選', text: '未改善、已逾期、已改善、全部，點一下切換清單。' },
      { sel: '#fv', title: '依廠商篩選', text: '只看某個負責廠商的缺失，方便追蹤與通知。' },
      { sel: '#vendors', title: '廠商名單', text: '建立廠商名稱、工種與電話，新增缺失時可直接指定。' },
      { sel: '#print', title: '列印一覽表', text: '把目前清單印成 A4 缺失改善一覽表。' },
      { sel: '#add', title: '新增缺失', text: '手動新增缺失；自主檢查表判為「不合格」的項目也會自動出現在這裡。' },
      { sel: '.defect-list', title: '缺失清單', text: '點任一筆可補照片、改期限，改善後打開「已改善完成」並拍改善後照片。' },
      BACKUP,
    ],
    'plan-notes': [
      { sel: '#up', title: '上傳平面圖', text: '可上傳 JPG、PNG、WebP、SVG 或 PDF（取第 1 頁）；CAD 圖請先轉成 PDF。樓層與專業類別會依檔名自動判斷，也可自己修改。' },
      { sel: '.floor-h', title: '依樓層分組', text: '圖面按 RF → 1F → B1F 排列，同樓層的建築、結構、機電圖放在一起。' },
      { sel: '.plan-card', title: '圖面卡片', text: '彩色字是專業類別；圓形數字是標記數，藍色代表還有待改善，綠色代表全部完成。' },
      BACKUP,
    ],
    'plan-notes/plan': [
      { sel: '.plan-head', title: '圖面資料', text: '鉛筆可修改名稱、樓層與類別；垃圾桶刪除圖面。' },
      { sel: '.viewer-wrap', title: '看圖', text: '雙指或滾輪縮放、拖曳平移；右上角可放大、縮小、看全圖。' },
      { sel: '#addmode', title: '新增標記', text: '按下後點圖面上的位置，就能記下問題、照片與改善狀態。' },
      { sel: '.plan-page .seg', title: '篩選標記', text: '切換全部、待改善、已改善。' },
      { sel: '#plist', title: '標記清單', text: '點任一筆可在圖上定位並編輯內容。' },
    ],
    overlay: [
      { title: '疊圖比對', text: '以建築圖為底，最多再疊 4 張結構、機電、消防圖，找出管線、設備與梁柱打架的位置。' },
      { sel: '#add', title: '新增疊圖', text: '先選底圖（例如建築平面圖），進去後按「加一張圖」疊上其他圖。' },
      { sel: '.plan-card', title: '疊圖組', text: '點進去調整與輸出；卡片下方的色點是各疊圖的顏色。' },
      BACKUP,
    ],
    'overlay/set': [
      { sel: '.ov-layers', title: '圖層控制', text: '勾選＝顯示，拉桿＝深淺；最下方是底圖。' },
      { sel: '[data-adj]', title: '調整疊圖', text: '可換線條顏色、拖曳移動、微調比例、旋轉與位置，讓疊圖對準底圖。' },
      { sel: '#add-ly', title: '加一張圖', text: '最多疊 4 張，會自動用不同顏色。' },
      { sel: '.viewer-wrap', title: '比對畫面', text: '縮放、平移檢查衝突位置。' },
      { sel: '#export', title: '輸出', text: '把目前顯示的圖層合成一張含圖例的圖片，可分享或列印。' },
    ],
    rebar: [
      { sel: '.bar-picker', title: '選鋼筋號數', text: '點選 D10～D36 等號數。' },
      { sel: '#fcp', title: '混凝土強度', text: '依結構圖一般說明選 fc\'，或在「其他」直接輸入。' },
      { sel: '.special', title: '特殊條件', text: '保護層不足、輕質混凝土、環氧樹脂塗層時才需要調整。' },
      { sel: '#rb-body', title: '查詢結果', text: '伸展長度、搭接長度、彎鉤與保護層立即算好；結果僅供參考，請以設計圖說為準。' },
    ],
    'daily-log': [
      { sel: '.kpis', title: '日誌統計', text: '日誌篇數、累計出工人次與開工至今天數。' },
      { sel: '.log-new', title: '寫日誌', text: '選日期後按「寫這天的紀錄」，可補寫以前的日期；當天已寫過就會直接打開。' },
      { sel: '#range', title: '區間列印／PDF', text: '選一段日期一次印出，一天一頁，含照片紀錄。' },
      { sel: '#xlsx', title: '匯出 Excel', text: '把選定期間的日誌匯出成 Excel，方便彙整或交給業主。' },
      { sel: '.log-row', title: '日誌清單', text: '顯示日期、天氣、施作項目、出工人數與照片數；有異常會用橘色提醒。' },
      BACKUP,
    ],
    'daily-log/form': [
      { sel: '.log-head', title: '日期與天氣', text: '上午、下午天氣分開選。' },
      { sel: '#l-work', title: '今日施作項目', text: '前一天填的「明日預定」會自動帶入這裡。' },
      { sel: '#crew', title: '出工人數', text: '依工種填人數，合計自動計算；工種會沿用上一篇。' },
      { sel: '.safety', title: '工安檢查', text: '勾選今天完成的工安項目，列印時以 ■□ 呈現。' },
      { sel: '#l-iss', title: '異常與待處理', text: '記下需要追蹤的問題，清單頁會以橘色標示。' },
      { sel: '#l-tom', title: '明日預定', text: '明天新增日誌時會自動帶入「今日施作項目」。' },
      { sel: '#l-ph', title: '施工照片', text: '拍照或選照片，列印時附在照片紀錄。' },
      { sel: '.sticky-actions', title: '自動暫存', text: '輸入時就會自動存檔；也可按「儲存」或「列印」單日日誌。' },
    ],
    schedule: [
      { sel: '#tpl', title: '套用範本', text: '一鍵產生一般 RC 建築的 19 個工項，再依現場調整。' },
      { sel: '.sch-sum', title: '進度摘要', text: '預定與實際進度、超前或落後百分比，以及工期天數。' },
      { sel: '.kpis', title: '工項篩選', text: '全部、進行中、落後／逾期、已完成，點一下篩選。' },
      { sel: '.seg', title: '甘特圖／S 曲線', text: '切換甘特圖與預定 vs 實際的 S 曲線。' },
      { sel: '.sch-tools', title: '工具列', text: '日／週／月縮放、跳到今天、A3 列印、新增工項。' },
      { sel: '.gantt', title: '甘特圖', text: '點工項可更新完成百分比與起訖日；紅線是今天。' },
      BACKUP,
    ],
  };

  // 目前頁面對應的導引代號
  function tourKey() {
    const [, page = '', sub] = location.hash.split('/');
    const p = page || 'home';
    if (!sub) return p;
    if (p === 'self-check') return sub === 'preview' ? 'self-check/preview' : 'self-check/form';
    if (p === 'plan-notes') return 'plan-notes/plan';
    if (p === 'overlay') return 'overlay/set';
    if (p === 'daily-log') return 'daily-log/form';
    return p;
  }

  const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN)) || []; } catch (e) { return []; } };
  const markSeen = (k) => { const s = seen(); if (!s.includes(k)) { s.push(k); localStorage.setItem(SEEN, JSON.stringify(s)); } };

  /* ---------- 顯示 ---------- */
  let st = null; // { key, steps, i, els }
  const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };

  function end(done) {
    if (!st) return;
    markSeen(st.key);
    Object.values(st.els).forEach((e) => e && e.remove && e.remove());
    window.removeEventListener('resize', layout);
    window.removeEventListener('scroll', layout, true);
    document.removeEventListener('keydown', onKey);
    if (done) XY.toast('導引完成，隨時可按「導引」再看一次', 'ok');
    st = null;
  }

  function layout() {
    if (!st) return;
    const s = st.steps[st.i];
    const el = s.sel && document.querySelector(s.sel);
    const { hole, card } = st.els;
    const vw = innerWidth, vh = innerHeight;
    const cw = Math.min(340, vw - 24);
    card.style.width = cw + 'px';
    if (!visible(el)) {
      hole.classList.add('center');
      hole.style.cssText = `left:${vw / 2}px;top:${vh / 2}px;width:0;height:0`;
      card.style.left = (vw - cw) / 2 + 'px';
      card.style.top = Math.max(12, (vh - card.offsetHeight) / 2) + 'px';
      return;
    }
    hole.classList.remove('center');
    const r = el.getBoundingClientRect(), pad = 6;
    const top = Math.max(4, r.top - pad), bottom = Math.min(vh - 4, r.bottom + pad);
    hole.style.cssText = `left:${r.left - pad}px;top:${top}px;width:${r.width + pad * 2}px;height:${Math.max(0, bottom - top)}px`;
    const ch = card.offsetHeight;
    let y = bottom + 12;
    if (y + ch > vh - 12) y = top - ch - 12; // 下方放不下就放上方
    if (y < 12) y = Math.min(vh - ch - 12, Math.max(12, vh - ch - 12)); // 都放不下就貼底
    card.style.top = y + 'px';
    card.style.left = Math.min(vw - cw - 12, Math.max(12, r.left + r.width / 2 - cw / 2)) + 'px';
  }

  function draw() {
    const s = st.steps[st.i], n = st.steps.length, last = st.i === n - 1;
    const el = s.sel && document.querySelector(s.sel);
    st.els.card.innerHTML = `
      <div class="tour-top"><span class="tour-step">${st.i + 1} / ${n}</span><button class="tour-skip" data-t="skip">略過</button></div>
      <h3>${XY.esc(s.title)}</h3>
      <p>${XY.esc(s.text)}</p>
      <div class="tour-dots">${st.steps.map((_, j) => `<i class="${j === st.i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="tour-btns">
        ${st.i ? '<button class="btn ghost sm" data-t="prev">上一步</button>' : '<span></span>'}
        <button class="btn primary sm" data-t="${last ? 'done' : 'next'}">${last ? '完成' : '下一步'}</button>
      </div>`;
    if (visible(el)) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      layout();
      setTimeout(layout, 380);
    } else layout();
  }

  const go = (d) => {
    if (!st) return;
    let i = st.i + d;
    // 找不到元素且沒有說明價值的步驟（例如清單為空）直接跳過
    while (i > 0 && i < st.steps.length - 1 && st.steps[i].sel && !visible(document.querySelector(st.steps[i].sel))) i += d;
    st.i = Math.max(0, Math.min(st.steps.length - 1, i));
    draw();
  };
  function onKey(e) {
    if (!st) return;
    if (e.key === 'Escape') end();
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); st.i === st.steps.length - 1 ? end(true) : go(1); }
    else if (e.key === 'ArrowLeft') go(-1);
  }

  function start(key = tourKey()) {
    const steps = TOURS[key];
    if (!steps) { XY.toast('這一頁目前沒有導引'); return; }
    if (st) end();
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    const block = document.createElement('div'); block.className = 'tour-block';
    const hole = document.createElement('div'); hole.className = 'tour-hole';
    const card = document.createElement('div'); card.className = 'tour-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-live', 'polite');
    document.body.append(block, hole, card);
    st = { key, steps, i: 0, els: { block, hole, card } };
    card.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (!b) return;
      const t = b.dataset.t;
      if (t === 'next') go(1); else if (t === 'prev') go(-1); else end(t === 'done');
    });
    block.addEventListener('click', () => go(1));
    window.addEventListener('resize', layout);
    window.addEventListener('scroll', layout, true);
    document.addEventListener('keydown', onKey);
    // 第一步若找不到元素就往後找
    if (steps[0].sel && !visible(document.querySelector(steps[0].sel))) { st.i = -1; go(1); } else draw();
  }

  /* 已取消進入分頁時自動導引，只在按「導引」鈕時顯示 */
  const auto = () => {};
  window.addEventListener('hashchange', () => { if (st) end(); });

  XY.tour = { start, auto, reset: () => { localStorage.removeItem(SEEN); localStorage.removeItem(OFF); }, TOURS };
})();
