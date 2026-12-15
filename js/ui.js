/* 巡邑營造工具箱：介面共用元件（圖示、吉祥物、路由、對話框、簽名板、圖片處理） */
(function () {
  'use strict';
  const XY = window.XY;
  const esc = XY.esc;

  /* ---------- SVG 圖示（線條風格，統一 24×24） ---------- */
  const P = {
    check: '<path d="M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1z"/><path d="M8 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H16"/><path d="m8.5 13 2.3 2.3L15.5 10.6"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/><circle cx="18.5" cy="18" r="2.5"/><path d="M18.5 16.8v1.4"/>',
    pin: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/><circle cx="15" cy="11" r="2.2" fill="currentColor" stroke="none"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
    rebar: '<path d="M4 20 20 4"/><path d="M7.5 20.5 20.5 7.5" opacity=".55"/><path d="m6 15 3 3M9 12l3 3M12 9l3 3M15 6l3 3"/>',
    log: '<path d="M6 3h11a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M5 18a2 2 0 0 1 2-2h12"/><circle cx="12" cy="9" r="2.3"/><path d="M12 4.8v.9M12 12.3v.9M7.8 9h.9M15.3 9h.9"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    back: '<path d="m15 6-6 6 6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    building: '<path d="M4 21V5l8-2v18M12 8h8v13"/><path d="M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2M2 21h20"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
    zoomIn: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5M8.5 11h5M11 8.5v5"/>',
    zoomOut: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5M8.5 11h5"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3.2 3.2 0 0 1 0 6.2M18 14.3c1.8.8 3 2.6 3 5.7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    pen: '<path d="M3 21c3-1 4-3 6-3s2 2 4 2 3-2 5-2"/><path d="m14 4 4 4-7 7H7v-4z"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    shield: '<path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    megaphone: '<path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path d="M7.5 15l1.2 4.2"/>',
    gantt: '<path d="M3.5 4v16h17"/><rect x="6.5" y="5.5" width="8" height="3" rx="1.2"/><rect x="10" y="10.5" width="8.5" height="3" rx="1.2"/><rect x="8" y="15.5" width="5.5" height="3" rx="1.2"/>',
    chart: '<path d="M3.5 4v16h17"/><path d="M6.5 17c3-.5 4.5-3 6-6.5S16 5 19.5 5"/><circle cx="12.5" cy="10.5" r="1.3"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    scanDoc: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M9 7.5h4l2.5 2.5v6.5H9z"/><path d="M13 7.5V10h2.5"/>',
    scanText: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 9h8M8 12h8M8 15h5"/>',
    image: '<rect x="6.5" y="7" width="14" height="12" rx="2"/><path d="M3.5 15V6a2 2 0 0 1 2-2h11"/><circle cx="11" cy="11" r="1.4"/><path d="m7 18 4.5-4 3 2.5 2.5-2 3.5 3"/>',
    file: '<path d="M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 8-7 8-3 0-4.6-1.6-6-4l-1.8-3.2a1.4 1.4 0 0 1 2.4-1.4L8 15"/>',
  };
  XY.icon = (name, cls = '') =>
    `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

  /* ---------- LOGO：飛彈抱住「巡邑」 ----------
     飛彈斜向（彈頭朝左上、尾焰朝右下），從彈身伸出手臂把「巡邑」兩字抱在懷裡 */
  XY.logoSVG = (opts = {}) => `
    <defs>
      <linearGradient id="k-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7C8BFF"/><stop offset=".45" stop-color="#4D5BF0"/><stop offset="1" stop-color="#2B379C"/></linearGradient>
      <linearGradient id="k-nose" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB089"/><stop offset=".5" stop-color="#FF7A45"/><stop offset="1" stop-color="#D9461A"/></linearGradient>
      <linearGradient id="k-fin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8A5B"/><stop offset="1" stop-color="#C93C15"/></linearGradient>
      <linearGradient id="k-flame" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".35" stop-color="#FFB547"/><stop offset="1" stop-color="#F0592A" stop-opacity="0"/></linearGradient>
      <linearGradient id="k-text" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3D2"/><stop offset=".5" stop-color="#FF8A5B"/><stop offset="1" stop-color="#E04420"/></linearGradient>
      <linearGradient id="k-arm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6B7BFF"/><stop offset="1" stop-color="#3442B8"/></linearGradient>
      <radialGradient id="k-glass" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#E9FBFF"/><stop offset=".55" stop-color="#7FD8F0"/><stop offset="1" stop-color="#2B8FB8"/></radialGradient>
      <filter id="k-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#0B1230" flood-opacity=".38"/></filter>
    </defs>
    ${opts.noShadow ? '' : '<ellipse cx="118" cy="204" rx="92" ry="6" fill="#0B1230" opacity=".22"/>'}
    <g filter="url(#k-sh)">
      <!-- 速度線 -->
      <g class="k-speed" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".5">
        <path d="M212 168l22 14M196 184l16 10M228 150l18 12"/>
      </g>
      <!-- 飛彈本體 -->
      <g transform="translate(140 76) rotate(35)">
        <path class="k-flame" d="M82 -12C100 -12 116 -5 132 0C116 5 100 12 82 12Z" fill="url(#k-flame)"/>
        <path d="M48 20L80 50H92L74 20Z" fill="url(#k-fin)"/>
        <rect x="-54" y="-22" width="134" height="44" rx="12" fill="url(#k-body)"/>
        <rect x="76" y="-16" width="10" height="32" rx="3" fill="#202A70"/>
        <path d="M-92 0C-80 -18 -68 -22 -50 -22V22C-68 22 -80 18 -92 0Z" fill="url(#k-nose)"/>
        <path d="M-84 -6C-76 -15 -66 -18 -56 -18" stroke="#FFE3D2" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".9"/>
        <rect x="-50" y="-22" width="7" height="44" fill="#FFFFFF" opacity=".9"/>
        <rect x="52" y="-22" width="6" height="44" fill="#FFFFFF" opacity=".75"/>
        <path d="M-40 -14H70" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".28"/>
        <path d="M48 -20L80 -50H92L74 -20Z" fill="url(#k-fin)"/>
        <path d="M34 4L62 26H72L58 4Z" fill="#FFB089" opacity=".95"/>
        <!-- 舷窗 -->
        <circle cx="-22" cy="-2" r="11" fill="#202A70"/>
        <circle cx="-22" cy="-2" r="8" fill="url(#k-glass)"/>
        <circle cx="-25" cy="-5" r="2.4" fill="#FFFFFF"/>
        <circle cx="6" cy="-2" r="5" fill="#202A70" opacity=".55"/>
        <circle cx="24" cy="-2" r="5" fill="#202A70" opacity=".55"/>
      </g>
      <!-- 手臂：由彈身伸出，繞過字的右側 -->
      <path d="M120 92C146 100 166 122 162 152" stroke="#1B2559" stroke-width="19" stroke-linecap="round" fill="none"/>
      <path d="M120 92C146 100 166 122 162 152" stroke="url(#k-arm)" stroke-width="13" stroke-linecap="round" fill="none"/>
      <!-- 巡邑 -->
      <text x="84" y="186" text-anchor="middle" font-family="'Noto Sans TC','Microsoft JhengHei','PingFang TC',sans-serif" font-weight="900" font-size="64" letter-spacing="2"
        fill="url(#k-text)" stroke="#1B2559" stroke-width="9" stroke-linejoin="round" paint-order="stroke">巡邑</text>
      <!-- 手掌與手指扣住字 -->
      <ellipse cx="162" cy="164" rx="17" ry="20" fill="#1B2559"/>
      <ellipse cx="162" cy="164" rx="13" ry="16" fill="url(#k-arm)"/>
      <g stroke="#1B2559" stroke-width="2.5">
        <rect x="136" y="146" width="24" height="10" rx="5" fill="#5F6DFF"/>
        <rect x="134" y="158" width="26" height="10" rx="5" fill="#5463F5"/>
        <rect x="136" y="170" width="24" height="10" rx="5" fill="#4654DE"/>
      </g>
      <!-- 另一隻手從下方托住 -->
      <path d="M34 196C60 206 120 206 150 194" stroke="#1B2559" stroke-width="15" stroke-linecap="round" fill="none"/>
      <path d="M34 196C60 206 120 206 150 194" stroke="url(#k-arm)" stroke-width="9" stroke-linecap="round" fill="none"/>
      <circle cx="30" cy="192" r="9" fill="#1B2559"/><circle cx="30" cy="192" r="6" fill="#6B7BFF"/>
    </g>`;

  XY.mascot = (size = 150) => `
  <svg class="mascot" width="${Math.round(size * 1.25)}" height="${size}" viewBox="0 0 250 212" role="img" aria-label="巡邑營造 LOGO：飛彈抱住巡邑二字">${XY.logoSVG()}</svg>`;

  /* ---------- 工具清單（首頁卡片與頁首共用） ---------- */
  XY.tools = [
    { id: 'self-check', name: '自主檢查表', desc: '施工自主檢查・逐項判定・手寫簽名・列印 PDF', icon: 'check', tone: 'indigo' },
    { id: 'defects', name: '缺失改善追蹤', desc: '檢查表打 ✕ 自動列管・負責廠商・期限・一覽表列印', icon: 'flag', tone: 'coral' },
    { id: 'plan-notes', name: '平面圖巡查筆記', desc: '在平面圖上點位置記問題・照片・改善狀態', icon: 'pin', tone: 'teal' },
    { id: 'overlay', name: '疊圖比對', desc: '建築、機電、結構圖疊在一起・找出衝突位置', icon: 'layers', tone: 'violet' },
    { id: 'rebar', name: '鋼筋快查', desc: '號數 × 混凝土強度 → 伸展、搭接、彎鉤、保護層', icon: 'rebar', tone: 'steel' },
    { id: 'daily-log', name: '施工日誌', desc: '天氣・出工人數・機具材料・工安檢查・照片列印', icon: 'log', tone: 'amber' },
    { id: 'schedule', name: '施工進度表', desc: '工項甘特圖・預定 vs 實際進度・落後提醒・S 曲線・A3 列印', icon: 'gantt', tone: 'rose' },
  ];

  /* ---------- 路由 ---------- */
  const routes = {};
  XY.route = (name, fn) => (routes[name] = fn);
  XY.go = (hash) => { location.hash = hash; };
  XY.render = async () => {
    const raw = location.hash.replace(/^#\/?/, '');
    const [name, ...rest] = raw.split('/');
    const fn = routes[name || ''] || routes[''];
    const app = document.getElementById('app');
    // 換頁時清掉前一頁留下的浮動提示（例如進度表的說明框）
    document.querySelectorAll('.g-tip').forEach((el) => el.remove());
    window.scrollTo(0, 0);
    app.classList.remove('page-enter');
    void app.offsetWidth;
    app.classList.add('page-enter');
    const tool = XY.tools.find((t) => t.id === name);
    document.title = tool ? `${tool.name}｜巡邑營造工具箱` : '巡邑營造工具箱';
    await fn(app, rest.map(decodeURIComponent));
  };

  /* 子頁共用頁首 */
  XY.pageHeader = (title, opts = {}) => {
    const tool = XY.tools.find((t) => t.name === title) || {};
    const site = XY.store.site();
    return `
    <header class="topbar tone-${tool.tone || 'indigo'}">
      <a class="topbar-back" href="${opts.back || '#/'}" aria-label="返回">${XY.icon('back')}</a>
      <div class="topbar-title">
        <span class="topbar-ico">${XY.icon(tool.icon || 'check')}</span>
        <h1>${esc(title)}</h1>
      </div>
      ${opts.noSite ? '<span></span>' : `<button class="site-chip" data-act="switch-site">${XY.icon('building')}<span>${esc(site ? site.name : '選擇工地')}</span></button>`}
    </header>
    <div class="subbar">
      <button class="btn ghost sm" data-act="backup">${XY.icon('save')}備份</button>
      <button class="btn ghost sm tour-btn" data-act="tour">${XY.icon('info')}導引</button>
      ${XY.offlinePill()}
    </div>
    ${XY.backupPills ? XY.backupPills() : ''}`;
  };

  /* 離線狀態膠囊：已快取＝可離線使用；http 開啟＝需連線 */
  XY.offlinePill = () => {
    const ready = XY.pwa && XY.pwa.offlineReady;
    const cls = ready ? 'ok' : window.isSecureContext ? 'wait' : 'no';
    const txt = ready ? '✓ 可離線使用' : window.isSecureContext ? '離線功能準備中' : '需連線使用（http）';
    return `<span class="off-pill ${cls}">${txt}</span>`;
  };

  /* 備份、匯入、備份提醒、空間提醒：見 js/backup.js */

  /* 頁首「切換工地」「備份」事件（全域委派） */
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-act="switch-site"]')) XY.siteDialog();
    if (e.target.closest('[data-act="backup"]')) XY.backup();
    if (e.target.closest('[data-act="space"]')) XY.spaceDialog();
    if (e.target.closest('[data-act="tour"]') && XY.tour) XY.tour.start();
  });

  /* ---------- 對話框 ---------- */
  XY.modal = ({ title, body, actions = [], wide = false, onMount }) =>
    new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'modal-wrap';
      wrap.innerHTML = `
        <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
          <div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="關閉">${XY.icon('close')}</button></div>
          <div class="modal-body">${body}</div>
          ${actions.length ? `<div class="modal-foot">${actions
            .map((a, i) => `<button class="btn ${a.cls || (i === actions.length - 1 ? 'primary' : 'ghost')}" data-i="${i}">${esc(a.label)}</button>`)
            .join('')}</div>` : ''}
        </div>`;
      document.body.appendChild(wrap);
      requestAnimationFrame(() => wrap.classList.add('show'));
      const close = (val) => {
        wrap.classList.remove('show');
        setTimeout(() => wrap.remove(), 200);
        resolve(val);
      };
      wrap.addEventListener('click', (e) => {
        if (e.target === wrap || e.target.closest('[data-close]')) return close(null);
        const b = e.target.closest('.modal-foot [data-i]');
        if (!b) return;
        const a = actions[+b.dataset.i];
        if (a.onClick) {
          const r = a.onClick(wrap);
          if (r === false) return;
          return close(r === undefined ? a.value : r);
        }
        close(a.value);
      });
      if (onMount) onMount(wrap, close);
      const f = wrap.querySelector('input,textarea,select');
      if (f) setTimeout(() => f.focus(), 120);
    });

  XY.confirm = (msg, okLabel = '確定', danger = false) =>
    XY.modal({
      title: '請確認',
      body: `<p class="muted">${esc(msg)}</p>`,
      actions: [{ label: '取消', value: false }, { label: okLabel, value: true, cls: danger ? 'danger' : 'primary' }],
    });

  XY.toast = (msg, type = '') => {
    let box = document.querySelector('.toasts');
    if (!box) {
      box = document.createElement('div');
      box.className = 'toasts';
      document.body.appendChild(box);
    }
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.classList.add('out'), 2200);
    setTimeout(() => t.remove(), 2600);
  };

  /* ---------- 工地設定 ---------- */
  XY.siteDialog = async (first = false) => {
    const sites = XY.state.sites;
    const list = sites
      .map(
        (s) => `<div class="site-swipe" data-sid="${s.id}">
          <div class="site-acts">
            <button type="button" class="sa-edit" data-act="edit">${XY.icon('edit')}<span>編輯</span></button>
            <button type="button" class="sa-del" data-act="del">${XY.icon('trash')}<span>刪除</span></button>
          </div>
          <label class="site-row ${s.id === XY.state.currentSiteId ? 'on' : ''}">
          <input type="radio" name="site" value="${s.id}" ${s.id === XY.state.currentSiteId ? 'checked' : ''}>
          <span><b>${esc(s.name)}</b><small>${esc(s.company || '未填公司名稱')}</small></span></label></div>`
      )
      .join('');
    let after = null; // 編輯／刪除後要重開對話框
    const res = await XY.modal({
      title: first ? '開始使用：先建立工地' : '切換／新增工地',
      body: `
        ${first ? '<p class="muted">工地名稱會印在每張檢查表與日誌上；之後可隨時從右上角切換或新增其他工地，各工地資料分開保存。</p>' : ''}
        ${sites.length ? `<div class="site-list">${list}</div><p class="swipe-hint">← 工地向左滑可編輯或刪除</p><div class="divider"><span>或新增工地</span></div>` : ''}
        <label class="field"><span>工地名稱${sites.length ? '' : '（必填）'}</span><input id="sd-name" placeholder="例如：八德水果公園新建工程"></label>
        <label class="field"><span>公司名稱（印在表頭，可空白）</span><input id="sd-company" placeholder="例如：○○營造股份有限公司"></label>`,
      actions: [
        ...(first ? [] : [{ label: '取消', value: null }]),
        {
          label: first ? '開始使用' : '確定',
          onClick: (w) => {
            const name = w.querySelector('#sd-name').value.trim();
            const company = w.querySelector('#sd-company').value.trim();
            if (name) return { create: { name, company } };
            const pick = w.querySelector('input[name=site]:checked');
            if (pick) return { pick: pick.value };
            XY.toast('請輸入工地名稱', 'warn');
            return false;
          },
        },
      ],
      onMount: (w, close) => {
        w.querySelectorAll('.site-swipe').forEach((el) => bindSwipe(el, w));
        w.querySelectorAll('.site-acts button').forEach((b) => (b.onclick = () => {
          after = { act: b.dataset.act, id: b.closest('.site-swipe').dataset.sid };
          close(null);
        }));
      },
    });
    if (after) {
      const s = XY.state.sites.find((x) => x.id === after.id);
      if (s && after.act === 'edit') await editSite(s);
      if (s && after.act === 'del') await deleteSite(s);
      return XY.siteDialog(!XY.state.sites.length);
    }
    if (!res) return;
    if (res.create) {
      const s = { id: XY.uid(), name: res.create.name, company: res.create.company, createdAt: Date.now() };
      XY.state.sites.push(s);
      XY.state.currentSiteId = s.id;
      XY.toast('已建立工地：' + s.name, 'ok');
    } else {
      XY.state.currentSiteId = res.pick;
    }
    XY.store.save();
    XY.render();
  };

  /* 工地列左滑：露出「編輯／刪除」 */
  const OPEN_X = -148;
  function bindSwipe(el, wrap) {
    const row = el.querySelector('.site-row');
    let x0 = 0, y0 = 0, base = 0, dx = 0, mode = null, id = null;
    const set = (x, anim) => {
      row.style.transition = anim ? 'transform .22s cubic-bezier(.2,.9,.3,1)' : 'none';
      row.style.transform = x ? `translateX(${x}px)` : '';
      el.classList.toggle('open', x <= OPEN_X / 2);
      if (x < 0) el.classList.add('reveal');
      else if (anim) setTimeout(() => { if (!row.style.transform) el.classList.remove('reveal'); }, 230);
      else el.classList.remove('reveal');
    };
    const closeOthers = () => wrap.querySelectorAll('.site-swipe.open').forEach((o) => {
      if (o === el) return;
      const r = o.querySelector('.site-row');
      r.style.transition = 'transform .22s'; r.style.transform = ''; o.classList.remove('open', 'reveal');
    });
    row.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; mode = null;
      base = el.classList.contains('open') ? OPEN_X : 0;
    });
    row.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const mx = e.clientX - x0, my = e.clientY - y0;
      if (!mode) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        mode = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
        if (mode === 'x') { closeOthers(); try { row.setPointerCapture(id); } catch (_) {} }
      }
      if (mode !== 'x') return;
      dx = mx;
      let x = base + mx;
      if (x > 0) x = x / 4;                          // 往右拉有阻尼
      if (x < OPEN_X) x = OPEN_X + (x - OPEN_X) / 3; // 超過按鈕寬度有阻尼
      set(x, false);
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      if (mode === 'x') {
        const open = base ? dx < 40 : base + dx < OPEN_X / 3;
        set(open ? OPEN_X : 0, true);
      }
    };
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
    // 滑動後不要觸發選取；已展開時點一下則收回
    row.addEventListener('click', (e) => {
      if (mode === 'x' || el.classList.contains('open')) {
        e.preventDefault();
        if (mode !== 'x') set(0, true);
      }
      mode = null;
    }, true);
  }

  async function editSite(s) {
    const r = await XY.modal({
      title: '編輯工地',
      body: `<label class="field"><span>工地名稱</span><input id="es-name" value="${esc(s.name)}"></label>
        <label class="field"><span>公司名稱</span><input id="es-company" value="${esc(s.company || '')}"></label>`,
      actions: [{ label: '取消', value: null }, {
        label: '儲存',
        onClick: (w) => {
          const name = w.querySelector('#es-name').value.trim();
          if (!name) { XY.toast('請輸入工地名稱', 'warn'); return false; }
          return { name, company: w.querySelector('#es-company').value.trim() };
        },
      }],
    });
    if (!r) return;
    Object.assign(s, r);
    XY.store.save();
    XY.toast('已更新工地', 'ok');
    XY.render();
  }

  async function deleteSite(s) {
    const n = XY.store.countSite(s.id);
    const ok = await XY.confirm(`刪除「${s.name}」${n ? `與其下 ${n} 筆資料（檢查紀錄、缺失、圖面、日誌、進度表等，含照片）` : ''}？此動作無法復原，建議先到首頁「匯出」備份。`, '永久刪除', true);
    if (!ok) return;
    await XY.store.removeSite(s.id);
    XY.toast('已刪除工地', 'ok');
    XY.render();
  }

  XY.requireSite = async () => {
    if (!XY.store.site()) await XY.siteDialog(!XY.state.sites.length);
    return !!XY.store.site();
  };

  /* ---------- 圖片：壓縮成 JPEG dataURL ---------- */
  /* 可上傳的檔案類型（各頁統一說明） */
  XY.FILE_TYPES = {
    drawing: 'JPG、PNG、WebP、SVG 圖檔，或 PDF（取第 1 頁）',
    photo: 'JPG、PNG、WebP 照片（iPhone 用 Safari 開啟時 HEIC 會自動轉換）',
    no: 'CAD（DWG／DXF）、TIFF、Word／Excel 請先另存成 PDF 或 JPG',
    backup: '本 APP 匯出的備份檔（.json）',
  };
  XY.fileTypesHTML = (kind, extra = '') => `<div class="ftypes">${XY.icon('file')}<span><b>可上傳：</b>${XY.FILE_TYPES[kind]}${kind === 'backup' ? '' : `<br><b>不支援：</b>${XY.FILE_TYPES.no}`}${extra}</span></div>`;

  /* 看檔案內容（不只看副檔名）判斷格式：手機或 Windows 給的檔案類型常常是空的或不準 */
  XY.sniffFile = async (file) => {
    const b = new Uint8Array(await file.slice(0, 32).arrayBuffer());
    const s = String.fromCharCode(...b);
    const ext = ((file.name || '').match(/\.([^.]+)$/) || [, ''])[1].toLowerCase();
    if (s.startsWith('%PDF') || (ext === 'pdf' && !b.length)) return 'pdf';
    if (b[0] === 0xff && b[1] === 0xd8) return 'jpeg';
    if (s.startsWith('\x89PNG')) return 'png';
    if (s.startsWith('GIF8')) return 'gif';
    if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'webp';
    if (s.startsWith('BM')) return 'bmp';
    if (s.startsWith('II*\x00') || s.startsWith('MM\x00*')) return 'tiff';
    if (s.slice(4, 8) === 'ftyp' && /hei|hev|mif1|msf1|avif/.test(s.slice(8, 24))) return /avif/.test(s.slice(8, 24)) ? 'avif' : 'heic';
    if (/^AC10\d\d/.test(s) || ext === 'dwg') return 'dwg';
    if (/^(dxf|dwf|dgn)$/.test(ext) || /^\s*0\s*[\r\n]+\s*SECTION/.test(s)) return 'dxf';
    if (/^\s*<(\?xml|svg)/i.test(s) || ext === 'svg') return 'svg';
    if (s.startsWith('PK\x03\x04') || s.startsWith('\xd0\xcf\x11\xe0')) return 'office';
    return ext || 'unknown';
  };

  const FORMAT_HELP = {
    dwg: '這是 CAD 圖檔（DWG），手機和瀏覽器無法直接讀取。請先在 CAD 用「列印 → PDF」或另存成 PDF／JPG／PNG 再上傳。',
    dxf: '這是 CAD 圖檔（DXF／DWF），手機和瀏覽器無法直接讀取。請先在 CAD 輸出成 PDF 或圖片再上傳。',
    heic: '這是 iPhone 的 HEIC 照片，這個瀏覽器讀不了。請改用 iPhone 的 Safari 開啟 APP 上傳，或把照片轉成 JPG（iPhone：設定 → 相機 → 格式 →「最相容」）。',
    avif: '這是 AVIF 圖檔，這個瀏覽器讀不了，請另存成 JPG 或 PNG 再上傳。',
    tiff: '這是 TIFF 圖檔（常見於掃描器），這個瀏覽器讀不了。請在電腦上另存成 JPG、PNG 或 PDF 再上傳。',
    office: '這是 Word／Excel 等文件檔，不是圖片。請先另存成 PDF 再上傳。',
  };

  // 把已解碼的圖畫到白底畫布並壓縮成 JPEG；太大的圖先縮小，避免手機記憶體不夠
  function drawToJpeg(src, w, h, maxSide, quality) {
    const k = Math.min(1, maxSide / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(src, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', quality);
    if (!/^data:image\/jpeg;base64,./.test(url)) throw XY.userError('圖太大，手機記憶體不夠處理。請先把圖縮小（例如長邊 6000 像素以內）或改用 PDF 再上傳。');
    return url;
  }

  const viaImg = (file) => new Promise((resolve, reject) => {
    const u = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve({ src: img, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height, done: () => URL.revokeObjectURL(u) }); };
    img.onerror = () => { URL.revokeObjectURL(u); reject(new Error('decode')); };
    img.src = u;
  });

  /* 圖片：解碼 → 縮小 → 壓縮成 JPEG dataURL；讀不了時用中文說明是什麼格式、該怎麼做 */
  XY.fileToDataUrl = async (file, maxSide = 1600, quality = 0.82) => {
    const kind = await XY.sniffFile(file);
    if (FORMAT_HELP[kind] && !/heic|avif|tiff/.test(kind)) throw XY.userError(FORMAT_HELP[kind]);
    if (kind === 'pdf') throw XY.userError('這是 PDF 檔，請改從「附加檔案」上傳（會取第 1 頁）。');
    // 1. createImageBitmap：解碼快、支援格式多，也比較不吃記憶體
    if (window.createImageBitmap && kind !== 'svg') {
      try {
        const bmp = await createImageBitmap(file);
        try { return drawToJpeg(bmp, bmp.width, bmp.height, maxSide, quality); } finally { bmp.close && bmp.close(); }
      } catch (e) { if (e.userMsg) throw e; /* 換下一種方式 */ }
    }
    // 2. 一般 <img> 解碼（Safari 可讀 HEIC、TIFF）
    try {
      const r = await viaImg(file);
      try {
        // SVG 沒有寫尺寸時給個預設大小
        const w = r.w || 2000, h = r.h || 1414;
        return drawToJpeg(r.src, w, h, Math.max(maxSide, kind === 'svg' ? 3000 : 0), quality);
      } finally { r.done(); }
    } catch (e) {
      if (e.userMsg) throw e;
      if (FORMAT_HELP[kind]) throw XY.userError(FORMAT_HELP[kind]);
      if (!file.size) throw XY.userError('檔案是空的（0 KB），可能還沒從雲端下載到手機。請先在雲端 App 下載後再選。');
      throw XY.userError(`這個檔案（${kind === 'unknown' ? '無法辨識的格式' : kind.toUpperCase() + ' 格式'}）無法當成圖片讀取，可能檔案損壞或不是圖片。請改用 JPG、PNG 或 PDF。`);
    }
  };

  /* 圖面：PDF 取第 1 頁；其他當圖片讀（長邊 3000 像素） */
  XY.readDrawingFile = async (file) => {
    const kind = await XY.sniffFile(file);
    if (kind === 'pdf') return XY.pdfToDataUrl(file);
    return XY.fileToDataUrl(file, 3000, 0.88);
  };

  /* PDF 第一頁轉圖（pdf.js 由離線快取提供；首次安裝時若沒網路則提示改用照片） */
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  XY.pdfToDataUrl = async (file) => {
    if (!window.pdfjsLib) {
      const fail = () => new Error('PDF 元件尚未下載（請在有網路時開一次 APP），請先改用照片或圖片檔');
      await new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = PDFJS + 'pdf.min.js';
        s.onload = res;
        s.onerror = () => rej(fail());
        document.head.appendChild(s);
      });
      // worker 改由頁面 fetch（會經過離線快取）再轉成 blob，離線也能用
      try {
        const txt = await (await fetch(PDFJS + 'pdf.worker.min.js')).text();
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' }));
      } catch (_) {
        window.pdfjsLib = undefined;
        throw fail();
      }
    }
    const buf = await file.arrayBuffer();
    let pdf;
    try {
      pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    } catch (e) {
      if (e && e.name === 'PasswordException') throw XY.userError('這個 PDF 有設密碼，請先解除密碼（或另存一份沒有密碼的 PDF）再上傳。');
      throw XY.userError('PDF 檔無法開啟，可能檔案損壞或沒有下載完整。請重新下載或另存一份 PDF 再試。');
    }
    const page = await pdf.getPage(1);
    const v0 = page.getViewport({ scale: 1 });
    const scale = Math.min(4, 2600 / Math.max(v0.width, v0.height));
    const vp = page.getViewport({ scale });
    const c = document.createElement('canvas');
    c.width = vp.width;
    c.height = vp.height;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: g, viewport: vp }).promise;
    return c.toDataURL('image/jpeg', 0.9);
  };

  XY.pickFile = (accept = 'image/*', multiple = false, capture = false) =>
    new Promise((resolve) => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = accept;
      inp.multiple = multiple;
      if (capture) inp.setAttribute('capture', 'environment');
      inp.onchange = () => resolve([...inp.files]);
      inp.click();
    });

  /* 來源選單（仿手機系統選單）：items 為 {v, icon, label, sub} 或 '-'（分隔線）；回傳選到的 v，取消回傳 null
     anchor 給按鈕元素時，在按鈕旁彈出；手機窄螢幕一律從底部滑出 */
  XY.sourceMenu = (items, anchor) =>
    new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'sm-wrap';
      wrap.innerHTML = `<div class="sm-menu" role="menu">${items.map((it) => (it === '-' ? '<hr>' : it.note ? `<p class="sm-note">${it.note}</p>` : `
        <button class="sm-item" role="menuitem" data-v="${it.v}">${XY.icon(it.icon)}<span><b>${it.label}</b>${it.sub ? `<small>${it.sub}</small>` : ''}</span></button>`)).join('')}
        <button class="sm-cancel">取消</button></div>`;
      document.body.appendChild(wrap);
      const menu = wrap.querySelector('.sm-menu');
      if (anchor && window.innerWidth >= 640) {
        const r = anchor.getBoundingClientRect();
        menu.classList.add('pop');
        const mw = menu.offsetWidth, mh = menu.offsetHeight;
        menu.style.left = Math.max(10, Math.min(window.innerWidth - mw - 10, r.right - mw)) + 'px';
        menu.style.top = (r.bottom + 8 + mh > window.innerHeight ? Math.max(10, r.top - mh - 8) : r.bottom + 8) + 'px';
      }
      requestAnimationFrame(() => wrap.classList.add('show'));
      const done = (v) => { wrap.remove(); document.removeEventListener('keydown', esc); resolve(v); };
      const esc = (e) => e.key === 'Escape' && done(null);
      document.addEventListener('keydown', esc);
      wrap.onclick = (e) => {
        const b = e.target.closest('.sm-item');
        if (b) return done(b.dataset.v);
        if (e.target.closest('.sm-cancel') || e.target === wrap) done(null);
      };
    });

  /* 照片來源：掃描文件／拍照／選擇照片，回傳 File 陣列 */
  XY.pickPhotos = async (anchor, multiple = true) => {
    // 空間快滿：拍照前就先擋，不要拍完才說存不進去
    if ((await XY.space.check()) && XY.space.level() === 'stop') { XY.spaceDialog(); return []; }
    const v = await XY.sourceMenu([
      { v: 'scan', icon: 'scanDoc', label: '掃描文件', sub: '自動拉正、去陰影' },
      { v: 'camera', icon: 'camera', label: '拍照' },
      { v: 'photo', icon: 'image', label: '選擇照片' },
      { note: '可上傳：' + XY.FILE_TYPES.photo },
    ], anchor);
    if (v === 'scan') {
      const url = await XY.scanDrawing();
      if (!url) return [];
      const blob = await (await fetch(url)).blob();
      return [new File([blob], 'scan.' + (blob.type === 'image/png' ? 'png' : 'jpg'), { type: blob.type })];
    }
    if (v === 'camera') return XY.pickFile('image/*', false, true);
    if (v === 'photo') return XY.pickFile('image/*', multiple);
    return [];
  };

  /* 照片列：顯示縮圖、新增、刪除，回傳 ids 陣列（就地修改） */
  XY.photoStrip = async (container, ids, onChange) => {
    const draw = async () => {
      const urls = await Promise.all(ids.map((id) => XY.store.getBlob(id)));
      container.innerHTML =
        ids
          .map(
            (id, i) => `<figure class="ph"><img src="${urls[i] || ''}" alt="照片 ${i + 1}" data-view="${i}">
            <button class="ph-del" data-del="${i}" aria-label="刪除照片">${XY.icon('close')}</button></figure>`
          )
          .join('') + `<button class="ph-add" type="button">${XY.icon('camera')}<span>加照片</span></button>`;
    };
    container.addEventListener('click', async (e) => {
      if (e.target.closest('.ph-add')) {
        const files = await XY.pickPhotos(e.target.closest('.ph-add'));
        for (const f of files) {
          const id = XY.uid();
          try {
            await XY.store.putBlob(id, await XY.fileToDataUrl(f, 1400, 0.78));
          } catch (err) {
            // putBlob 自己會提示；讀圖失敗在這裡說明，其他照片照常加入
            if (!/太大|空間/.test(err.message)) XY.toast(`「${f.name}」無法加入：${err.userMsg ? err.message : '照片讀取失敗'}`, 'bad');
            continue;
          }
          ids.push(id);
        }
        await draw();
        onChange && onChange();
      }
      const d = e.target.closest('[data-del]');
      if (d) {
        const [id] = ids.splice(+d.dataset.del, 1);
        XY.store.delBlob(id);
        await draw();
        onChange && onChange();
      }
      const v = e.target.closest('[data-view]');
      if (v) XY.viewImage(v.src);
    });
    await draw();
  };

  XY.viewImage = (src) => {
    const w = document.createElement('div');
    w.className = 'lightbox';
    w.innerHTML = `<img src="${src}" alt="放大檢視"><button class="icon-btn" aria-label="關閉">${XY.icon('close')}</button>`;
    w.onclick = () => w.remove();
    document.body.appendChild(w);
  };

  /* ---------- 手寫簽名板 ---------- */
  XY.signaturePad = async (title = '請簽名') => {
    let pad;
    const res = await XY.modal({
      title,
      wide: true,
      body: `<div class="sigpad"><canvas></canvas><span class="sig-hint">在框內用手指或滑鼠簽名</span></div>`,
      actions: [
        { label: '清除', cls: 'ghost', onClick: () => { pad.clear(); return false; } },
        { label: '取消', value: null },
        { label: '完成簽名', onClick: () => (pad.empty ? (XY.toast('尚未簽名', 'warn'), false) : pad.data()) },
      ],
      onMount: (w) => {
        const c = w.querySelector('canvas');
        const hint = w.querySelector('.sig-hint');
        const box = c.parentElement;
        const dpr = window.devicePixelRatio || 1;
        const rect = box.getBoundingClientRect();
        c.width = rect.width * dpr;
        c.height = rect.height * dpr;
        const g = c.getContext('2d');
        g.scale(dpr, dpr);
        g.lineCap = g.lineJoin = 'round';
        g.strokeStyle = '#141B3D';
        let drawing = false, last = null;
        pad = {
          empty: true,
          clear() { g.clearRect(0, 0, c.width, c.height); this.empty = true; hint.style.opacity = 1; },
          data() {
            // 裁掉空白並輸出透明 PNG
            const out = document.createElement('canvas');
            out.width = c.width; out.height = c.height;
            out.getContext('2d').drawImage(c, 0, 0);
            return out.toDataURL('image/png');
          },
        };
        const pos = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, p: e.pressure || 0.5 }; };
        c.addEventListener('pointerdown', (e) => { drawing = true; last = pos(e); c.setPointerCapture(e.pointerId); hint.style.opacity = 0; pad.empty = false; });
        c.addEventListener('pointermove', (e) => {
          if (!drawing) return;
          const p = pos(e);
          g.lineWidth = 1.6 + p.p * 2.4;
          g.beginPath();
          g.moveTo(last.x, last.y);
          const mx = (last.x + p.x) / 2, my = (last.y + p.y) / 2;
          g.quadraticCurveTo(last.x, last.y, mx, my);
          g.lineTo(p.x, p.y);
          g.stroke();
          last = p;
        });
        ['pointerup', 'pointercancel'].forEach((t) => c.addEventListener(t, () => (drawing = false)));
      },
    });
    return res;
  };

  /* ---------- 離線 APP（Service Worker）：自動更新、新版提示、離線狀態 ---------- */
  XY.pwa = {
    version: '',
    offlineReady: false,
    init() {
      // 盡量讓瀏覽器不要自動清掉本機資料
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      // 網路狀態提示
      const pill = document.createElement('div');
      pill.className = 'net-pill';
      pill.textContent = '離線中・資料照常存在本機';
      document.body.appendChild(pill);
      const net = () => pill.classList.toggle('show', !navigator.onLine);
      addEventListener('online', () => { net(); XY.toast('已恢復連線', 'ok'); this.check(); });
      addEventListener('offline', net);
      net();

      if (!('serviceWorker' in navigator) || !window.isSecureContext) {
        // 沒有離線快取（例如用 http 開）：直接比對伺服器上的版本號，有新版就在安全時機重新載入
        const probe = async () => {
          if (!navigator.onLine) return;
          try {
            const t = await (await fetch('js/version.js?t=' + Date.now(), { cache: 'no-store' })).text();
            const m = t.match(/BUILD\s*=\s*'([^']+)'/);
            if (m && XY.BUILD && m[1] !== XY.BUILD) { this.pending = true; this.apply(); }
          } catch (e) { /* 連不到就下次再試 */ }
        };
        document.addEventListener('visibilitychange', () => { if (document.hidden) this.apply(); else probe(); });
        addEventListener('hashchange', () => setTimeout(() => this.apply(), 300));
        setInterval(probe, 10 * 60 * 1000);
        probe();
        return;
      }
      const sw = navigator.serviceWorker;
      const hadCtrl = !!sw.controller;
      sw.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'version') { this.version = e.data.version; this.offlineReady = true; this.paint(); }
      });
      sw.addEventListener('controllerchange', () => {
        this.ask();
        if (!hadCtrl) return; // 第一次安裝不用重新載入
        this.pending = true;   // 新版已下載：找安全時機自動套用
        this.apply();
      });
      sw.register('sw.js').then((reg) => {
        this.reg = reg;
        this.ask();
        // 開啟、回到 APP、恢復連線、每 10 分鐘都檢查一次新版本
        this.check();
        document.addEventListener('visibilitychange', () => { if (document.hidden) this.apply(); else this.check(); });
        addEventListener('pageshow', () => this.check());
        setInterval(() => this.check(), 10 * 60 * 1000);
      }).catch(() => {});
      // 換頁時若有待套用的新版，就趁機更新
      addEventListener('hashchange', () => setTimeout(() => this.apply(), 300));
    },
    check() { if (this.reg && navigator.onLine) this.reg.update().catch(() => {}); },
    /* 安全時機：沒在填表單／編輯、沒有開著的對話框、掃描或導引畫面 */
    safe() {
      if (document.querySelector('.modal-wrap, .scan-wrap, .sm-wrap, .ocr-busy, .tour-card, .login-wrap, .pp-wrap')) return false;
      const a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
      const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
      return parts.length <= 1; // 首頁或各工具的清單頁；內頁（填寫中的紀錄、日誌）不打斷
    },
    async apply() {
      if (!this.pending) return;
      if (!this.safe()) {
        // 在編輯中：先顯示提示列讓使用者自己決定，離開內頁時會再自動更新
        this.prompt();
        return;
      }
      this.pending = false;
      await XY.store.flush();
      location.reload(); // 重新載入後，開機流程會自動保留更新前資料並提示「已更新到新版本」
    },
    ask() { navigator.serviceWorker.ready.then((r) => r.active && r.active.postMessage('version')); },
    paint() {
      const el = document.querySelector('.foot .ver');
      if (el) { el.textContent = `版本 ${this.version}・已可離線使用`; el.classList.add('ok'); }
      document.querySelectorAll('.off-pill').forEach((p) => (p.outerHTML = XY.offlinePill()));
    },
    prompt() {
      if (document.querySelector('.update-bar')) return;
      const bar = document.createElement('div');
      bar.className = 'update-bar';
      bar.innerHTML = `<span>已下載新版本<small>正在編輯，先不打斷你；存檔離開此頁後會自動更新</small></span>
        <button class="btn primary sm">立即更新</button><button class="icon-btn" aria-label="稍後">${XY.icon('close')}</button>`;
      document.body.appendChild(bar);
      requestAnimationFrame(() => bar.classList.add('show'));
      const hide = () => { bar.classList.remove('show'); setTimeout(() => bar.remove(), 300); };
      bar.querySelector('.btn').onclick = async () => { this.pending = false; await XY.store.flush(); location.reload(); };
      bar.querySelector('.icon-btn').onclick = hide;
    },
  };

  /* ---------- 列印 ---------- */
  XY.printHTML = (html, title = '列印', landscape = false, size = 'A4') => {
    let area = document.getElementById('print-area');
    if (!area) {
      area = document.createElement('div');
      area.id = 'print-area';
      document.body.appendChild(area);
    }
    area.innerHTML = html;
    document.body.classList.add('printing');
    let st = document.getElementById('print-page-style');
    if (!st) { st = document.createElement('style'); st.id = 'print-page-style'; document.head.appendChild(st); }
    st.textContent = `@page{size:${size} ${landscape ? 'landscape' : 'portrait'};margin:12mm}`;
    const old = document.title;
    document.title = title;
    const done = () => {
      document.body.classList.remove('printing');
      document.title = old;
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    // 等圖片載入
    const imgs = [...area.querySelectorAll('img')];
    Promise.all(imgs.map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))))
      .then(() => setTimeout(() => window.print(), 80));
  };

  /* ---------- 列印預覽（全螢幕）：看到的就是印出來的樣子，確認後再列印 ---------- */
  XY.printPreview = ({ html, title = '列印', heading = '列印預覽', landscape = false, size = 'A4' }) => {
    const pw = landscape ? (size === 'A3' ? 1500 : 1010) : 720; // 紙張排版寬度（px）
    const wrap = document.createElement('div');
    wrap.className = 'pp-wrap';
    const pages = (html.match(/class="[^"]*\bpr-page\b/g) || []).length || 1;
    wrap.innerHTML = `
      <div class="pp-bar">
        <button class="icon-btn" data-close aria-label="關閉">${XY.icon('close')}</button>
        <div class="pp-t"><b>${esc(heading)}</b><small>${size} ${landscape ? '橫向' : '直向'}・共 ${pages} 頁</small></div>
        <button class="btn primary sm" id="pp-print">${XY.icon('print')}列印／存 PDF</button>
      </div>
      <div class="pp-scroll"><div class="pp-paper"><div class="pv-a4 pp-a4" style="width:${pw}px">${html}</div></div></div>`;
    document.body.appendChild(wrap);
    document.body.classList.add('locked');
    requestAnimationFrame(() => wrap.classList.add('show'));
    const a4 = wrap.querySelector('.pp-a4');
    const fit = () => {
      if (!wrap.isConnected) return window.removeEventListener('resize', fit);
      const avail = wrap.querySelector('.pp-scroll').clientWidth - 36;
      a4.style.zoom = Math.min(1, avail / pw);
    };
    window.addEventListener('resize', fit);
    fit();
    const close = () => {
      wrap.classList.remove('show');
      document.body.classList.remove('locked');
      setTimeout(() => wrap.remove(), 200);
      window.removeEventListener('resize', fit);
    };
    const onKey = (e) => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } };
    document.addEventListener('keydown', onKey);
    wrap.querySelector('[data-close]').onclick = close;
    wrap.querySelector('#pp-print').onclick = () => XY.printHTML(html, title, landscape, size);
    return { close };
  };
})();
