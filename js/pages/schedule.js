/* 施工進度表：工項排程甘特圖・預定 vs 實際・S 曲線・A3 列印 */
(function () {
  'use strict';
  const XY = window.XY;
  const esc = XY.esc;

  /* ---------- 日期工具（以 UTC 日數計算，避開時區與夏令時間） ---------- */
  const D = (s) => { const [y, m, d] = String(s).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const S = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const dow = (n) => (n + 4) % 7; // 1970-01-01 為週四；0 = 週日
  const md = (n) => { const d = new Date(n * 864e5); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };

  const PLAN = '#4D5BF0'; // 預定（已驗證色盤）
  const ACT = '#E8592A';  // 實際
  const ZOOM = { day: 24, week: 8, month: 3 };

  /* ---------- 計算 ---------- */
  const dur = (t) => Math.max(1, D(t.end) - D(t.start) + 1);
  const weight = (t) => (+t.weight > 0 ? +t.weight : dur(t));
  // 某日（當日結束時）該工項應完成比例
  const expAt = (t, n) => { const s = D(t.start), e = D(t.end); if (n < s) return 0; if (n >= e) return 1; return (n - s + 1) / (e - s + 1); };
  const plannedAt = (tasks, n) => {
    const W = tasks.reduce((a, t) => a + weight(t), 0);
    return W ? (tasks.reduce((a, t) => a + weight(t) * expAt(t, n), 0) / W) * 100 : 0;
  };
  const actualOf = (tasks) => {
    const W = tasks.reduce((a, t) => a + weight(t), 0);
    return W ? tasks.reduce((a, t) => a + weight(t) * (+t.progress || 0), 0) / W : 0;
  };

  const ST = {
    done: { label: '已完成', mark: '✓', cls: 'ok', color: 'var(--ok)' },
    overdue: { label: '逾期', mark: '!', cls: 'bad', color: 'var(--bad)' },
    behind: { label: '落後', mark: '▼', cls: 'warn', color: 'var(--warn)' },
    active: { label: '進行中', mark: '▶', cls: 'info', color: 'var(--indigo)' },
    todo: { label: '未開始', mark: '○', cls: '', color: 'var(--na)' },
  };
  function status(t, today) {
    const p = +t.progress || 0;
    if (p >= 100) return 'done';
    if (today > D(t.end)) return 'overdue';
    if (expAt(t, today) * 100 - p > 10) return 'behind';
    if (p === 0 && today < D(t.start)) return 'todo';
    return 'active';
  }
  const pct = (v) => `${(Math.round(v * 10) / 10).toFixed(1)}%`;

  /* 依分類分組：分組依最早開工排序，組內依開工日 */
  function grouped(tasks) {
    const map = new Map();
    tasks.slice().sort((a, b) => D(a.start) - D(b.start) || (a.order || 0) - (b.order || 0)).forEach((t) => {
      const g = t.group || '未分類';
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(t);
    });
    return [...map.entries()].map(([name, list]) => ({
      name, list,
      start: Math.min(...list.map((t) => D(t.start))),
      end: Math.max(...list.map((t) => D(t.end))),
      progress: actualOf(list),
    }));
  }

  /* 進度快照：同一天只保留最後一筆 */
  function snapshot() {
    const siteId = XY.state.currentSiteId;
    const tasks = XY.store.bySite('schedules');
    const date = XY.today();
    const h = XY.state.progressHistory;
    const i = h.findIndex((x) => x.siteId === siteId && x.date === date);
    const rec = { siteId, date, actual: Math.round(actualOf(tasks) * 10) / 10 };
    if (i >= 0) h[i] = rec; else h.push(rec);
  }

  /* ---------- 範本：一般 RC 建築 ---------- */
  const TEMPLATE = [
    ['假設工程', '工務所及安全圍籬', 0, 14], ['假設工程', '整地及放樣', 7, 10],
    ['基礎工程', '開挖及擋土支撐', 14, 30], ['基礎工程', '基礎筏基', 40, 35], ['基礎工程', '地下室結構', 70, 45],
    ['結構體工程', '1F 結構體', 115, 25], ['結構體工程', '2F 結構體', 140, 22], ['結構體工程', '3F 結構體', 162, 22],
    ['結構體工程', '4F 結構體', 184, 22], ['結構體工程', '屋突結構', 206, 18],
    ['機電工程', '機電配管（隨結構）', 115, 120], ['機電工程', '設備安裝', 240, 60], ['機電工程', '消防及系統測試', 290, 30],
    ['裝修工程', '外牆砌磚及粉刷', 170, 70], ['裝修工程', '室內粉刷', 190, 80], ['裝修工程', '門窗安裝', 220, 45],
    ['裝修工程', '外牆磁磚', 230, 50], ['裝修工程', '地坪及油漆', 270, 45],
    ['完工', '清潔及竣工驗收', 320, 20],
  ];

  /* ---------- 甘特圖 SVG（螢幕與列印共用） ---------- */
  function ganttSVG(rows, range, opts) {
    const { ppd, rowH = 40, head = 44, nameW = 0, today } = opts;
    const [r0, r1] = range;
    const days = r1 - r0 + 1;
    const W = nameW + days * ppd;
    const H = head + rows.length * rowH;
    const x = (n) => nameW + (n - r0) * ppd;
    const out = [];
    out.push(`<svg class="g-svg" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="inherit">`);
    // 背景、週末
    out.push(`<rect x="${nameW}" y="0" width="${days * ppd}" height="${H}" fill="#fff"/>`);
    if (ppd >= 8) {
      for (let n = r0; n <= r1; n++) {
        const w = dow(n);
        if (w === 0 || w === 6) out.push(`<rect x="${x(n)}" y="${head}" width="${ppd}" height="${H - head}" fill="#f4f6fb"/>`);
      }
    }
    // 列底色（分組列）
    rows.forEach((r, i) => {
      if (r.type === 'group') out.push(`<rect x="0" y="${head + i * rowH}" width="${W}" height="${rowH}" fill="#f7f8fd"/>`);
    });
    // 格線與表頭
    out.push(`<rect x="0" y="0" width="${W}" height="${head}" fill="#fbfcff"/>`);
    for (let n = r0; n <= r1 + 1; n++) {
      const d = new Date(n * 864e5);
      const first = d.getUTCDate() === 1;
      const tick = ppd >= 20 ? true : ppd >= 8 ? dow(n) === 1 : first;
      if (first || n === r0) {
        const lbl = `${d.getUTCFullYear()}/${d.getUTCMonth() + 1}`;
        out.push(`<text x="${x(n) + 6}" y="16" font-size="11" font-weight="700" fill="#141b3d">${lbl}</text>`);
      }
      if (first) out.push(`<line x1="${x(n)}" y1="0" x2="${x(n)}" y2="${H}" stroke="#d5daea" stroke-width="1"/>`);
      else if (tick) out.push(`<line x1="${x(n)}" y1="${head - 18}" x2="${x(n)}" y2="${H}" stroke="#eef1f8" stroke-width="1"/>`);
      if (tick && n <= r1 && ppd < 20 && ppd >= 8) out.push(`<text x="${x(n) + 3}" y="${head - 6}" font-size="10" fill="#6b7393">${md(n)}</text>`);
      if (ppd >= 20 && n <= r1) out.push(`<text x="${x(n) + ppd / 2}" y="${head - 6}" font-size="10" text-anchor="middle" fill="${dow(n) % 6 === 0 ? '#a0a7c2' : '#6b7393'}">${d.getUTCDate()}</text>`);
    }
    out.push(`<line x1="0" y1="${head}" x2="${W}" y2="${head}" stroke="#d5daea"/>`);
    // 名稱欄（列印用）
    if (nameW) {
      out.push(`<rect x="0" y="${head}" width="${nameW}" height="${H - head}" fill="#fff"/><line x1="${nameW}" y1="0" x2="${nameW}" y2="${H}" stroke="#d5daea"/>`);
      out.push(`<text x="8" y="${head - 10}" font-size="11" font-weight="700" fill="#141b3d">工項</text>`);
      rows.forEach((r, i) => {
        const y = head + i * rowH + rowH / 2 + 4;
        const name = r.type === 'group' ? r.name : '  ' + r.t.name;
        out.push(`<text x="${r.type === 'group' ? 8 : 18}" y="${y}" font-size="${r.type === 'group' ? 11.5 : 11}" font-weight="${r.type === 'group' ? 800 : 500}" fill="#141b3d">${esc(name.trim())}</text>`);
      });
    }
    // 列分隔線
    rows.forEach((r, i) => out.push(`<line x1="0" y1="${head + (i + 1) * rowH}" x2="${W}" y2="${head + (i + 1) * rowH}" stroke="#eef1f8"/>`));
    // 長條
    rows.forEach((r, i) => {
      const y0 = head + i * rowH;
      if (r.type === 'group') {
        const bx = x(r.start), bw = (r.end - r.start + 1) * ppd, by = y0 + rowH / 2 - 3;
        out.push(`<rect x="${bx}" y="${by}" width="${bw}" height="6" rx="3" fill="#c9cfe6"/>`);
        out.push(`<rect x="${bx}" y="${by}" width="${(bw * Math.min(100, r.progress)) / 100}" height="6" rx="3" fill="#141b3d"/>`);
        return;
      }
      const t = r.t, st = ST[r.st];
      const bx = x(D(t.start)), bw = dur(t) * ppd, bh = 16, by = y0 + (rowH - bh) / 2;
      const fill = st.color.startsWith('var') ? { 'var(--ok)': '#12a37a', 'var(--bad)': '#e5484d', 'var(--warn)': '#d97706', 'var(--indigo)': PLAN, 'var(--na)': '#94a3b8' }[st.color] : st.color;
      out.push(`<g class="g-bar" data-id="${t.id}">`);
      out.push(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="#e6e9f7"/>`);
      const pw = (bw * Math.min(100, +t.progress || 0)) / 100;
      if (pw > 0) out.push(`<rect x="${bx}" y="${by}" width="${pw}" height="${bh}" rx="4" fill="${fill}"/>`);
      // 依今天應完成位置的刻度
      if (today != null && r.st !== 'done' && today >= D(t.start) && today <= D(t.end)) {
        const ex = bx + bw * expAt(t, today);
        out.push(`<line x1="${ex}" y1="${by - 3}" x2="${ex}" y2="${by + bh + 3}" stroke="#141b3d" stroke-width="2" stroke-linecap="round" opacity=".55"/>`);
      }
      out.push(`<text x="${bx + bw + 6}" y="${by + bh - 4}" font-size="11" font-weight="700" fill="#141b3d">${Math.round(+t.progress || 0)}%</text>`);
      out.push(`<rect x="${bx - 4}" y="${y0 + 2}" width="${bw + 40}" height="${rowH - 4}" fill="transparent"/>`);
      out.push('</g>');
    });
    // 今天線
    if (today != null && today >= r0 && today <= r1) {
      const tx = x(today) + ppd / 2;
      out.push(`<line x1="${tx}" y1="${head - 2}" x2="${tx}" y2="${H}" stroke="${ACT}" stroke-width="2" stroke-dasharray="4 3"/>`);
      out.push(`<rect x="${tx - 18}" y="${head - 16}" width="36" height="15" rx="7.5" fill="${ACT}"/><text x="${tx}" y="${head - 5}" font-size="10" font-weight="800" fill="#fff" text-anchor="middle">今天</text>`);
    }
    out.push('</svg>');
    return out.join('');
  }

  /* ---------- S 曲線 SVG ---------- */
  function sCurve(tasks, history, today, sizeW = 680) {
    const r0 = Math.min(...tasks.map((t) => D(t.start)));
    const r1 = Math.max(...tasks.map((t) => D(t.end)));
    const W = sizeW, H = sizeW < 500 ? 260 : 300, L = 40, R = 84, T = 16, B = 34;
    const iw = W - L - R, ih = H - T - B;
    const x = (n) => L + ((n - r0) / Math.max(1, r1 - r0)) * iw;
    const y = (v) => T + ih - (v / 100) * ih;
    const out = [];
    out.push(`<svg class="s-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="inherit" role="img" aria-label="S 曲線：預定與實際累計進度">`);
    // 格線
    [0, 25, 50, 75, 100].forEach((v) => {
      out.push(`<line x1="${L}" y1="${y(v)}" x2="${L + iw}" y2="${y(v)}" stroke="${v === 0 ? '#c9cfe6' : '#eef1f8'}"/>`);
      out.push(`<text x="${L - 8}" y="${y(v) + 4}" font-size="11" fill="#6b7393" text-anchor="end">${v}%</text>`);
    });
    // 月份刻度
    const span = r1 - r0;
    const step = Math.max(1, Math.ceil(40 / (iw / Math.max(1, span / 30.4)))); // 每個月份標籤至少 40px
    let k = 0;
    for (let n = r0; n <= r1; n++) {
      const d = new Date(n * 864e5);
      if (d.getUTCDate() !== 1 && n !== r0) continue;
      if (k++ % step) continue;
      out.push(`<line x1="${x(n)}" y1="${T + ih}" x2="${x(n)}" y2="${T + ih + 5}" stroke="#c9cfe6"/>`);
      out.push(`<text x="${x(n)}" y="${T + ih + 18}" font-size="10.5" fill="#6b7393" text-anchor="middle">${d.getUTCFullYear() % 100}/${d.getUTCMonth() + 1}</text>`);
    }
    // 預定曲線
    const stepD = Math.max(1, Math.ceil(span / 160));
    const pts = [];
    for (let n = r0; n <= r1; n += stepD) pts.push([n, plannedAt(tasks, n)]);
    pts.push([r1, plannedAt(tasks, r1)]);
    out.push(`<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join('')}" fill="none" stroke="${PLAN}" stroke-width="2" stroke-linejoin="round"/>`);
    // 今天線
    const tIn = today >= r0 && today <= r1;
    if (tIn) out.push(`<line x1="${x(today)}" y1="${T}" x2="${x(today)}" y2="${T + ih}" stroke="#141b3d" stroke-width="1" stroke-dasharray="3 3" opacity=".45"/><text x="${x(today)}" y="${T - 4}" font-size="10" fill="#6b7393" text-anchor="middle">今天</text>`);
    // 實際（快照）
    const act = history.filter((h) => D(h.date) >= r0 - 30).map((h) => [Math.max(r0, D(h.date)), h.actual]).sort((a, b) => a[0] - b[0]);
    if (act.length) {
      out.push(`<path d="${act.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join('')}" fill="none" stroke="${ACT}" stroke-width="2" stroke-linejoin="round"/>`);
      act.forEach((p) => out.push(`<circle cx="${x(p[0])}" cy="${y(p[1])}" r="4" fill="${ACT}" stroke="#fff" stroke-width="2"/>`));
    }
    // 直接標示（終點）
    const pEnd = tIn ? [today, plannedAt(tasks, today)] : pts[pts.length - 1];
    const aEnd = act[act.length - 1];
    let py = y(pEnd[1]), ay = aEnd ? y(aEnd[1]) : null;
    if (ay != null && Math.abs(py - ay) < 14) { if (py <= ay) { py -= 7; ay += 7; } else { py += 7; ay -= 7; } }
    const lblX = (n) => Math.min(x(n) + 8, L + iw + 4);
    out.push(`<text x="${lblX(pEnd[0])}" y="${py + 4}" font-size="11" font-weight="700" fill="#141b3d">預定 ${pct(pEnd[1])}</text>`);
    if (aEnd) out.push(`<text x="${lblX(aEnd[0])}" y="${ay + 4}" font-size="11" font-weight="700" fill="#141b3d">實際 ${pct(aEnd[1])}</text>`);
    // 互動層
    out.push(`<g class="s-cross" style="display:none"><line y1="${T}" y2="${T + ih}" stroke="#141b3d" stroke-width="1" opacity=".35"/><circle class="cp" r="5" fill="${PLAN}" stroke="#fff" stroke-width="2"/><circle class="ca" r="5" fill="${ACT}" stroke="#fff" stroke-width="2"/></g>`);
    out.push(`<rect class="s-hit" x="${L}" y="${T}" width="${iw}" height="${ih}" fill="transparent"/>`);
    out.push('</svg>');
    return { svg: out.join(''), meta: { r0, r1, L, iw, T, ih, W, act } };
  }

  /* 共用浮動提示 */
  let tipTimer = null;
  function tip(html, ev) {
    let el = document.querySelector('.g-tip');
    if (!el) { el = document.createElement('div'); el.className = 'g-tip'; document.body.appendChild(el); }
    clearTimeout(tipTimer);
    if (!html || !location.hash.startsWith('#/schedule')) { el.classList.remove('show'); return; }
    el.innerHTML = html;
    el.classList.add('show');
    // 手機觸控沒有「滑鼠離開」事件：2.5 秒後自動收起
    if (ev.pointerType && ev.pointerType !== 'mouse') tipTimer = setTimeout(() => el.classList.remove('show'), 2500);
    const w = el.offsetWidth, h = el.offsetHeight;
    let lx = ev.clientX + 14, ly = ev.clientY - h - 12;
    if (lx + w > innerWidth - 8) lx = ev.clientX - w - 14;
    if (ly < 8) ly = ev.clientY + 16;
    el.style.left = lx + 'px';
    el.style.top = ly + 'px';
  }

  // 換頁、捲動或點到圖表以外的地方時，一律收起提示框
  window.addEventListener('hashchange', () => tip(null));
  window.addEventListener('scroll', () => tip(null), { passive: true });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.gantt, svg')) tip(null); }, true);

  /* ---------- 頁面 ---------- */
  let view = 'gantt';
  let zoom = 'week';
  let filter = 'all';

  async function page(app) {
    if (!(await XY.requireSite())) return;
    const site = XY.store.site();
    const tasks = XY.store.bySite('schedules');
    const today = D(XY.today());

    if (!tasks.length) {
      app.innerHTML = `
        ${XY.pageHeader('施工進度表')}
        <div class="page">
          <p class="lead">排定各工項起訖日，隨時更新完成百分比，自動算出預定與實際進度、標出落後工項，並畫出 S 曲線。</p>
          <div class="empty-state big">
            ${XY.icon('gantt')}
            <p>還沒有工項</p>
            <small>可套用「一般 RC 建築」範本快速產生 19 個工項再微調，或從空白開始逐項新增。</small>
            <div class="btn-row"><button class="btn primary" id="tpl">${XY.icon('layers')}套用範本</button><button class="btn ghost" id="add">${XY.icon('plus')}新增工項</button></div>
          </div>
        </div>`;
      app.querySelector('#tpl').onclick = () => applyTemplate(app);
      app.querySelector('#add').onclick = () => editTask(app, null);
      return;
    }

    const planned = plannedAt(tasks, today);
    const actual = actualOf(tasks);
    const diff = actual - planned;
    const sts = tasks.map((t) => status(t, today));
    const cnt = (k) => sts.filter((s) => k.includes(s)).length;
    const r0 = Math.min(...tasks.map((t) => D(t.start))), r1 = Math.max(...tasks.map((t) => D(t.end)));
    const elapsed = Math.max(0, Math.min(r1 - r0 + 1, today - r0 + 1));
    const diffCls = diff >= -0.05 ? 'ok' : diff > -5 ? 'warn' : 'bad';
    const diffMark = diff >= -0.05 ? '✓ 超前／符合' : diff > -5 ? '▼ 略為落後' : '! 嚴重落後';

    app.innerHTML = `
      ${XY.pageHeader('施工進度表')}
      <div class="page">
        <section class="sch-sum card">
          <div class="sch-ring">${ring(planned, actual)}</div>
          <div class="sch-nums">
            <div><span class="dot" style="background:${PLAN}"></span><small>預定進度</small><b>${pct(planned)}</b></div>
            <div><span class="dot" style="background:${ACT}"></span><small>實際進度</small><b>${pct(actual)}</b></div>
            <div class="sch-diff"><span class="badge ${diffCls}">${diffMark}</span><b class="${diffCls}">${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%</b></div>
            <small class="muted">工期 ${S(r0)} ～ ${S(r1)}・共 ${r1 - r0 + 1} 天・已過 ${elapsed} 天</small>
          </div>
        </section>

        <div class="kpis">
          <button class="kpi k-all ${filter === 'all' ? 'on' : ''}" data-k="all"><b>${tasks.length}</b><span>全部工項</span></button>
          <button class="kpi k-act ${filter === 'active' ? 'on' : ''}" data-k="active"><b>${cnt(['active'])}</b><span>▶ 進行中</span></button>
          <button class="kpi k-open ${filter === 'late' ? 'on' : ''}" data-k="late"><b>${cnt(['behind', 'overdue'])}</b><span>▼ 落後／逾期</span></button>
          <button class="kpi k-done ${filter === 'done' ? 'on' : ''}" data-k="done"><b>${cnt(['done'])}</b><span>✓ 已完成</span></button>
        </div>

        <div class="seg">
          <button data-v="gantt" class="${view === 'gantt' ? 'on' : ''}">${XY.icon('gantt')}甘特圖</button>
          <button data-v="curve" class="${view === 'curve' ? 'on' : ''}">${XY.icon('chart')}S 曲線</button>
        </div>
        <div id="sch-body"></div>
      </div>`;

    app.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { filter = b.dataset.k; page(app); }));
    app.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { view = b.dataset.v; page(app); }));
    if (view === 'gantt') ganttView(app, tasks, today);
    else curveView(app, tasks, today, planned, actual);
  }

  /* 摘要圓環：外圈預定、內圈實際 */
  function ring(p, a) {
    const c = (r, v, col) => {
      const L = 2 * Math.PI * r;
      return `<circle cx="50" cy="50" r="${r}" fill="none" stroke="#eef1f8" stroke-width="9"/>
        <circle cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(L * Math.min(100, v)) / 100} ${L}" transform="rotate(-90 50 50)"/>`;
    };
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${c(42, p, PLAN)}${c(30, a, ACT)}
      <text x="50" y="48" text-anchor="middle" font-size="15" font-weight="800" fill="#141b3d">${Math.round(a)}%</text>
      <text x="50" y="62" text-anchor="middle" font-size="8.5" fill="#6b7393">實際</text></svg>`;
  }

  function ganttView(app, tasks, today) {
    const host = app.querySelector('#sch-body');
    const pass = (st) => filter === 'all' || (filter === 'late' ? st === 'behind' || st === 'overdue' : st === filter);
    const rows = [];
    grouped(tasks).forEach((g) => {
      const list = g.list.map((t) => ({ type: 'task', t, st: status(t, today) })).filter((r) => pass(r.st));
      if (!list.length) return;
      rows.push({ type: 'group', name: g.name, start: g.start, end: g.end, progress: g.progress, n: g.list.length });
      rows.push(...list);
    });
    const r0 = Math.min(...tasks.map((t) => D(t.start))) - 3;
    const r1 = Math.max(...tasks.map((t) => D(t.end))) + 10;
    const ppd = ZOOM[zoom];

    host.innerHTML = `
      <div class="toolbar sch-tools">
        <div class="seg sm zoom">
          <button data-z="day" class="${zoom === 'day' ? 'on' : ''}">日</button><button data-z="week" class="${zoom === 'week' ? 'on' : ''}">週</button><button data-z="month" class="${zoom === 'month' ? 'on' : ''}">月</button>
        </div>
        <button class="btn ghost sm" id="today">今天</button>
        <button class="btn ghost sm" id="print">${XY.icon('print')}A3</button>
        <button class="btn primary sm" id="add">${XY.icon('plus')}工項</button>
      </div>
      ${rows.length ? `
      <div class="gantt">
        <div class="g-names">
          <div class="g-nh">工項<small>點選可更新進度</small></div>
          ${rows.map((r) => r.type === 'group'
            ? `<div class="g-row grp"><b>${esc(r.name)}</b><small>${Math.round(r.progress)}%・${r.n} 項</small></div>`
            : `<button class="g-row" data-id="${r.t.id}"><b>${esc(r.t.name)}</b><small class="st-${r.st}">${ST[r.st].mark} ${ST[r.st].label}・${Math.round(+r.t.progress || 0)}%</small></button>`).join('')}
        </div>
        <div class="g-scroll">${ganttSVG(rows, [r0, r1], { ppd, today })}</div>
      </div>
      <p class="g-legend"><span><i class="lg-plan"></i>預定工期</span><span><i class="lg-act"></i>已完成部分</span><span><i class="lg-exp"></i>今天應達位置</span><span><i class="lg-today"></i>今天</span></p>`
      : '<p class="empty">此篩選條件下沒有工項。</p>'}
      <button class="btn ghost sm tpl-again" id="tpl">${XY.icon('layers')}重新套用範本</button>`;

    const sc = host.querySelector('.g-scroll');
    const toToday = (smooth) => { if (sc) sc.scrollTo({ left: Math.max(0, (today - r0) * ppd - sc.clientWidth * 0.35), behavior: smooth ? 'smooth' : 'auto' }); };
    requestAnimationFrame(() => toToday(false));
    host.querySelector('#today').onclick = () => toToday(true);
    host.querySelectorAll('[data-z]').forEach((b) => (b.onclick = () => { zoom = b.dataset.z; ganttView(app, tasks, today); }));
    host.querySelector('#add').onclick = () => editTask(app, null);
    host.querySelector('#tpl').onclick = () => applyTemplate(app);
    host.querySelector('#print').onclick = () => printSchedule(tasks, today);
    const open = (id) => editTask(app, tasks.find((t) => t.id === id));
    host.querySelectorAll('.g-row[data-id]').forEach((b) => (b.onclick = () => open(b.dataset.id)));
    host.querySelectorAll('.g-bar').forEach((g) => {
      const t = tasks.find((x) => x.id === g.dataset.id);
      const st = ST[status(t, today)];
      g.onclick = () => { tip(null); open(t.id); };
      g.onpointermove = (e) => tip(`<b>${esc(t.name)}</b><span>${t.start} ～ ${t.end}（${dur(t)} 天）</span>
        <span>實際 ${Math.round(+t.progress || 0)}%・今天應達 ${Math.round(expAt(t, today) * 100)}%</span><span class="st-${status(t, today)}">${st.mark} ${st.label}</span>`, e);
      g.onpointerleave = () => tip(null);
    });
    if (sc) sc.addEventListener('scroll', () => tip(null), { passive: true });
  }

  function curveView(app, tasks, today, planned, actual) {
    const host = app.querySelector('#sch-body');
    const siteId = XY.state.currentSiteId;
    const hist = XY.state.progressHistory.filter((h) => h.siteId === siteId).sort((a, b) => (a.date < b.date ? -1 : 1));
    // 依實際可用寬度產生圖面，手機上文字不會被縮小
    const cw = Math.max(240, Math.min(720, (host.clientWidth || 360) - 30));
    const { svg, meta } = sCurve(tasks, hist, today, cw);
    host.innerHTML = `
      <div class="card s-card">
        <div class="s-head">
          <b>累計進度 S 曲線</b>
          <span class="s-leg"><span><i style="background:${PLAN}"></i>預定</span><span><i class="pt" style="background:${ACT}"></i>實際</span></span>
        </div>
        <div class="s-wrap">${svg}</div>
        <p class="muted s-note">實際進度於每次更新工項百分比時自動記錄（每天一筆）。</p>
      </div>
      <details class="card s-table">
        <summary>數據表（${hist.length} 筆實際紀錄）</summary>
        <table class="tbl">
          <thead><tr><th>日期</th><th>預定</th><th>實際</th><th>差異</th></tr></thead>
          <tbody>${hist.slice().reverse().map((h) => {
            const p = plannedAt(tasks, D(h.date)), df = h.actual - p;
            return `<tr><td>${h.date}</td><td>${pct(p)}</td><td>${pct(h.actual)}</td><td class="${df >= -0.05 ? 'ok' : df > -5 ? 'warn' : 'bad'}">${df >= 0 ? '+' : ''}${df.toFixed(1)}%</td></tr>`;
          }).join('') || '<tr><td colspan="4" class="muted">尚無紀錄</td></tr>'}</tbody>
        </table>
      </details>
      <div class="btn-row"><button class="btn ghost sm" id="print">${XY.icon('print')}列印 A3 進度表</button></div>`;
    host.querySelector('#print').onclick = () => printSchedule(tasks, today);

    // 十字線提示
    const el = host.querySelector('.s-svg');
    const hit = el.querySelector('.s-hit'), cross = el.querySelector('.s-cross');
    const { r0, r1, L, iw, T, ih, act } = meta;
    const actAt = (n) => { let v = null; act.forEach((p) => { if (p[0] <= n) v = p[1]; }); return v; };
    hit.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const sx = ((e.clientX - r.left) / r.width) * meta.W;
      const n = Math.round(r0 + ((sx - L) / iw) * (r1 - r0));
      const cx = L + ((n - r0) / Math.max(1, r1 - r0)) * iw;
      const p = plannedAt(tasks, n), a = n <= today ? actAt(n) : null;
      cross.style.display = '';
      cross.querySelector('line').setAttribute('x1', cx);
      cross.querySelector('line').setAttribute('x2', cx);
      const cp = cross.querySelector('.cp'), ca = cross.querySelector('.ca');
      cp.setAttribute('cx', cx); cp.setAttribute('cy', T + ih - (p / 100) * ih);
      ca.style.display = a == null ? 'none' : '';
      if (a != null) { ca.setAttribute('cx', cx); ca.setAttribute('cy', T + ih - (a / 100) * ih); }
      tip(`<b>${S(n)}</b><span><i class="sw" style="background:${PLAN}"></i>預定 ${pct(p)}</span>${a == null ? '' : `<span><i class="sw" style="background:${ACT}"></i>實際 ${pct(a)}</span>`}`, e);
    });
    hit.addEventListener('pointerleave', () => { cross.style.display = 'none'; tip(null); });
  }

  /* ---------- 工項編輯 ---------- */
  async function editTask(app, task) {
    const isNew = !task;
    const t = task || { id: XY.uid(), siteId: XY.state.currentSiteId, name: '', group: '', start: XY.today(), end: S(D(XY.today()) + 13), progress: 0, weight: '' };
    const groups = [...new Set(XY.store.bySite('schedules').map((x) => x.group).filter(Boolean))];
    const res = await XY.modal({
      title: isNew ? '新增工項' : '編輯工項',
      body: `
        <label class="field"><span>工項名稱</span><input id="t-name" value="${esc(t.name)}" placeholder="例如：3F 結構體"></label>
        <label class="field"><span>分類</span><input id="t-grp" list="t-grps" value="${esc(t.group)}" placeholder="例如：結構體工程"><datalist id="t-grps">${groups.map((g) => `<option value="${esc(g)}">`).join('')}</datalist></label>
        <div class="grid2">
          <label class="field"><span>開工日</span><input type="date" id="t-s" value="${t.start}"></label>
          <label class="field"><span>完工日</span><input type="date" id="t-e" value="${t.end}"></label>
        </div>
        <p class="muted t-dur" id="t-dur"></p>
        <div class="field"><span>完成百分比</span>
          <div class="t-prog"><input type="range" id="t-p" min="0" max="100" step="5" value="${+t.progress || 0}"><output id="t-pv">${+t.progress || 0}%</output></div>
          <div class="t-quick">${[0, 25, 50, 75, 100].map((v) => `<button type="button" class="chip" data-p="${v}">${v}%</button>`).join('')}</div>
        </div>
        <label class="field"><span>權重（選填，例如工程金額；空白則依工期天數）</span><input type="number" id="t-w" min="0" step="any" value="${esc(t.weight ?? '')}" placeholder="依工期"></label>`,
      actions: [
        ...(isNew ? [] : [{ label: '刪除', cls: 'danger-ghost', value: 'del' }]),
        { label: '取消', value: null },
        {
          label: '儲存',
          onClick: (w) => {
            const v = (s) => w.querySelector(s).value;
            const name = v('#t-name').trim();
            if (!name) { XY.toast('請輸入工項名稱', 'bad'); return false; }
            if (!v('#t-s') || !v('#t-e')) { XY.toast('請填寫起訖日期', 'bad'); return false; }
            if (D(v('#t-e')) < D(v('#t-s'))) { XY.toast('完工日不可早於開工日', 'bad'); return false; }
            return { name, group: v('#t-grp').trim(), start: v('#t-s'), end: v('#t-e'), progress: +v('#t-p'), weight: v('#t-w') === '' ? '' : +v('#t-w') };
          },
        },
      ],
      onMount: (w) => {
        const r = w.querySelector('#t-p'), o = w.querySelector('#t-pv');
        const durEl = w.querySelector('#t-dur');
        const upd = () => {
          const s = w.querySelector('#t-s').value, e = w.querySelector('#t-e').value;
          durEl.textContent = s && e ? (D(e) >= D(s) ? `工期 ${D(e) - D(s) + 1} 天` : '⚠ 完工日早於開工日') : '';
        };
        r.oninput = () => (o.textContent = r.value + '%');
        w.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { r.value = b.dataset.p; r.oninput(); }));
        w.querySelector('#t-s').onchange = upd;
        w.querySelector('#t-e').onchange = upd;
        upd();
      },
    });
    if (res === 'del') {
      if (!(await XY.confirm(`刪除工項「${t.name}」？`, '刪除', true))) return;
      XY.state.schedules = XY.state.schedules.filter((x) => x !== t);
    } else if (res) {
      Object.assign(t, res);
      if (isNew) { t.order = Date.now(); XY.state.schedules.push(t); }
    } else return;
    snapshot();
    XY.store.save();
    page(app);
    XY.toast(res === 'del' ? '已刪除工項' : '已儲存', 'ok');
  }

  async function applyTemplate(app) {
    const has = XY.store.bySite('schedules').length;
    const res = await XY.modal({
      title: '套用範本：一般 RC 建築',
      body: `
        <p class="muted">依開工日自動排出 19 個常見工項（約 340 天），套用後可再逐項調整日期與權重。</p>
        <label class="field"><span>開工日</span><input type="date" id="tp-s" value="${XY.today()}"></label>
        ${has ? `<p class="warn-note">⚠ 目前工地已有 ${has} 個工項，套用會<b>取代</b>全部工項與進度紀錄。</p>` : ''}`,
      actions: [{ label: '取消', value: null }, { label: has ? '取代並套用' : '套用', cls: has ? 'danger' : 'primary', onClick: (w) => w.querySelector('#tp-s').value || false }],
    });
    if (!res) return;
    const siteId = XY.state.currentSiteId;
    const s0 = D(res);
    XY.state.schedules = XY.state.schedules.filter((t) => t.siteId !== siteId);
    XY.state.progressHistory = XY.state.progressHistory.filter((h) => h.siteId !== siteId);
    TEMPLATE.forEach(([group, name, off, len], i) => {
      XY.state.schedules.push({ id: XY.uid(), siteId, group, name, start: S(s0 + off), end: S(s0 + off + len - 1), progress: 0, weight: '', order: i });
    });
    snapshot();
    XY.store.save();
    filter = 'all';
    page(app);
    XY.toast('已套用範本', 'ok');
  }

  /* ---------- 列印（A3 橫向） ---------- */
  function printSchedule(tasks, today) {
    const site = XY.store.site();
    const rows = [];
    grouped(tasks).forEach((g) => {
      rows.push({ type: 'group', name: g.name, start: g.start, end: g.end, progress: g.progress });
      g.list.forEach((t) => rows.push({ type: 'task', t, st: status(t, today) }));
    });
    const r0 = Math.min(...tasks.map((t) => D(t.start))) - 2;
    const r1 = Math.max(...tasks.map((t) => D(t.end))) + 6;
    // A3 橫向可列印寬約 396mm；以 1500px 為基準自動決定每日寬度
    const nameW = 170;
    const ppd = Math.max(2, Math.min(24, (1500 - nameW) / (r1 - r0 + 1)));
    const planned = plannedAt(tasks, today), actual = actualOf(tasks);
    const hist = XY.state.progressHistory.filter((h) => h.siteId === XY.state.currentSiteId);
    const curve = sCurve(tasks, hist, today, 680).svg;
    const html = `
      <div class="pr-sheet pr-sch">
        <h1 class="pr-title">施工進度表</h1>
        <div class="pr-meta">
          <span>工程名稱：${esc(site ? site.name : '')}</span>
          <span>列印日期：${XY.today()}</span>
          <span>預定進度：${pct(planned)}</span>
          <span>實際進度：${pct(actual)}</span>
          <span>差異：${(actual - planned >= 0 ? '+' : '') + (actual - planned).toFixed(1)}%</span>
        </div>
        <div class="pr-gantt">${ganttSVG(rows, [r0, r1], { ppd, rowH: 24, head: 40, nameW, today })}</div>
        <div class="pr-sch-bottom">
          <table class="pr-table">
            <thead><tr><th>分類</th><th>工項</th><th>開工</th><th>完工</th><th>工期</th><th>應達</th><th>實際</th><th>狀態</th></tr></thead>
            <tbody>${rows.filter((r) => r.type === 'task').map(({ t, st }) => `<tr>
              <td>${esc(t.group || '')}</td><td>${esc(t.name)}</td><td>${t.start}</td><td>${t.end}</td><td>${dur(t)} 天</td>
              <td>${Math.round(expAt(t, today) * 100)}%</td><td>${Math.round(+t.progress || 0)}%</td><td>${ST[st].mark} ${ST[st].label}</td></tr>`).join('')}</tbody>
          </table>
          <div class="pr-curve"><b>S 曲線</b><span class="pr-leg"><i style="background:${PLAN}"></i>預定　<i style="background:${ACT}"></i>實際</span>${curve}</div>
        </div>
        <div class="pr-sign"><div>製表</div><div>工地主任</div><div>專案經理</div></div>
      </div>`;
    XY.printHTML(html, `施工進度表_${site ? site.name : ''}_${XY.today()}`, true, 'A3');
  }

  XY.route('schedule', page);
})();
