/* 缺失改善追蹤 */
(function () {
  'use strict';
  const XY = window.XY;
  const esc = XY.esc;
  let fStatus = 'open';
  let fVendor = 'all';

  const vendors = () => XY.store.bySite('vendors');
  const vendorName = (id) => (vendors().find((v) => v.id === id) || {}).name || '';

  function stateOf(d) {
    if (d.status === 'done') return 'done';
    if (d.due && d.due < XY.today()) return 'overdue';
    return 'open';
  }

  async function listPage(app) {
    if (!(await XY.requireSite())) return;
    const all = XY.store.bySite('defects');
    const cnt = { open: 0, overdue: 0, done: 0 };
    all.forEach((d) => { const s = stateOf(d); cnt[s]++; if (s === 'overdue') cnt.open++; });

    const shown = all
      .filter((d) => {
        const s = stateOf(d);
        if (fStatus === 'open' && s === 'done') return false;
        if (fStatus === 'overdue' && s !== 'overdue') return false;
        if (fStatus === 'done' && s !== 'done') return false;
        if (fVendor === 'none' && d.vendorId) return false;
        if (fVendor !== 'all' && fVendor !== 'none' && d.vendorId !== fVendor) return false;
        return true;
      })
      .sort((a, b) => (a.due || '9') > (b.due || '9') ? 1 : -1);

    app.innerHTML = `
      ${XY.pageHeader('缺失改善追蹤')}
      <div class="page">
        <div class="kpis">
          <button class="kpi k-open ${fStatus === 'open' ? 'on' : ''}" data-s="open"><b>${cnt.open}</b><span>未改善</span></button>
          <button class="kpi k-over ${fStatus === 'overdue' ? 'on' : ''}" data-s="overdue"><b>${cnt.overdue}</b><span>已逾期</span></button>
          <button class="kpi k-done ${fStatus === 'done' ? 'on' : ''}" data-s="done"><b>${cnt.done}</b><span>已改善</span></button>
          <button class="kpi k-all ${fStatus === 'all' ? 'on' : ''}" data-s="all"><b>${all.length}</b><span>全部</span></button>
        </div>
        <div class="toolbar">
          <select id="fv" class="select">
            <option value="all">全部廠商</option><option value="none" ${fVendor === 'none' ? 'selected' : ''}>未指定廠商</option>
            ${vendors().map((v) => `<option value="${v.id}" ${fVendor === v.id ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}
          </select>
          <button class="btn ghost sm" id="vendors">${XY.icon('users')}廠商名單</button>
          <button class="btn ghost sm" id="print">${XY.icon('print')}列印</button>
          <button class="btn primary sm" id="add">${XY.icon('plus')}新增</button>
        </div>
        <div class="defect-list">
          ${shown.map((d) => {
            const s = stateOf(d);
            const left = d.due ? XY.daysBetween(XY.today(), d.due) : null;
            const tag = s === 'done' ? `<span class="badge ok">已改善 ${esc(d.fixDate || '')}</span>`
              : s === 'overdue' ? `<span class="badge bad">逾期 ${-left} 天</span>`
              : left != null ? `<span class="badge warn">剩 ${left} 天</span>` : '<span class="badge">未設期限</span>';
            return `<button class="defect s-${s}" data-id="${d.id}">
              <span class="defect-bar"></span>
              <span class="defect-main">
                <b>${esc(d.title)}</b>
                <small>${XY.icon('pin')}${esc(d.location || '未填位置')}　${XY.icon('users')}${esc(vendorName(d.vendorId) || '未指定廠商')}</small>
                ${d.desc ? `<em>${esc(d.desc)}</em>` : ''}
              </span>
              ${tag}
            </button>`;
          }).join('') || `<div class="empty-state">${XY.icon('flag')}<p>目前沒有缺失</p><small>自主檢查表判定「缺失」的項目會自動出現在這裡，也可以手動新增。</small></div>`}
        </div>
      </div>`;

    app.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { fStatus = b.dataset.s; listPage(app); }));
    app.querySelector('#fv').onchange = (e) => { fVendor = e.target.value; listPage(app); };
    app.querySelector('#vendors').onclick = () => vendorDialog().then(() => listPage(app));
    app.querySelector('#add').onclick = () => editDefect(null).then(() => listPage(app));
    app.querySelector('#print').onclick = () => printList(shown);
    app.querySelectorAll('.defect').forEach((b) => (b.onclick = () => editDefect(XY.state.defects.find((d) => d.id === b.dataset.id)).then(() => listPage(app))));
  }

  async function editDefect(d) {
    const isNew = !d;
    if (isNew) {
      const due = new Date(); due.setDate(due.getDate() + 7);
      d = { id: XY.uid(), siteId: XY.state.currentSiteId, source: '手動', title: '', location: '', desc: '', foundDate: XY.today(),
        vendorId: '', due: due.toISOString().slice(0, 10), status: 'open', photos: [], fixPhotos: [], fixDate: '', fixNote: '' };
    }
    const photos = d.photos.slice();
    const fixPhotos = d.fixPhotos.slice();
    const res = await XY.modal({
      title: isNew ? '新增缺失' : '缺失內容',
      wide: true,
      body: `
        ${d.recordId ? `<p class="hint">${XY.icon('info')}來自自主檢查表，<a href="#/self-check/rec/${d.recordId}" data-close>開啟原紀錄</a></p>` : ''}
        <label class="field"><span>缺失項目</span><input id="d-title" value="${esc(d.title)}" placeholder="例如：2F 樓梯口護欄未設置"></label>
        <div class="grid2">
          <label class="field"><span>位置</span><input id="d-loc" value="${esc(d.location)}"></label>
          <label class="field"><span>負責廠商</span><select id="d-vendor"><option value="">未指定</option>
            ${vendors().map((v) => `<option value="${v.id}" ${v.id === d.vendorId ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>
          <label class="field"><span>發現日期</span><input type="date" id="d-found" value="${d.foundDate}"></label>
          <label class="field"><span>改善期限</span><input type="date" id="d-due" value="${d.due}"></label>
        </div>
        <label class="field"><span>缺失說明</span><textarea id="d-desc" rows="2">${esc(d.desc)}</textarea></label>
        <div class="field"><span>缺失照片</span><div class="photos" id="d-ph"></div></div>
        <div class="fix-box">
          <label class="switch"><input type="checkbox" id="d-done" ${d.status === 'done' ? 'checked' : ''}><i></i><b>已改善完成</b></label>
          <div class="grid2">
            <label class="field"><span>改善日期</span><input type="date" id="d-fixdate" value="${d.fixDate || XY.today()}"></label>
            <label class="field"><span>改善說明</span><input id="d-fixnote" value="${esc(d.fixNote)}"></label>
          </div>
          <div class="field"><span>改善後照片</span><div class="photos" id="d-fph"></div></div>
        </div>`,
      actions: [
        ...(isNew ? [] : [{ label: '刪除', cls: 'danger-ghost', value: 'del' }]),
        { label: '取消', value: null },
        { label: '儲存', onClick: (w) => {
          const v = (s) => w.querySelector(s).value.trim();
          if (!v('#d-title')) { XY.toast('請填缺失項目', 'warn'); return false; }
          const done = w.querySelector('#d-done').checked;
          return { title: v('#d-title'), location: v('#d-loc'), vendorId: v('#d-vendor'), foundDate: v('#d-found'), due: v('#d-due'),
            desc: v('#d-desc'), status: done ? 'done' : 'open', fixDate: done ? v('#d-fixdate') : '', fixNote: v('#d-fixnote') };
        } },
      ],
      onMount: (w) => {
        XY.photoStrip(w.querySelector('#d-ph'), photos);
        XY.photoStrip(w.querySelector('#d-fph'), fixPhotos);
      },
    });
    if (res === 'del') {
      if (await XY.confirm('確定刪除這筆缺失？', '刪除', true)) {
        XY.state.defects = XY.state.defects.filter((x) => x !== d);
        XY.store.save();
      }
      return;
    }
    if (!res) return;
    Object.assign(d, res, { photos, fixPhotos });
    if (isNew) XY.state.defects.push(d);
    XY.store.save();
    XY.toast('已儲存', 'ok');
  }

  async function vendorDialog() {
    const draw = (w) => {
      w.querySelector('#v-list').innerHTML = vendors().map((v) => `
        <div class="v-row"><span><b>${esc(v.name)}</b><small>${esc(v.trade || '')} ${esc(v.phone || '')}</small></span>
        <button class="icon-btn" data-del="${v.id}" aria-label="刪除">${XY.icon('trash')}</button></div>`).join('') || '<p class="muted">尚無廠商</p>';
    };
    await XY.modal({
      title: '廠商名單',
      body: `<div id="v-list" class="v-list"></div>
        <div class="grid3">
          <input id="v-name" placeholder="廠商名稱"><input id="v-trade" placeholder="工種（如：模板）"><input id="v-phone" placeholder="電話">
        </div>
        <button class="btn ghost sm" id="v-add" style="margin-top:8px">${XY.icon('plus')}加入廠商</button>`,
      actions: [{ label: '完成', value: true }],
      onMount: (w) => {
        draw(w);
        w.querySelector('#v-add').onclick = () => {
          const name = w.querySelector('#v-name').value.trim();
          if (!name) return XY.toast('請輸入廠商名稱', 'warn');
          XY.state.vendors.push({ id: XY.uid(), siteId: XY.state.currentSiteId, name, trade: w.querySelector('#v-trade').value.trim(), phone: w.querySelector('#v-phone').value.trim() });
          ['#v-name', '#v-trade', '#v-phone'].forEach((s) => (w.querySelector(s).value = ''));
          XY.store.save();
          draw(w);
        };
        w.querySelector('#v-list').addEventListener('click', (e) => {
          const b = e.target.closest('[data-del]');
          if (!b) return;
          XY.state.vendors = XY.state.vendors.filter((v) => v.id !== b.dataset.del);
          XY.store.save();
          draw(w);
        });
      },
    });
  }

  function printList(list) {
    const site = XY.store.site();
    const label = { open: '未改善', overdue: '逾期', done: '已改善' };
    XY.printHTML(`
      <div class="pr-sheet">
        <div class="pr-company">${esc(site.company || '')}</div>
        <h1 class="pr-title">缺失改善追蹤一覽表</h1>
        <div class="pr-sub">工程名稱：${esc(site.name)}　　列印日期：${XY.rocDate(XY.today())}　　共 ${list.length} 項</div>
        <table class="pr-table">
          <thead><tr><th style="width:5%">項次</th><th>缺失項目</th><th style="width:14%">位置</th><th style="width:14%">負責廠商</th>
          <th style="width:11%">發現日期</th><th style="width:11%">改善期限</th><th style="width:8%">狀態</th><th style="width:11%">改善日期</th></tr></thead>
          <tbody>${list.map((d, i) => `<tr><td class="c">${i + 1}</td><td>${esc(d.title)}${d.desc ? `<br><small>${esc(d.desc)}</small>` : ''}</td>
            <td>${esc(d.location)}</td><td>${esc(vendorName(d.vendorId))}</td><td class="c">${esc(d.foundDate)}</td><td class="c">${esc(d.due)}</td>
            <td class="c ${stateOf(d) === 'overdue' ? 'ng' : ''}">${label[stateOf(d)]}</td><td class="c">${esc(d.fixDate)}</td></tr>`).join('')}</tbody>
        </table>
      </div>`, `缺失改善一覽表_${XY.today()}`, true);
  }

  XY.route('defects', (app) => listPage(app));
})();
