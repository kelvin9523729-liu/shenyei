/* 平面圖巡查筆記 */
(function () {
  'use strict';
  const XY = window.XY;
  const esc = XY.esc;

  /* 匯入圖面：仿手機系統選單，可選 掃描文件／拍照／選擇照片／附加檔案；mode 給定時略過選單 */
  async function importDrawing(mode, anchor) {
    if (!mode) {
      mode = await XY.sourceMenu([
        { v: 'scan', icon: 'scanDoc', label: '掃描文件', sub: '拍紙本圖面，自動抓四角、拉正、去陰影' },
        { v: 'camera', icon: 'camera', label: '拍照', sub: '直接拍照，不做處理' },
        { v: 'photo', icon: 'image', label: '選擇照片', sub: '從相簿挑選' },
        '-',
        { v: 'file', icon: 'file', label: '附加檔案', sub: 'JPG、PNG、WebP、SVG 或 PDF（PDF 取第 1 頁）' },
        { note: '不支援：' + XY.FILE_TYPES.no },
      ], anchor || (document.activeElement && document.activeElement.closest('button')));
      if (!mode) return null;
    }
    if (mode === 'scan') return XY.scanDrawing();
    const [f] = mode === 'camera' ? await XY.pickFile('image/*', false, true)
      : mode === 'photo' ? await XY.pickFile('image/*')
      : await XY.pickFile('image/*,application/pdf,.pdf,.svg');
    if (!f) return null;
    XY.lastFileName = f.name.replace(/\.[^.]+$/, ''); // 供自動判斷樓層／類別
    XY.toast('圖面處理中…');
    try {
      return await XY.readDrawingFile(f);
    } catch (e) {
      // 讀不了：用對話框說明原因（提示訊息太短看不完）
      XY.modal({ title: '這個檔案無法當成圖面', body: `<p>${esc(e.userMsg ? e.message : '圖檔讀取失敗（' + (e.message || '未知原因') + '），請改用 JPG、PNG 或 PDF。')}</p><p class="muted" style="font-size:.82rem">檔案：${esc(f.name || '')}（${(f.size / 1048576).toFixed(1)} MB）</p>`, actions: [{ label: '知道了', value: null }] });
      return null;
    }
  }
  XY.importDrawing = importDrawing;

  /* ---------- 樓層與專業類別 ---------- */
  const DISCS = ['建築', '結構', '機電', '消防', '其他'];
  const CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
  // 中文數字（一～九十九）轉數字
  const cnNum = (s) => {
    if (/^\d+$/.test(s)) return +s;
    const i = s.indexOf('十');
    if (i < 0) return CN[s] || 0;
    const tens = i === 0 ? 1 : CN[s[i - 1]] || 0;
    return tens * 10 + (CN[s[i + 1]] || 0);
  };
  // 從檔名猜樓層：「地下一層」→B1F、「3F」「三樓」→3F、「屋頂」→RF
  function guessFloor(name) {
    let m = name.match(/地下\s*([一二三四五六七八九十\d]+)\s*[層樓]?/);
    if (m) return `B${cnNum(m[1])}F`;
    m = name.match(/\bB\s*(\d+)\s*F?\b/i);
    if (m) return `B${+m[1]}F`;
    if (/屋頂|屋突|\bRF\b|\bR\d?F\b/i.test(name)) return 'RF';
    m = name.match(/(\d+)\s*(F|樓|層)/i) || name.match(/([一二三四五六七八九十]+)\s*[樓層]/);
    if (m) return `${cnNum(m[1])}F`;
    return '';
  }
  function guessDisc(name) {
    if (/消防/.test(name)) return '消防';
    if (/結構|\bS\d/i.test(name)) return '結構';
    if (/水電|機電|電氣|給排水|空調|弱電|\bE\d|\bP\d|\bM\d/i.test(name)) return '機電';
    if (/建築|\bA\d/i.test(name)) return '建築';
    return '其他';
  }
  // 樓層排序：RF → 高樓層 → 1F → B1F → B2F → 未分樓層
  const floorRank = (f) => {
    if (!f) return -9999;
    if (/^RF$/i.test(f)) return 9999;
    const b = f.match(/^B(\d+)/i);
    if (b) return -(+b[1]);
    const n = f.match(/^(\d+)/);
    return n ? +n[1] : -9000;
  };
  const normFloor = (s) => {
    s = (s || '').trim().toUpperCase().replace(/樓|層/g, '');
    if (!s) return '';
    if (/^B\d+$/.test(s) || /^\d+$/.test(s)) s += 'F';
    return s;
  };

  async function planInfoDialog(title, p) {
    return XY.modal({
      title,
      body: `
        <label class="field"><span>圖面名稱</span><input id="pi-name" value="${esc(p.name)}" placeholder="例如：A2-1 地下二層平面圖"></label>
        <div class="grid2">
          <label class="field"><span>樓層</span><input id="pi-floor" value="${esc(p.floor || '')}" placeholder="例如：B1F、3F、RF" list="pi-floors">
            <datalist id="pi-floors">${['RF', '5F', '4F', '3F', '2F', '1F', 'B1F', 'B2F', 'B3F'].map((f) => `<option value="${f}">`).join('')}</datalist></label>
          <label class="field"><span>專業類別</span><select id="pi-disc">${DISCS.map((d) => `<option ${p.disc === d ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
        </div>
        <p class="muted" style="margin:0;font-size:.8rem">樓層與類別會依檔名自動判斷，可再修改。</p>`,
      actions: [{ label: '取消', value: null }, {
        label: '確定',
        onClick: (w) => ({ name: w.querySelector('#pi-name').value.trim(), floor: normFloor(w.querySelector('#pi-floor').value), disc: w.querySelector('#pi-disc').value }),
      }],
      onMount: (w) => {
        // 改名稱時，若使用者還沒動過樓層／類別，就跟著重新判斷
        const nm = w.querySelector('#pi-name'), fl = w.querySelector('#pi-floor'), ds = w.querySelector('#pi-disc');
        let touchedF = !!p.floor, touchedD = !!p.disc;
        fl.oninput = () => (touchedF = true);
        ds.onchange = () => (touchedD = true);
        nm.oninput = () => {
          if (!touchedF) fl.value = guessFloor(nm.value);
          if (!touchedD) ds.value = guessDisc(nm.value);
        };
        nm.oninput();
      },
    });
  }

  async function listPage(app) {
    if (!(await XY.requireSite())) return;
    const plans = XY.store.bySite('plans');
    const thumbs = await Promise.all(plans.map((p) => XY.store.getBlob(p.imageId)));
    const thumbOf = new Map(plans.map((p, i) => [p, thumbs[i]]));
    const groups = new Map();
    plans.slice().sort((a, b) => floorRank(b.floor) - floorRank(a.floor) || DISCS.indexOf(a.disc) - DISCS.indexOf(b.disc) || (a.createdAt || 0) - (b.createdAt || 0))
      .forEach((p) => { const k = p.floor || ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); });
    const card = (p) => {
      const open = p.pins.filter((x) => x.status !== 'done').length;
      const total = p.pins.length;
      return `<a class="plan-card" href="#/plan-notes/${p.id}">
        <span class="plan-thumb"><img src="${thumbOf.get(p) || ''}" alt=""></span>
        <span class="plan-info">
          <b><em class="disc disc-${DISCS.indexOf(p.disc || '其他')}">${esc(p.disc || '其他')}</em>${esc(p.name)}</b>
          ${total ? `<span class="pin-count ${open ? 'open' : 'done'}" title="${open ? `${open} 個待改善` : '全部已改善'}">${open || total}</span>
            <small>${open ? `${open} 個待改善` : '✓ 全部已改善'}・共 ${total} 個標記</small>` : '<small>還沒有標記</small>'}
        </span>
      </a>`;
    };
    app.innerHTML = `
      ${XY.pageHeader('平面圖巡查筆記')}
      <div class="page">
        <p class="lead">上傳平面圖後，在圖上點位置記錄問題、照片與負責單位，一路追蹤到改善完成。</p>
        ${XY.fileTypesHTML('drawing', '<br>也可以直接用手機拍紙本圖（掃描文件）。')}
        ${plans.length ? `
          <div class="toolbar"><span class="muted">${plans.length} 張圖面・${groups.size} 個樓層</span><button class="btn primary sm" id="up">${XY.icon('plus')}上傳平面圖</button></div>
          ${[...groups.entries()].map(([f, list]) => `
            <h3 class="floor-h">${esc(f || '未分樓層')}</h3>
            <div class="plan-grid">${list.map(card).join('')}</div>`).join('')}` : `
          <div class="empty-state big">
            ${XY.icon('pin')}
            <p>還沒有平面圖</p>
            <button class="btn primary" id="up">${XY.icon('plus')}上傳第一張平面圖</button>
          </div>`}
      </div>`;
    app.querySelector('#up').onclick = async () => {
      const url = await importDrawing();
      if (!url) return;
      const info = await planInfoDialog('圖面資料', { name: XY.lastFileName || '' });
      if (!info) return;
      const id = XY.uid();
      await XY.store.putBlob(id, url, 'plan');
      const p = { id: XY.uid(), siteId: XY.state.currentSiteId, name: info.name || '未命名圖面', floor: info.floor, disc: info.disc, imageId: id, pins: [], createdAt: Date.now() };
      XY.state.plans.push(p);
      await XY.store.flush();
      XY.go('#/plan-notes/' + p.id);
    };
  }

  const askName = (title, ph, val = '') =>
    XY.modal({
      title,
      body: `<label class="field"><input id="nm" placeholder="${esc(ph)}" value="${esc(val)}"></label>`,
      actions: [{ label: '取消', value: null }, { label: '確定', onClick: (w) => w.querySelector('#nm').value.trim() }],
    });
  XY.askName = askName;

  async function planPage(app, plan) {
    let addMode = false;
    let filter = 'all';
    app.innerHTML = `
      ${XY.pageHeader('平面圖巡查筆記', { back: '#/plan-notes' })}
      <div class="page plan-page">
        <div class="plan-head">
          <h2>${esc(`${plan.floor ? plan.floor + '・' : ''}${plan.name}`)}</h2>
          <button class="icon-btn" id="rename" aria-label="改名">${XY.icon('edit')}</button>
          <button class="icon-btn" id="delplan" aria-label="刪除圖面">${XY.icon('trash')}</button>
        </div>
        <div class="viewer-wrap">
          <div id="vw"></div>
          <div class="v-ui v-tools">
            <button class="icon-btn" data-z="1.3" aria-label="放大">${XY.icon('zoomIn')}</button>
            <button class="icon-btn" data-z="0.77" aria-label="縮小">${XY.icon('zoomOut')}</button>
            <button class="icon-btn" id="fit" aria-label="全圖">${XY.icon('fit')}</button>
          </div>
          <button class="v-ui fab" id="addmode">${XY.icon('plus')}<span>新增標記</span></button>
          <div class="v-ui mode-tip" id="tip">點圖面上的位置放置標記</div>
        </div>
        <div class="seg sm">
          <button data-f="all" class="on">全部</button><button data-f="open">待改善</button><button data-f="done">已改善</button>
        </div>
        <div class="pin-list" id="plist"></div>
      </div>`;

    const $ = (s) => app.querySelector(s);
    const img = await XY.loadImage(await XY.store.getBlob(plan.imageId));
    const viewer = XY.createViewer($('#vw'), {
      onTap: async (pt) => {
        const pinEl = pt.target.closest('.pin');
        if (pinEl) return editPin(plan.pins.find((p) => p.id === pinEl.dataset.id));
        if (!addMode || pt.x < 0 || pt.y < 0 || pt.x > 1 || pt.y > 1) return;
        const no = plan.pins.reduce((m, p) => Math.max(m, p.no), 0) + 1;
        const pin = { id: XY.uid(), no, x: pt.x, y: pt.y, title: '', desc: '', status: 'open', date: XY.today(), photos: [] };
        setMode(false);
        const ok = await editPin(pin, true);
        if (ok) { plan.pins.push(pin); save(); }
      },
    });
    viewer.setSize(img.naturalWidth, img.naturalHeight);
    viewer.stage.innerHTML = `<img class="v-img" src="${img.src}" alt="${esc(plan.name)}" draggable="false"><div class="pins"></div>`;
    requestAnimationFrame(() => viewer.fit());

    const setMode = (on) => {
      addMode = on;
      $('#addmode').classList.toggle('on', on);
      $('#addmode span').textContent = on ? '取消' : '新增標記';
      $('#tip').classList.toggle('show', on);
      $('#vw').classList.toggle('adding', on);
    };
    $('#addmode').onclick = () => setMode(!addMode);
    app.querySelectorAll('[data-z]').forEach((b) => (b.onclick = () => viewer.zoom(+b.dataset.z)));
    $('#fit').onclick = () => viewer.fit();
    $('#rename').onclick = async () => {
      const r = await planInfoDialog('圖面資料', plan);
      if (r) { Object.assign(plan, r, { name: r.name || plan.name }); save(); app.querySelector('.plan-head h2').textContent = `${plan.floor ? plan.floor + '・' : ''}${plan.name}`; }
    };
    $('#delplan').onclick = async () => {
      if (!(await XY.confirm(`刪除「${plan.name}」與其中 ${plan.pins.length} 個標記？`, '刪除', true))) return;
      XY.state.plans = XY.state.plans.filter((p) => p !== plan);
      XY.store.delBlob(plan.imageId);
      XY.store.save();
      XY.go('#/plan-notes');
    };
    app.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => {
      filter = b.dataset.f;
      app.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }));

    const save = () => { XY.store.save(); draw(); };

    function draw() {
      const pins = plan.pins.filter((p) => filter === 'all' || (filter === 'done' ? p.status === 'done' : p.status !== 'done'));
      viewer.stage.querySelector('.pins').innerHTML = pins.map((p) => `
        <button class="pin ${p.status === 'done' ? 'done' : ''}" data-id="${p.id}" style="left:${p.x * 100}%;top:${p.y * 100}%" aria-label="標記 ${p.no}">
          <span>${p.no}</span></button>`).join('');
      $('#plist').innerHTML = pins.slice().sort((a, b) => a.no - b.no).map((p) => `
        <button class="pin-row ${p.status === 'done' ? 'done' : ''}" data-id="${p.id}">
          <span class="pin-no">${p.no}</span>
          <span class="row-main"><b>${esc(p.title || '（未填內容）')}</b><small>${esc(p.date)}${p.desc ? '・' + esc(p.desc) : ''}</small></span>
          <span class="badge ${p.status === 'done' ? 'ok' : 'warn'}">${p.status === 'done' ? '已改善' : '待改善'}</span>
        </button>`).join('') || '<p class="empty">尚無標記，按「新增標記」後點圖面位置。</p>';
      app.querySelectorAll('.pin-row').forEach((b) => (b.onclick = () => editPin(plan.pins.find((p) => p.id === b.dataset.id))));
    }

    async function editPin(pin, isNew) {
      const photos = pin.photos.slice();
      const res = await XY.modal({
        title: `標記 #${pin.no}`,
        body: `
          <label class="field"><span>問題／事項</span><input id="p-title" value="${esc(pin.title)}" placeholder="例如：柱筋保護層不足"></label>
          <label class="field"><span>說明</span><textarea id="p-desc" rows="2">${esc(pin.desc)}</textarea></label>
          <div class="grid2">
            <label class="field"><span>日期</span><input type="date" id="p-date" value="${pin.date}"></label>
            <label class="field"><span>狀態</span><select id="p-st"><option value="open">待改善</option><option value="done" ${pin.status === 'done' ? 'selected' : ''}>已改善</option></select></label>
          </div>
          <div class="field"><span>照片</span><div class="photos" id="p-ph"></div></div>
          ${isNew ? '' : `<button class="btn ghost sm" id="p-def" type="button">${XY.icon('flag')}轉入缺失改善追蹤</button>`}`,
        actions: [
          ...(isNew ? [] : [{ label: '刪除', cls: 'danger-ghost', value: 'del' }]),
          { label: '取消', value: null },
          { label: '儲存', onClick: (w) => ({ title: w.querySelector('#p-title').value.trim(), desc: w.querySelector('#p-desc').value.trim(), date: w.querySelector('#p-date').value, status: w.querySelector('#p-st').value }) },
        ],
        onMount: (w, close) => {
          XY.photoStrip(w.querySelector('#p-ph'), photos);
          const b = w.querySelector('#p-def');
          if (b) b.onclick = () => {
            const due = new Date(); due.setDate(due.getDate() + 7);
            XY.state.defects.push({ id: XY.uid(), siteId: XY.state.currentSiteId, source: '平面圖', title: w.querySelector('#p-title').value.trim() || `標記 #${pin.no}`,
              location: `${plan.name} #${pin.no}`, desc: w.querySelector('#p-desc').value.trim(), foundDate: pin.date, vendorId: '', due: due.toISOString().slice(0, 10),
              status: 'open', photos: photos.slice(), fixPhotos: [], fixDate: '', fixNote: '' });
            XY.store.save();
            XY.toast('已加入缺失改善追蹤', 'ok');
            // 防止重複轉入
            b.disabled = true;
            b.textContent = '已轉入缺失改善追蹤';
          };
        },
      });
      if (res === 'del') {
        plan.pins = plan.pins.filter((p) => p !== pin);
        save();
        return false;
      }
      if (!res) return false;
      Object.assign(pin, res, { photos });
      save();
      return true;
    }
    draw();
  }

  XY.route('plan-notes', async (app, [id]) => {
    if (!id) return listPage(app);
    const plan = XY.state.plans.find((p) => p.id === id);
    if (!plan) return XY.go('#/plan-notes');
    planPage(app, plan);
  });
})();
