/* 首頁 */
(function () {
  'use strict';
  const XY = window.XY;
  const esc = XY.esc;

  /* ---------- 最新更新 ---------- */
  const SEEN_KEY = 'xunyi-news-seen';
  const seenVer = () => { try { return localStorage.getItem(SEEN_KEY) || ''; } catch (_) { return ''; } };
  const markSeen = (v) => { try { localStorage.setItem(SEEN_KEY, v); } catch (_) { /* 無痕模式略過 */ } };

  const newsItems = (items) => `<ul class="news-list">${items.map((it) => `
    <li>${XY.icon(it.icon || 'info')}<span>${esc(it.text)}</span></li>`).join('')}</ul>`;

  function newsCard() {
    const log = XY.changelog || [];
    if (!log.length) return '';
    const top = log[0];
    const isNew = seenVer() !== top.ver;
    return `
      <section class="news card">
        <div class="news-h">
          <span class="news-ico">${XY.icon('megaphone')}</span>
          <b>最新更新</b>
          ${isNew ? '<span class="news-new">NEW</span>' : ''}
        </div>
        <div class="news-date">${top.date}<span>v${esc(top.ver)}・${esc(top.title)}</span></div>
        ${newsItems(top.items)}
        <button class="btn ghost sm" id="news-all">查看全部更新</button>
      </section>`;
  }

  /* 更新前資料：列出自動保留的快照，可還原、下載或刪除 */
  async function snapDialog(app) {
    const snaps = await XY.store.snapshots();
    const fmt = (t) => { const d = new Date(t); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
    const sum = (s) => `${s.sites} 個工地・檢查 ${s.records}・缺失 ${s.defects}・日誌 ${s.logs}・圖面 ${s.plans}・工項 ${s.schedules}`;
    await XY.modal({
      title: '更新前資料',
      wide: true,
      body: `<p class="muted" style="margin:0 0 10px;font-size:.84rem">每次版本更新時，APP 會在套用新版前自動保留一份當時的資料（含照片），最多保留最近 ${3} 份。萬一新版資料有問題，可從這裡還原。</p>
        ${snaps.length ? `<div class="snap-list">${snaps.map((s) => `
          <div class="snap" data-id="${s.id}">
            <div class="snap-main">
              <b>${s.reason === 'restore' ? '還原前的資料' : '版本更新前'}<small>${fmt(s.at)}</small></b>
              ${s.reason === 'update' ? `<small>版本 ${esc(s.from)} → ${esc(s.to)}</small>` : '<small>執行「還原」時自動保留</small>'}
              <small>${sum(s.summary)}</small>
            </div>
            <div class="snap-acts">
              <button class="btn primary sm" data-a="restore">還原</button>
              <button class="btn ghost sm" data-a="dl">下載</button>
              <button class="btn danger-ghost sm" data-a="del" aria-label="刪除">${XY.icon('trash')}</button>
            </div>
          </div>`).join('')}</div>` : '<div class="empty-state">' + XY.icon('swap') + '<p>目前沒有更新前資料</p><small>下次版本更新時會自動保留一份。</small></div>'}`,
      actions: [{ label: '關閉', value: null }],
      onMount: (w, close) => {
        w.querySelectorAll('.snap [data-a]').forEach((b) => (b.onclick = async () => {
          const id = b.closest('.snap').dataset.id;
          const s = snaps.find((x) => x.id === id);
          if (b.dataset.a === 'restore') {
            if (!(await XY.confirm(`把資料還原成「${fmt(s.at)}」那一份？目前的資料會先自動另存一份，之後仍可從這裡換回來。`, '還原', true))) return;
            await XY.store.restoreSnapshot(id);
            close(null);
            XY.toast('已還原', 'ok');
            XY.render();
          } else if (b.dataset.a === 'dl') {
            const data = await XY.store.exportSnapshot(id);
            await XY.saveFile(new Blob([JSON.stringify(data)], { type: 'application/json' }), `巡邑工具箱_更新前資料_${new Date(s.at).toISOString().slice(0, 10)}.json`);
          } else if (b.dataset.a === 'del') {
            if (!(await XY.confirm('刪除這份更新前資料？刪除後無法還原。', '刪除', true))) return;
            await XY.store.deleteSnapshot(id);
            close(null);
            snapDialog(app);
          }
        }));
      },
    });
  }

  async function showAllNews(app) {
    const log = XY.changelog || [];
    markSeen(log[0].ver);
    const badge = app.querySelector('.news-new');
    if (badge) badge.remove();
    await XY.modal({
      title: '全部更新紀錄',
      wide: true,
      body: `<div class="news-all">${log.map((e) => `
        <section>
          <div class="news-date">${e.date}<span>v${esc(e.ver)}・${esc(e.title)}</span></div>
          ${newsItems(e.items)}
        </section>`).join('')}</div>`,
      actions: [{ label: '關閉', value: null }],
    });
  }

  XY.route('', async (app) => {
    const site = XY.store.site();
    const defects = XY.store.bySite('defects');
    const today = XY.today();
    const open = defects.filter((d) => d.status !== 'done');
    const overdue = open.filter((d) => d.due && d.due < today);
    const recs = XY.store.bySite('records');

    const d = new Date();
    const week = '日一二三四五六'[d.getDay()];

    app.innerHTML = `
      <section class="hero">
        <svg class="hero-grid" aria-hidden="true"><defs>
          <pattern id="g-s" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="rgba(255,255,255,.06)"/></pattern>
          <pattern id="g-l" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="url(#g-s)"/><path d="M80 0H0V80" fill="none" stroke="rgba(255,255,255,.12)"/></pattern>
        </defs><rect width="100%" height="100%" fill="url(#g-l)"/></svg>
        <svg class="hero-city" viewBox="0 0 600 90" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 90V62h28V40h22v22h16V28h30v34h14V50h24v40zM148 90V34l20-12 20 12v56zM200 90V54h18V18h26v36h14V44h30v46zM300 90V30h40v60zM350 90V58h14V8l6-8 6 8v50h14v32zM400 90V46h34v44zM444 90V26h22v-8h12v8h22v64zM512 90V52h26V36h30v54zM576 90V64h24v26z" fill="rgba(110,18,58,.32)"/>
        </svg>
        <div class="hero-top">
          <span class="hero-date">${XY.icon('calendar')} <span id="hero-day">${d.getMonth() + 1}/${d.getDate()}（${week}）</span>
            <span class="hero-clock">${XY.icon('clock')}<b id="hero-time"></b></span></span>
          <div class="hero-right">
            <button class="site-chip light" data-act="switch-site">${XY.icon('building')}<span>${esc(site ? site.name : '建立工地')}</span></button>
            <div class="hero-mini">
              <button class="hero-guide" data-act="tour">${XY.icon('info')}導引</button>
              <button class="hero-guide" id="acct-btn">${XY.icon('users')}${esc(XY.auth.currentUser())}${XY.auth.isDefault() ? '<i class="dot"></i>' : ''}</button>
            </div>
          </div>
        </div>
        <div class="hero-main">
          <div class="mascot-wrap">${XY.mascot(150)}</div>
          <h1 class="brand"><span>工地</span><b class="brand-tb">巡查箱${XY.changelog && XY.changelog[0] ? `<button class="ver-badge" id="ver-badge" title="查看更新內容">v${XY.esc(XY.changelog[0].ver)}</button>` : ''}</b></h1>
          <p class="tagline">隨帶隨查　無所不能</p>
        </div>
        <div class="stats">
          <a class="stat" href="#/self-check"><b>${recs.length}</b><span>檢查紀錄</span></a>
          <a class="stat ${open.length ? 'warn' : ''}" href="#/defects"><b>${open.length}</b><span>待改善</span></a>
          <a class="stat ${overdue.length ? 'bad' : ''}" href="#/defects"><b>${overdue.length}</b><span>已逾期</span></a>
        </div>
      </section>

      <nav class="tools">
        ${XY.tools
          .map(
            (t, i) => `
          <a class="tool-card tone-${t.tone}" href="#/${t.id}" style="--i:${i}">
            <span class="tool-ico">${XY.icon(t.icon)}</span>
            <span class="tool-text"><b>${t.name}</b><small>${t.desc}</small></span>
            <span class="tool-go">${XY.icon('chevron')}</span>
          </a>`
          )
          .join('')}
      </nav>

      ${newsCard()}

      <section class="backup">
        <div>
          <b>資料備份</b>
          <small>資料只存在這台裝置的瀏覽器中，建議定期匯出備份檔。每次版本更新前，也會自動保留一份更新前的資料。</small>
        </div>
        <div class="btn-row">
          <button class="btn ghost sm" id="bk-out">${XY.icon('download')}匯出</button>
          <button class="btn ghost sm" id="bk-in">${XY.icon('upload')}匯入</button>
          <button class="btn ghost sm" id="bk-snap">${XY.icon('swap')}更新前資料</button>
        </div>
      </section>
      <footer class="foot">巡邑營造工具箱・資料僅儲存於本機・計算結果請以設計圖說為準
        <span class="ver">程式版本 ${XY.BUILD || ''}</span>
        <span class="ver">${window.isSecureContext ? '離線功能準備中…' : '目前以 http 開啟：無法離線使用（需 https）'}</span></footer>
    `;
    if (XY.pwa.offlineReady) XY.pwa.paint();

    const allBtn = app.querySelector('#news-all');
    if (allBtn) allBtn.onclick = () => showAllNews(app);
    const vb = app.querySelector('#ver-badge');
    if (vb) vb.onclick = () => showAllNews(app);

    // 即時時鐘：每秒更新；離開首頁就停止；跨過午夜時日期也跟著換
    clearInterval(XY._clock);
    const tick = () => {
      const t = document.getElementById('hero-time');
      if (!t) { clearInterval(XY._clock); return; }
      const n = new Date(), p = (v) => String(v).padStart(2, '0');
      t.textContent = `${p(n.getHours())}:${p(n.getMinutes())}:${p(n.getSeconds())}`;
      document.getElementById('hero-day').textContent = `${n.getMonth() + 1}/${n.getDate()}（${'日一二三四五六'[n.getDay()]}）`;
    };
    tick();
    XY._clock = setInterval(tick, 1000);

    app.querySelector('#acct-btn').onclick = () => XY.auth.changeDialog();
    app.querySelector('#bk-out').onclick = () => XY.backup();
    app.querySelector('#bk-snap').onclick = () => snapDialog(app);
    app.querySelector('#bk-in').onclick = async () => {
      const [f] = await XY.pickFile('application/json,.json');
      if (!f) return;
      if (!(await XY.confirm('匯入會覆蓋目前所有資料，確定要匯入嗎？', '匯入', true))) return;
      try {
        await XY.store.importAll(JSON.parse(await f.text()));
        XY.toast('匯入完成', 'ok');
        XY.render();
      } catch (e) {
        XY.toast('匯入失敗：' + e.message, 'bad');
      }
    };

    // 延遲後再確認一次：仍在首頁、仍無工地、且沒有其他對話框開著才跳出
    if (!XY.state.sites.length) setTimeout(() => {
      if (!XY.state.sites.length && /^#?\/?$/.test(location.hash) && !document.querySelector('.modal-wrap')) XY.siteDialog(true);
    }, 400);
  });
})();
