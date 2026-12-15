/* 自主檢查表：清單表格、多語系、檢驗停留點、逐項照片、修改標準、預覽與多語列印 */
(function () {
  'use strict';
  const XY = window.XY;
  const esc = XY.esc;
  const CK = XY.ck;
  let filterCat = '全部';
  let keyword = '';
  let tab = 'forms';
  const LANG_KEY = 'xunyi-check-lang';
  let lang = localStorage.getItem(LANG_KEY) || 'zh';
  const T = (k) => CK.t(k, lang);

  const RESULT = { ok: '○', ng: '×', na: '／' };
  const TIMINGS = [['施工前', 'before'], ['施工中', 'during'], ['施工完成', 'after']];

  function templates() {
    const custom = XY.store.bySite('customForms').map((f) => ({ id: 'c:' + f.id, cat: '自訂', color: '#64748B', name: f.name, points: f.points, custom: f }));
    return XY.checklists.all.concat(custom);
  }
  const findTpl = (id) => templates().find((t) => t.id === id);

  /* 舊紀錄補欄位：檢查時機改為多選、檢查點加停留點與照片 */
  function fixRec(r) {
    if (!Array.isArray(r.timing)) r.timing = r.timing ? [r.timing] : [];
    r.points.forEach((p) => { p.photos = p.photos || []; p.hold = !!p.hold; });
    r.photos = r.photos || [];
    r.signs = r.signs || {};
    return r;
  }
  const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8)}`;

  /* ---------- 清單頁 ---------- */
  async function listPage(app) {
    if (!(await XY.requireSite())) return;
    const recs = XY.store.bySite('records').map(fixRec);
    const tpls = templates();
    const cats = ['全部', ...new Set(tpls.map((t) => t.cat))];
    const countOf = (c) => (c === '全部' ? tpls.length : tpls.filter((t) => t.cat === c).length);
    const shown = tpls.filter((t) => (filterCat === '全部' || t.cat === filterCat) &&
      (!keyword || (t.name + t.cat + CK.name(t.name, lang) + CK.cat(t.cat, lang)).toLowerCase().includes(keyword.toLowerCase())));
    const latest = (t) => recs.filter((r) => r.templateId === t.id).sort((a, b) => (a.date + a.updatedAt < b.date + b.updatedAt ? 1 : -1))[0];
    const statusOf = (t) => {
      const r = latest(t);
      if (!r) return `<span class="st-none">${T('notFilled')}</span>`;
      const ng = r.points.some((p) => p.result === 'ng');
      return `<a class="st-done ${ng ? 'ng' : ''}" href="#/self-check/rec/${r.id}">${ng ? T('hasNg') : T('done')}<small>${md(r.date)}</small></a>`;
    };

    app.innerHTML = `
      ${XY.pageHeader(T('title'))}
      <div class="page">
        <div class="lang-tabs" role="tablist">${CK.LANGS.map(([k, n]) => `<button class="${lang === k ? 'on' : ''}" data-lang="${k}">${n}</button>`).join('')}</div>
        <div class="seg">
          <button class="${tab === 'forms' ? 'on' : ''}" data-tab="forms">${T('tplTab')} <i>${tpls.length}</i></button>
          <button class="${tab === 'recs' ? 'on' : ''}" data-tab="recs">${T('recTab')} <i>${recs.length}</i></button>
        </div>
        ${tab === 'forms' ? `
        <div class="toolbar sc-tools">
          <label class="search">${XY.icon('search')}<input id="kw" placeholder="${T('search')}" value="${esc(keyword)}"></label>
          <button class="btn ghost sm" id="add-exist">${XY.icon('copy')}${T('addExist')}</button>
          <button class="btn primary sm" id="add-custom">${XY.icon('plus')}${T('addBlank')}</button>
        </div>
        <div class="chips">${cats.map((c) => `<button class="chip ${c === filterCat ? 'on' : ''}" data-cat="${esc(c)}">${esc(c === '全部' ? T('all') : CK.cat(c, lang))}<i>${countOf(c)}</i></button>`).join('')}</div>
        <div class="sc-table">
          <div class="sc-tr sc-th"><span>${T('cat')}</span><span>${T('item')}</span><span>${T('status')}</span><span></span></div>
          ${shown.map((t) => `
            <div class="sc-tr">
              <span class="sc-cat" style="--c:${t.color}">${esc(CK.cat(t.cat, lang))}</span>
              <span class="sc-name"><b>${esc(CK.name(t.name, lang))}</b>${lang !== 'zh' && CK.name(t.name, lang) !== t.name ? `<small>${esc(t.name)}</small>` : ''}<small>${t.points.length} ${T('points')}</small></span>
              <span class="sc-st">${statusOf(t)}</span>
              <a class="btn primary sm sc-fill" href="#/self-check/new/${encodeURIComponent(t.id)}">${T('fill')}</a>
            </div>`).join('') || `<p class="empty">${T('noMatch')}</p>`}
        </div>` : `
        <div class="list">
          ${recs.slice().sort((a, b) => (b.date + b.updatedAt > a.date + a.updatedAt ? 1 : -1)).map((r) => {
            const ng = r.points.filter((p) => p.result === 'ng').length;
            const done = r.points.filter((p) => p.result).length;
            return `<a class="row" href="#/self-check/rec/${r.id}">
              <span class="date-tile"><b>${+r.date.slice(8)}</b><small>${+r.date.slice(5, 7)}月</small></span>
              <span class="row-main"><b>${esc(CK.name(r.name, lang))}</b><small>${esc(r.location || '未填位置')}・${T('marked')} ${done}/${r.points.length} ${T('items')}</small></span>
              <span class="badge ${ng ? 'bad' : 'ok'}">${ng ? ng + ' 項不合格' : '全部合格'}</span>
              <span class="row-go">${XY.icon('chevron')}</span></a>`;
          }).join('') || `<div class="empty-state">${XY.icon('check')}<p>還沒有檢查紀錄</p><small>到「檢查表」選一張按「填表」開始</small></div>`}
        </div>`}
      </div>`;

    app.querySelectorAll('[data-lang]').forEach((b) => (b.onclick = () => { lang = b.dataset.lang; localStorage.setItem(LANG_KEY, lang); listPage(app); }));
    app.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; listPage(app); }));
    app.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { filterCat = b.dataset.cat; listPage(app); }));
    const kw = app.querySelector('#kw');
    if (kw) kw.oninput = () => {
      keyword = kw.value.trim();
      const pos = kw.selectionStart;
      listPage(app).then(() => { const k = app.querySelector('#kw'); k.focus(); k.setSelectionRange(pos, pos); });
    };
    const add = app.querySelector('#add-custom');
    if (add) add.onclick = () => customFormDialog();
    const ex = app.querySelector('#add-exist');
    if (ex) ex.onclick = () => copyTemplateDialog();
  }

  /* 增加既有檢查表：複製一張範本成自訂表，再自行增刪檢查點 */
  async function copyTemplateDialog() {
    const tpls = templates();
    const groups = [...new Set(tpls.map((t) => t.cat))];
    const id = await XY.modal({
      title: '增加既有檢查表',
      body: `<p class="muted" style="margin:0 0 8px;font-size:.84rem">選一張現有檢查表複製成「自訂」表，可改名、增刪檢查點與標準，原範本不受影響。</p>
        <label class="field"><span>來源檢查表</span><select id="cp-src">${groups.map((g) => `<optgroup label="${esc(g)}">${tpls.filter((t) => t.cat === g).map((t) => `<option value="${esc(t.id)}">${esc(t.name)}（${t.points.length} 項）</option>`).join('')}</optgroup>`).join('')}</select></label>`,
      actions: [{ label: '取消', value: null }, { label: '複製', onClick: (w) => w.querySelector('#cp-src').value }],
    });
    if (!id) return;
    const src = findTpl(id);
    const f = { id: XY.uid(), siteId: XY.state.currentSiteId, name: `${src.name}（自訂）`, points: src.points.map((p) => p.slice()) };
    XY.state.customForms.push(f);
    XY.store.save();
    filterCat = '自訂';
    await customFormDialog(f);
  }

  async function customFormDialog(existing) {
    const pts = existing ? existing.points.map((p) => (p[1] ? `${p[0]}｜${p[1]}` : p[0])).join('\n') : '';
    const res = await XY.modal({
      title: existing ? '編輯自訂檢查表' : '自訂空白檢查表',
      body: `
        <label class="field"><span>檢查表名稱</span><input id="cf-name" value="${esc(existing ? existing.name : '')}" placeholder="例如：地下室外牆止水帶"></label>
        <label class="field"><span>檢查點（每行一項，可用「｜」分隔檢查標準）</span>
        <textarea id="cf-pts" rows="8" placeholder="止水帶位置｜置中於施工縫\n搭接長度｜≥ 15 cm">${esc(pts)}</textarea></label>`,
      actions: [
        ...(existing ? [{ label: '刪除', cls: 'danger-ghost', value: 'del' }] : []),
        { label: '取消', value: null },
        {
          label: '儲存',
          onClick: (w) => {
            const name = w.querySelector('#cf-name').value.trim();
            const points = w.querySelector('#cf-pts').value.split('\n').map((l) => l.trim()).filter(Boolean)
              .map((l) => { const [a, b = ''] = l.split(/[｜|]/); return [a.trim(), b.trim(), '中']; });
            if (!name || !points.length) { XY.toast('請填名稱與至少一個檢查點', 'warn'); return false; }
            return { name, points };
          },
        },
      ],
    });
    if (res === 'del') {
      if (!(await XY.confirm(`刪除自訂檢查表「${existing.name}」？已填的紀錄會保留。`, '刪除', true))) return XY.render();
      XY.state.customForms = XY.state.customForms.filter((f) => f !== existing);
    } else if (res && existing) {
      Object.assign(existing, res);
    } else if (res) {
      XY.state.customForms.push({ id: XY.uid(), siteId: XY.state.currentSiteId, ...res });
      filterCat = '自訂';
    }
    XY.store.save();
    XY.render();
  }

  /* ---------- 填表頁 ---------- */
  async function formPage(app, rec, isNew) {
    fixRec(rec);
    const tpl = findTpl(rec.templateId);
    const sigUrls = {
      worker: rec.signs.worker ? await XY.store.getBlob(rec.signs.worker) : '',
      chief: rec.signs.chief ? await XY.store.getBlob(rec.signs.chief) : '',
    };
    const markedTxt = () => `${T('marked')} ${rec.points.filter((p) => p.result).length}/${rec.points.length} ${T('items')}`;

    app.innerHTML = `
      ${XY.pageHeader(T('title'), { back: '#/self-check' })}
      <div class="page form-page sc-form">
        <div class="form-title">
          <span class="dot lg" style="--c:${tpl ? tpl.color : '#64748B'}"></span>
          <div><small>${esc(CK.cat(rec.cat, lang))}</small><h2>${esc(CK.name(rec.name, lang))}</h2>${lang !== 'zh' ? `<small>${esc(rec.name)}</small>` : ''}</div>
          ${tpl && tpl.custom ? `<button class="icon-btn" id="edit-tpl" aria-label="編輯自訂表">${XY.icon('edit')}</button>` : ''}
        </div>
        <div class="sc-head">
          <span class="pill" id="marked">${markedTxt()}</span>
          <button class="btn ghost sm" data-preview>${XY.icon('print')}${T('preview')}</button>
          <button class="btn primary sm" data-save>${XY.icon('save')}${T('save')}</button>
        </div>

        <div class="card grid2">
          <label class="field"><span>${T('date')}</span><input type="date" id="f-date" value="${esc(rec.date)}"></label>
          <label class="field"><span>${T('location')}</span><input id="f-loc" value="${esc(rec.location)}" placeholder="${T('locPh')}"></label>
          <div class="field"><span>${T('timing')}</span>
            <div class="timing">${TIMINGS.map(([zh, k]) => `<label class="check-pill sm ${rec.timing.includes(zh) ? 'on' : ''}"><input type="checkbox" value="${zh}" ${rec.timing.includes(zh) ? 'checked' : ''}>${XY.icon('check')}<span>${T(k)}</span></label>`).join('')}</div></div>
          <label class="field"><span>${T('inspector')}</span><input id="f-insp" value="${esc(rec.inspector)}" placeholder="${T('namePh')}"></label>
        </div>

        <div class="sc-legend">
          <span><b class="j-ok">○</b>${T('ok')}</span><span><b class="j-ng">×</b>${T('ng')}</span><span><b class="j-na">／</b>${T('na')}</span><span><b class="star">★</b>${T('hold')}</span>
        </div>
        <div class="quick">
          <span>${T('quick')}</span>
          <button class="btn ghost sm" data-all="ok">${T('allOk')}</button>
          <button class="btn ghost sm" data-all="">${T('clear')}</button>
        </div>

        <ol class="points">
          ${rec.points.map((p, i) => `
            <li class="point r-${p.result || 'none'} ${p.hold ? 'is-hold' : ''}" data-i="${i}">
              <div class="pt-head">
                <span class="pt-no">${i + 1}</span>
                <div class="pt-text"><b>${esc(p.item)}</b>
                  <small class="pt-std"><em>${T('std')}${p.stdEdited ? `（${T('stdEdited')}）` : ''}：</em>${esc(p.std || '—')}</small></div>
                <button class="hold-btn ${p.hold ? 'on' : ''}" data-hold aria-pressed="${p.hold}" title="${T('hold')}" aria-label="${T('hold')}">★</button>
              </div>
              <div class="pt-act">
                <div class="judge">
                  ${Object.entries(RESULT).map(([k, sym]) => `<button class="j-${k} ${p.result === k ? 'on' : ''}" data-r="${k}" aria-label="${T(k)}"><i>${sym}</i>${T(k)}</button>`).join('')}
                </div>
                <input class="pt-measure" placeholder="${T('actual')}（${T('optional')}）" value="${esc(p.measure)}">
                <div class="pt-tools">
                  <button class="btn ghost sm" data-std>${XY.icon('edit')}${T('editStd')}</button>
                  <button class="btn ghost sm ${p.photos.length ? 'has' : ''}" data-ph>${XY.icon('camera')}${T('photos')}<i class="ph-n">${p.photos.length || ''}</i></button>
                </div>
                <div class="photos pt-photos" hidden></div>
              </div>
            </li>`).join('')}
        </ol>
        <button class="btn ghost sm add-pt" id="add-pt">${XY.icon('plus')}${T('addPt')}</button>

        <div class="card">
          <h3 class="card-h">${XY.icon('camera')}${T('otherPhotos')}</h3>
          <div class="photos" id="photos"></div>
        </div>
        <div class="card">
          <label class="field"><span>${T('remark')}</span><textarea id="f-remark" rows="3">${esc(rec.remark)}</textarea></label>
        </div>
        <div class="card">
          <h3 class="card-h">${XY.icon('pen')}${T('sign')}</h3>
          <div class="signs">
            ${[['worker', T('worker')], ['chief', T('chief')]].map(([k, label]) => `
              <button class="sign-box" data-sign="${k}">
                ${sigUrls[k] ? `<img src="${sigUrls[k]}" alt="${label}">` : `<span class="sign-empty">${XY.icon('pen')}${T('tapSign')}</span>`}
                <small>${label}</small>
              </button>`).join('')}
          </div>
        </div>

        <div class="sticky-actions">
          ${isNew ? '' : `<button class="btn danger-ghost" id="del" aria-label="刪除">${XY.icon('trash')}</button>`}
          <button class="btn ghost" data-preview>${XY.icon('print')}${T('preview')}</button>
          <button class="btn primary grow" data-save>${XY.icon('save')}${T('save')}</button>
        </div>
      </div>`;

    const $ = (s) => app.querySelector(s);
    const readHeader = () => {
      rec.date = $('#f-date').value || XY.today();
      rec.location = $('#f-loc').value.trim();
      rec.timing = [...app.querySelectorAll('.timing input:checked')].map((i) => i.value);
      rec.inspector = $('#f-insp').value.trim();
      rec.remark = $('#f-remark').value.trim();
      app.querySelectorAll('.point').forEach((li) => (rec.points[+li.dataset.i].measure = li.querySelector('.pt-measure').value.trim()));
    };
    const redraw = () => { readHeader(); formPage(app, rec, isNew); };

    app.querySelectorAll('.timing input').forEach((i) => (i.onchange = () => i.parentElement.classList.toggle('on', i.checked)));
    app.querySelector('.points').addEventListener('click', async (e) => {
      const li = e.target.closest('.point');
      if (!li) return;
      const p = rec.points[+li.dataset.i];
      const r = e.target.closest('[data-r]');
      if (r) {
        p.result = p.result === r.dataset.r ? '' : r.dataset.r;
        li.classList.remove('r-ok', 'r-ng', 'r-na', 'r-none');
        li.classList.add(`r-${p.result || 'none'}`);
        li.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x.dataset.r === p.result));
        $('#marked').textContent = markedTxt();
        return;
      }
      if (e.target.closest('[data-hold]')) {
        p.hold = !p.hold;
        li.classList.toggle('is-hold', p.hold);
        const b = li.querySelector('[data-hold]');
        b.classList.toggle('on', p.hold);
        b.setAttribute('aria-pressed', p.hold);
        return;
      }
      if (e.target.closest('[data-std]')) {
        const v = await XY.modal({
          title: T('editStd'),
          body: `<p class="muted" style="margin:0 0 8px"><b>${esc(p.item)}</b></p>
            <label class="field"><span>${T('std')}（只改這份紀錄）</span><textarea id="std-v" rows="3">${esc(p.std)}</textarea></label>`,
          actions: [{ label: '取消', value: null }, { label: '確定', onClick: (w) => w.querySelector('#std-v').value.trim() }],
        });
        if (v === null || v === undefined || v === p.std) return;
        p.std = v;
        p.stdEdited = true;
        return redraw();
      }
      const phBtn = e.target.closest('[data-ph]');
      if (phBtn) {
        const box = li.querySelector('.pt-photos');
        box.hidden = !box.hidden;
        if (!box.hidden && !box.dataset.ready) {
          box.dataset.ready = 1;
          XY.photoStrip(box, p.photos, () => { phBtn.querySelector('.ph-n').textContent = p.photos.length || ''; phBtn.classList.toggle('has', !!p.photos.length); XY.store.save(); });
        }
      }
    });
    app.querySelectorAll('[data-all]').forEach((b) => (b.onclick = () => { rec.points.forEach((p) => (p.result = b.dataset.all)); redraw(); }));
    $('#add-pt').onclick = async () => {
      const r = await XY.modal({
        title: T('addPt'),
        body: `<label class="field"><span>${T('item')}</span><input id="np-a"></label><label class="field"><span>${T('std')}</span><input id="np-b"></label>`,
        actions: [{ label: '取消', value: null }, { label: '加入', onClick: (w) => ({ a: w.querySelector('#np-a').value.trim(), b: w.querySelector('#np-b').value.trim() }) }],
      });
      if (!r || !r.a) return;
      rec.points.push({ item: r.a, std: r.b, result: '', measure: '', hold: false, photos: [] });
      redraw();
    };
    const et = $('#edit-tpl');
    if (et) et.onclick = () => customFormDialog(tpl.custom);

    XY.photoStrip($('#photos'), rec.photos, () => XY.store.save());

    app.querySelectorAll('[data-sign]').forEach((b) => (b.onclick = async () => {
      const url = await XY.signaturePad(b.dataset.sign === 'worker' ? '施工人員簽名' : '工地主任簽名');
      if (!url) return;
      readHeader();
      const id = rec.signs[b.dataset.sign] || XY.uid();
      await XY.store.putBlob(id, url);
      rec.signs[b.dataset.sign] = id;
      formPage(app, rec, isNew);
    }));

    const save = async (silent) => {
      readHeader();
      rec.updatedAt = Date.now();
      if (!XY.state.records.includes(rec)) XY.state.records.push(rec);
      syncDefects(rec);
      await XY.store.flush();
      if (!silent) {
        const ng = rec.points.filter((p) => p.result === 'ng').length;
        XY.toast(ng ? `已儲存，${ng} 項不合格已加入缺失改善追蹤` : '已儲存', 'ok');
      }
    };
    app.querySelectorAll('[data-save]').forEach((b) => (b.onclick = async () => { await save(); if (isNew) XY.go('#/self-check/rec/' + rec.id); }));
    app.querySelectorAll('[data-preview]').forEach((b) => (b.onclick = async () => { await save(true); XY.go('#/self-check/preview/' + rec.id); }));
    const del = $('#del');
    if (del) del.onclick = async () => {
      if (!(await XY.confirm('刪除這份檢查紀錄？相關的未改善缺失也會一併移除。', '刪除', true))) return;
      XY.state.records = XY.state.records.filter((r) => r !== rec);
      XY.state.defects = XY.state.defects.filter((d) => !(d.recordId === rec.id && d.status !== 'done'));
      XY.store.save();
      XY.go('#/self-check');
    };
  }

  /* 檢查表 × 項目 → 缺失追蹤 */
  function syncDefects(rec) {
    rec.points.forEach((p, i) => {
      const ex = XY.state.defects.find((d) => d.recordId === rec.id && d.pointIdx === i);
      if (p.result === 'ng') {
        const base = { title: `${rec.name}－${p.item}`, location: rec.location, desc: p.measure || p.std, foundDate: rec.date };
        if (ex) Object.assign(ex, base);
        else {
          const due = new Date(rec.date);
          due.setDate(due.getDate() + 7);
          XY.state.defects.push({
            id: XY.uid(), siteId: rec.siteId, recordId: rec.id, pointIdx: i, source: '自主檢查',
            ...base, vendorId: '', due: due.toISOString().slice(0, 10), status: 'open', photos: p.photos.slice(), fixPhotos: [], fixDate: '', fixNote: '',
          });
        }
      } else if (ex && ex.status !== 'done') {
        XY.state.defects = XY.state.defects.filter((d) => d !== ex);
      }
    });
  }

  /* ---------- 列印內容（依語言） ---------- */
  const PHOTOS_PER_PAGE = 3;
  async function recordHTML(rec, mode) {
    fixRec(rec);
    const site = XY.store.site();
    const P = (k, inline) => CK.p(k, mode, inline);
    const sw = rec.signs.worker ? await XY.store.getBlob(rec.signs.worker) : '';
    const sc = rec.signs.chief ? await XY.store.getBlob(rec.signs.chief) : '';
    // 照片：先逐項照片，再其他照片
    const shots = [];
    rec.points.forEach((p, i) => p.photos.forEach((id) => shots.push({ id, i, p })));
    rec.photos.forEach((id) => shots.push({ id, i: -1 }));
    const urls = await Promise.all(shots.map((s) => XY.store.getBlob(s.id)));
    const pages = Math.ceil(shots.length / PHOTOS_PER_PAGE);
    const [m1, m2] = mode.split('-');
    const pageNo = (n, N) => {
      const fx = (lg) => (lg === 'zh' ? `第 ${n} / ${N} 頁` : `${CK.t('page', lg)} ${n} / ${N}`);
      return m2 ? `${fx(m1)}　${fx(m2)}` : fx(m1);
    };
    const tline = (lg) => (lg === 'zh' ? `${esc(rec.name)}${CK.t('title', 'zh')}` : `${esc(CK.name(rec.name, lg))} – ${CK.t('title', lg)}`);
    const title = m2 ? `${tline(m1)}<br><span class="pr-tr">${tline(m2)}</span>` : tline(m1);
    const head = (sub) => `
      <div class="pr-company">${esc(site.company || '')}</div>
      <h1 class="pr-title sc-title">${title}${sub ? `<small>${sub}</small>` : ''}</h1>
      <table class="pr-meta"><tr>
        <th>${P('project')}</th><td colspan="3">${esc(site.name)}</td></tr><tr>
        <th>${P('checklist')}</th><td>${CK.pCat(rec.cat, mode)}／${CK.pName(rec.name, mode)}</td><th>${P('location')}</th><td>${esc(rec.location)}</td></tr><tr>
        <th>${P('date')}</th><td>${XY.rocDate(rec.date)}（${rec.date}）</td><th>${P('inspector')}</th><td>${esc(rec.inspector)}</td></tr>
      </table>`;
    const timing = TIMINGS.map(([zh, k]) => `${rec.timing.includes(zh) ? '■' : '□'} ${P(k, true)}`).join('　');
    const legend = `○ ${P('ok', true)}　× ${P('ng', true)}　／ ${P('na', true)}　★ ${P('hold', true)}`;
    const main = `
      <div class="pr-sheet pr-page pr-sc">
        ${head('')}
        <div class="pr-sc-bar"><span><b>${P('timing', true)}：</b>${timing}</span><span class="pr-leg2">${legend}</span></div>
        <table class="pr-table">
          <thead><tr><th style="width:6%">${P('no')}</th><th style="width:27%">${P('item')}</th><th>${P('mgmtStd')}</th><th style="width:22%">${P('actual')}</th><th style="width:9%">${P('result')}</th></tr></thead>
          <tbody>${rec.points.map((p, i) => `<tr><td class="c">${i + 1}</td><td>${p.hold ? '<b class="pr-star">★</b> ' : ''}${esc(p.item)}${p.photos.length ? ` <small>（${p.photos.length} 張照片）</small>` : ''}</td>
            <td>${esc(p.std)}</td><td>${esc(p.measure)}</td><td class="c pr-res ${p.result === 'ng' ? 'ng' : ''}">${RESULT[p.result] || ''}</td></tr>`).join('')}</tbody>
        </table>
        <div class="pr-remark"><b>${P('remarkShort', true)}：</b>${esc(rec.remark) || '　'}</div>
        <table class="pr-sign"><tr><th>${P('worker')}</th><td>${sw ? `<img src="${sw}">` : ''}</td><th>${P('chief')}</th><td>${sc ? `<img src="${sc}">` : ''}</td></tr></table>
        <div class="pr-note">${pages ? `${P('photoRecord', true)}：${shots.length} 張，附後 ${pages} 頁。` : ''}</div>
      </div>`;
    const photoPages = [];
    for (let pg = 0; pg < pages; pg++) {
      const part = shots.slice(pg * PHOTOS_PER_PAGE, (pg + 1) * PHOTOS_PER_PAGE);
      photoPages.push(`
        <div class="pr-sheet pr-page pr-sc">
          ${head(`${P('photoRecord', true)}　${pg + 1} / ${pages}`)}
          <table class="pr-phtable">${part.map((s, j) => {
            const n = pg * PHOTOS_PER_PAGE + j + 1;
            return `<tr><td class="pr-ph-img">${urls[n - 1] ? `<img src="${urls[n - 1]}">` : '（照片不在這台裝置）'}</td>
              <td class="pr-ph-info"><table>
                <tr><th>${P('photoNo')}</th><td>${n}</td></tr>
                <tr><th>${P('item')}</th><td>${s.i >= 0 ? `${s.i + 1}. ${s.p.hold ? '★ ' : ''}${esc(s.p.item)}` : P('otherPhotos', true)}</td></tr>
                <tr><th>${P('mgmtStd')}</th><td>${s.i >= 0 ? esc(s.p.std) : ''}</td></tr>
                <tr><th>${P('result')}</th><td>${s.i >= 0 && s.p.result ? `${RESULT[s.p.result]} ${P(s.p.result, true)}${s.p.measure ? `<br><small>${esc(s.p.measure)}</small>` : ''}` : ''}</td></tr>
                <tr><th>${P('photoDate')}</th><td>${XY.rocDate(rec.date)}</td></tr>
              </table></td></tr>`;
          }).join('')}</table>
          <div class="pr-pageno">${pageNo(pg + 2, pages + 1)}</div>
        </div>`);
    }
    const total = pages + 1;
    return main.replace('<div class="pr-note">', `<div class="pr-pageno">${pageNo(1, total)}</div><div class="pr-note">`) + photoPages.join('');
  }

  /* ---------- 預覽頁 ---------- */
  async function previewPage(app, rec) {
    const key = 'xunyi-print-lang';
    let mode = localStorage.getItem(key) || (lang === 'vi' ? 'zh-vi' : lang === 'en' ? 'zh-en' : 'zh');
    app.innerHTML = `
      ${XY.pageHeader('預覽／列印', { back: '#/self-check/rec/' + rec.id })}
      <div class="page">
        <div class="card pv-bar">
          <label class="field"><span>${CK.t('printLang', 'zh')} / ${CK.t('printLang', 'vi')}</span>
            <select id="pv-lang">${CK.PRINT_LANGS.map(([k, n]) => `<option value="${k}" ${k === mode ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <button class="btn primary" id="pv-print">${XY.icon('print')}列印／存 PDF</button>
        </div>
        <p class="muted pv-tip">檢查點內容（項目、標準、實測說明）維持原文；表頭、欄位、類別與檢查表名稱依所選語言列印。</p>
        <div class="pv-paper"><div class="pv-a4" id="pv"></div></div>
      </div>`;
    // 以 A4 寬度排版後等比縮小，手機上看到的就是實際列印的樣子
    const fit = () => {
      const a4 = app.querySelector('#pv');
      if (!a4) return window.removeEventListener('resize', fit);
      const host = a4.parentElement, cs = getComputedStyle(host);
      a4.style.zoom = Math.min(1, (host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / 720);
    };
    window.addEventListener('resize', fit);
    const draw = async () => { app.querySelector('#pv').innerHTML = await recordHTML(rec, mode); fit(); };
    await draw();
    app.querySelector('#pv-lang').onchange = (e) => { mode = e.target.value; localStorage.setItem(key, mode); draw(); };
    app.querySelector('#pv-print').onclick = async () => XY.printHTML(await recordHTML(rec, mode), `${rec.name}自主檢查表_${rec.date}`);
  }

  /* ---------- 路由 ---------- */
  XY.route('self-check', async (app, [mode, id]) => {
    if (!mode) return listPage(app);
    if (!(await XY.requireSite())) return;
    if (mode === 'new') {
      const t = findTpl(id);
      if (!t) return XY.go('#/self-check');
      const rec = {
        id: XY.uid(), siteId: XY.state.currentSiteId, templateId: t.id, name: t.name, cat: t.cat,
        date: XY.today(), location: '', timing: ['施工中'], inspector: '', remark: '',
        points: t.points.map(([item, std]) => ({ item, std, result: '', measure: '', hold: false, photos: [] })),
        photos: [], signs: {}, createdAt: Date.now(), updatedAt: Date.now(),
      };
      // 沿用上一份紀錄的檢查人員
      const last = XY.store.bySite('records').sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (last) rec.inspector = last.inspector || '';
      return formPage(app, rec, true);
    }
    const rec = XY.state.records.find((r) => r.id === id);
    if (!rec) return XY.go('#/self-check');
    if (mode === 'preview') return previewPage(app, rec);
    formPage(app, rec, false);
  });
})();
