/* 施工日誌：清單（任選日期補寫）、區間列印／PDF、匯出 Excel、A4 日誌格式 */
(function () {
  'use strict';
  const XY = window.XY;
  const esc = XY.esc;

  const WEATHER = {
    sun: { label: '晴', svg: '<circle cx="12" cy="12" r="4.5" fill="#FFB547" stroke="none"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" stroke="#FFB547"/>' },
    cloud: { label: '陰', svg: '<path d="M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 18z" fill="#A9B4CC" stroke="none"/>' },
    rain: { label: '雨', svg: '<path d="M7 14h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 14z" fill="#7C8DB5" stroke="none"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" stroke="#3B82F6"/>' },
    storm: { label: '颱風', svg: '<path d="M7 13h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 13z" fill="#5B6785" stroke="none"/><path d="m12 14-2 4h3l-2 4" stroke="#F59E0B"/>' },
  };
  const wIcon = (k) => `<svg class="wx" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round">${(WEATHER[k] || WEATHER.sun).svg}</svg>`;
  const wLabel = (k) => (WEATHER[k] || WEATHER.sun).label;
  const SAFETY = ['勤前教育（含工安宣導）', '新進勞工危害告知', '個人防護具檢查', '開口與墜落防護', '臨時用電漏電斷路器', '施工架與作業平台', '機具吊掛檢點', '環境整潔與揚塵抑制'];
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  const wday = (iso) => WD[new Date(iso + 'T00:00:00Z').getUTCDay()];
  const crewTotal = (l) => l.crew.reduce((a, c) => a + (+c.n || 0), 0);
  // 數量填 0 或空白的項目不列出
  const keep = (c) => c.t && +c.n > 0;
  const crewText = (l) => l.crew.filter(keep).map((c) => `${c.t} ${c.n} 人`).join('、');
  const equipText = (l) => l.equip.filter(keep).map((c) => `${c.t} ${c.n} 台`).join('、');

  // 舊資料補欄位
  const fix = (l) => { l.issues = l.issues || ''; l.tomorrow = l.tomorrow || ''; l.safety = l.safety || []; l.photos = l.photos || []; return l; };

  function newLog(date, logs) {
    const prev = logs.filter((x) => x.date < date).sort((a, b) => (a.date < b.date ? 1 : -1))[0] || logs[0];
    const l = {
      id: XY.uid(), siteId: XY.state.currentSiteId, date, wxAm: 'sun', wxPm: 'sun',
      work: prev && prev.tomorrow ? prev.tomorrow : '', // 前一篇的「明日預定」帶入當今日施作
      crew: prev ? prev.crew.map((c) => ({ t: c.t, n: '' })) : [{ t: '模板工', n: '' }, { t: '鋼筋工', n: '' }, { t: '水電工', n: '' }],
      equip: prev ? prev.equip.map((c) => ({ t: c.t, n: '' })) : [{ t: '挖土機', n: '' }],
      material: '', safety: [], issues: '', tomorrow: '', notes: '', writer: prev ? prev.writer : '', photos: [],
    };
    XY.state.logs.push(l);
    XY.store.save();
    return l;
  }

  /* ---------- 清單 ---------- */
  async function listPage(app) {
    if (!(await XY.requireSite())) return;
    const logs = XY.store.bySite('logs').map(fix).sort((a, b) => (a.date < b.date ? 1 : -1));
    const days = logs.length ? XY.daysBetween(logs[logs.length - 1].date, XY.today()) + 1 : 0;
    const todayDone = logs.some((l) => l.date === XY.today());
    app.innerHTML = `
      ${XY.pageHeader('施工日誌')}
      <div class="page">
        <div class="kpis three">
          <div class="kpi k-all"><b>${logs.length}</b><span>日誌篇數</span></div>
          <div class="kpi k-open"><b>${logs.reduce((s, l) => s + crewTotal(l), 0)}</b><span>累計出工人次</span></div>
          <div class="kpi k-done"><b>${days}</b><span>開工至今天數</span></div>
        </div>
        <div class="card log-new">
          <label class="field"><span>日期</span><input type="date" id="pick" value="${XY.today()}" max="${XY.today()}"></label>
          <button class="btn primary" id="new">${XY.icon('plus')}<span id="new-t">${todayDone ? '開啟這天的紀錄' : '寫這天的紀錄'}</span></button>
        </div>
        <div class="toolbar log-tools">
          <span class="muted">${logs.length ? `最近 ${logs.length} 篇` : ''}</span>
          <button class="btn ghost sm" id="range" ${logs.length ? '' : 'disabled'}>${XY.icon('print')}區間預覽／列印</button>
          <button class="btn ghost sm" id="xlsx" ${logs.length ? '' : 'disabled'}>${XY.icon('download')}匯出 Excel</button>
        </div>
        <div class="list">
          ${logs.map((l) => {
            const n = crewTotal(l);
            const [y, m, d] = l.date.split('-');
            return `<a class="row log-row" href="#/daily-log/${l.id}">
              <span class="log-date"><b>${m}/${d}</b><small>（${wday(l.date)}）${y}</small></span>
              <span class="row-main">
                <b>${esc((l.work || '').split('\n')[0] || '（未填施作項目）')}</b>
                <small>上午${wLabel(l.wxAm)}・下午${wLabel(l.wxPm)}｜出工 ${n} 人・照片 ${l.photos.length} 張</small>
                ${l.issues.trim() ? `<small class="log-issue">⚠ ${esc(l.issues.split('\n')[0])}</small>` : ''}
              </span>
              <span class="wx-pair">${wIcon(l.wxAm)}${wIcon(l.wxPm)}</span>
              <span class="row-go">${XY.icon('chevron')}</span></a>`;
          }).join('') || `<div class="empty-state">${XY.icon('log')}<p>還沒有施工日誌</p><small>每天記下天氣、出工人數、施作項目、異常與明日預定，可整段期間一次列印或匯出 Excel。</small></div>`}
        </div>
      </div>`;
    const $ = (s) => app.querySelector(s);
    const findOn = (d) => logs.find((l) => l.date === d);
    $('#pick').onchange = () => { $('#new-t').textContent = findOn($('#pick').value) ? '開啟這天的紀錄' : '寫這天的紀錄'; };
    $('#new').onclick = () => {
      const d = $('#pick').value || XY.today();
      const l = findOn(d) || newLog(d, logs);
      XY.go('#/daily-log/' + l.id);
    };
    const askRange = (title, okLabel) => XY.modal({
      title,
      body: `<div class="grid2">
          <label class="field"><span>開始日期</span><input type="date" id="r-a" value="${logs[logs.length - 1].date}"></label>
          <label class="field"><span>結束日期</span><input type="date" id="r-b" value="${logs[0].date}"></label></div>
        <div class="chips" id="r-quick"><button class="chip" data-d="7">最近 7 天</button><button class="chip" data-d="30">最近 30 天</button><button class="chip" data-m="1">本月</button><button class="chip" data-all="1">全部</button></div>
        <p class="muted" id="r-n" style="margin:0;font-size:.84rem"></p>`,
      actions: [{ label: '取消', value: null }, { label: okLabel, onClick: (w) => {
        const a = w.querySelector('#r-a').value, b = w.querySelector('#r-b').value;
        const list = logs.filter((l) => l.date >= a && l.date <= b).sort((x, y) => (x.date < y.date ? -1 : 1));
        if (!list.length) { XY.toast('這段期間沒有日誌', 'warn'); return false; }
        return { a, b, list };
      } }],
      onMount: (w) => {
        const A = w.querySelector('#r-a'), B = w.querySelector('#r-b');
        const cnt = () => { w.querySelector('#r-n').textContent = `共 ${logs.filter((l) => l.date >= A.value && l.date <= B.value).length} 篇日誌`; };
        A.oninput = B.oninput = cnt;
        w.querySelector('#r-quick').onclick = (e) => {
          const c = e.target.closest('.chip');
          if (!c) return;
          const t = XY.today();
          B.value = t;
          if (c.dataset.d) { const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (+c.dataset.d - 1)); A.value = d.toISOString().slice(0, 10); }
          if (c.dataset.m) A.value = t.slice(0, 8) + '01';
          if (c.dataset.all) { A.value = logs[logs.length - 1].date; B.value = logs[0].date; }
          cnt();
        };
        cnt();
      },
    });
    $('#range').onclick = async () => {
      const r = await askRange('區間列印／PDF', '列印');
      if (!r) return;
      XY.toast(`整理 ${r.list.length} 篇日誌…`);
      const sheets = [];
      for (const l of r.list) sheets.push(await sheetHTML(l));
      XY.printPreview({ html: sheets.join(''), title: `施工日誌_${r.a}_${r.b}`, heading: `施工日誌 ${r.a}～${r.b}` });
    };
    $('#xlsx').onclick = async () => {
      const r = await askRange('匯出 Excel', '匯出');
      if (!r) return;
      const site = XY.store.site();
      const rows = [['日期', '星期', '上午天氣', '下午天氣', '今日施作項目', '出工明細', '出工合計', '機具設備', '材料進場／試驗', '工安檢查', '異常與待處理', '明日預定', '重要事項／備註', '照片張數', '填寫人']];
      r.list.forEach((l) => rows.push([l.date, wday(l.date), wLabel(l.wxAm), wLabel(l.wxPm), l.work, crewText(l), crewTotal(l), equipText(l), l.material, l.safety.join('、'), l.issues, l.tomorrow, l.notes, l.photos.length, l.writer]));
      const blob = XY.xlsx([{ name: '施工日誌', cols: [12, 6, 8, 8, 40, 28, 8, 20, 24, 30, 30, 30, 24, 8, 10], rows }]);
      await XY.saveFile(blob, `施工日誌_${site.name}_${r.a}_${r.b}.xlsx`);
    };
  }

  /* ---------- A4 列印格式（一天一頁） ---------- */
  async function sheetHTML(l) {
    fix(l);
    const site = XY.store.site();
    // 照片不在這台手機（例如匯入的是不含照片的部分備份）就不印
    const photos = (await Promise.all(l.photos.map((id) => XY.store.getBlob(id)))).filter(Boolean);
    const crew = l.crew.filter(keep), equip = l.equip.filter(keep);
    const pre = (s) => `<td class="pre">${esc(s || '') || '<span class="pr-none">無</span>'}</td>`;
    return `
      <div class="pr-sheet pr-page pr-log">
        <div class="pr-company">${esc(site.company || '')}</div>
        <h1 class="pr-title">施工日誌</h1>
        <table class="pr-meta">
          <tr><th>工程名稱</th><td colspan="3">${esc(site.name)}</td></tr>
          <tr><th>日期</th><td>${XY.rocDate(l.date)}（${wday(l.date)}）</td><th>天氣</th><td>上午：${wLabel(l.wxAm)}　下午：${wLabel(l.wxPm)}</td></tr>
        </table>
        <table class="pr-table">
          <tr><th style="width:19%">出工</th><td>${crew.length ? crew.map((c) => `${esc(c.t)} ${esc(c.n)} 人`).join('、') + `　<b>合計 ${crewTotal(l)} 人</b>` : '<span class="pr-none">無</span>'}</td></tr>
          <tr><th>機具</th><td>${equip.length ? equip.map((c) => `${esc(c.t)} ${esc(c.n)} 台`).join('、') : '<span class="pr-none">無</span>'}</td></tr>
          <tr><th>今日施作項目</th>${pre(l.work)}</tr>
          <tr><th>材料進場／試驗</th>${pre(l.material)}</tr>
          <tr><th>工安檢查</th><td>${SAFETY.map((s) => `${l.safety.includes(s) ? '■' : '□'} ${esc(s)}`).join('　')}</td></tr>
          <tr><th>異常與待處理</th>${pre(l.issues)}</tr>
          <tr><th>明日預定</th>${pre(l.tomorrow)}</tr>
          <tr><th>重要事項／備註</th>${pre(l.notes)}</tr>
          <tr><th>照片</th><td>${photos.length} 張${photos.length ? '（見下方照片紀錄）' : ''}</td></tr>
        </table>
        <table class="pr-sign"><tr><th>填寫人</th><td>${esc(l.writer)}</td><th>工地主任</th><td></td></tr></table>
        ${photos.length ? `<h2 class="pr-h2">照片紀錄</h2>
          <div class="pr-photos">${photos.map((u, i) => `<figure><img src="${u}"><figcaption>照片 ${i + 1}</figcaption></figure>`).join('')}</div>` : ''}
      </div>`;
  }

  /* ---------- 填寫 ---------- */
  function formPage(app, l) {
    fix(l);
    const rows = (key, ph) => l[key].map((c, i) => `
      <div class="kv-row" data-k="${key}" data-i="${i}"><input class="kv-t" value="${esc(c.t)}" placeholder="${ph}"><input class="kv-n" type="number" min="0" inputmode="numeric" value="${esc(c.n)}" placeholder="0"><button class="icon-btn" data-rm aria-label="移除">${XY.icon('close')}</button></div>`).join('');

    app.innerHTML = `
      ${XY.pageHeader('施工日誌', { back: '#/daily-log' })}
      <div class="page form-page">
        <div class="card log-head">
          <label class="field"><span>日期 <small class="muted" id="l-wd">（星期${wday(l.date)}）</small></span><input type="date" id="l-date" value="${l.date}"></label>
          ${['wxAm', 'wxPm'].map((k) => `<div class="field"><span>${k === 'wxAm' ? '上午' : '下午'}天氣</span>
            <div class="wx-pick" data-wx="${k}">${Object.keys(WEATHER).map((w) => `<button class="${l[k] === w ? 'on' : ''}" data-w="${w}">${wIcon(w)}<small>${WEATHER[w].label}</small></button>`).join('')}</div></div>`).join('')}
        </div>
        <div class="card">
          <label class="field"><span>今日施作項目與進度</span><textarea id="l-work" rows="4" placeholder="例如：3F 柱牆鋼筋綁紮 80%\n2F 版模板組立完成">${esc(l.work)}</textarea></label>
        </div>
        <div class="card">
          <h3 class="card-h">${XY.icon('users')}出工人數 <span class="pill" id="crew-total">合計 ${crewTotal(l)} 人</span></h3>
          <div class="kv" id="crew">${rows('crew', '工種')}</div>
          <button class="btn ghost sm" data-add="crew">${XY.icon('plus')}加工種</button>
        </div>
        <div class="card">
          <h3 class="card-h">${XY.icon('building')}機具設備</h3>
          <div class="kv" id="equip">${rows('equip', '機具名稱')}</div>
          <button class="btn ghost sm" data-add="equip">${XY.icon('plus')}加機具</button>
        </div>
        <div class="card">
          <label class="field"><span>材料進場／試驗</span><textarea id="l-mat" rows="2" placeholder="例如：SD420W D19 鋼筋 12 噸進場，取樣送驗">${esc(l.material)}</textarea></label>
        </div>
        <div class="card">
          <h3 class="card-h">${XY.icon('shield')}工安檢查</h3>
          <div class="safety">${SAFETY.map((s) => `<label class="check-pill ${l.safety.includes(s) ? 'on' : ''}"><input type="checkbox" value="${esc(s)}" ${l.safety.includes(s) ? 'checked' : ''}>${XY.icon('check')}<span>${esc(s)}</span></label>`).join('')}</div>
        </div>
        <div class="card">
          <label class="field"><span>異常與待處理</span><textarea id="l-iss" rows="3" placeholder="例如：B1F 東側積水待抽排；鋼筋保護層不足，通知廠商明日改善">${esc(l.issues)}</textarea></label>
          <label class="field"><span>明日預定</span><textarea id="l-tom" rows="3" placeholder="例如：3F 版鋼筋綁紮、水電配管（明天新增日誌時會自動帶入施作項目）">${esc(l.tomorrow)}</textarea></label>
          <label class="field"><span>重要事項／備註</span><textarea id="l-notes" rows="2" placeholder="會勘、變更、停工原因、業主指示等">${esc(l.notes)}</textarea></label>
          <label class="field"><span>填寫人</span><input id="l-writer" value="${esc(l.writer)}"></label>
        </div>
        <div class="card"><h3 class="card-h">${XY.icon('camera')}施工照片</h3><div class="photos" id="l-ph"></div></div>
        <div class="sticky-actions">
          <button class="btn danger-ghost" id="del" aria-label="刪除">${XY.icon('trash')}</button>
          <button class="btn ghost" id="print">${XY.icon('eye')}預覽／列印</button>
          <button class="btn primary grow" id="save">${XY.icon('save')}儲存</button>
        </div>
      </div>`;

    const $ = (s) => app.querySelector(s);
    const read = () => {
      const nd = $('#l-date').value;
      if (nd && nd !== l.date) {
        if (XY.state.logs.some((x) => x !== l && x.siteId === l.siteId && x.date === nd)) { XY.toast(`${nd} 已經有日誌了`, 'warn'); $('#l-date').value = l.date; }
        else l.date = nd;
      }
      $('#l-wd').textContent = `（星期${wday(l.date)}）`;
      l.work = $('#l-work').value;
      l.material = $('#l-mat').value;
      l.issues = $('#l-iss').value;
      l.tomorrow = $('#l-tom').value;
      l.notes = $('#l-notes').value;
      l.writer = $('#l-writer').value.trim();
      ['crew', 'equip'].forEach((k) => app.querySelectorAll(`.kv-row[data-k=${k}]`).forEach((r) => {
        l[k][+r.dataset.i] = { t: r.querySelector('.kv-t').value.trim(), n: r.querySelector('.kv-n').value };
      }));
      l.safety = [...app.querySelectorAll('.safety input:checked')].map((i) => i.value);
    };
    app.querySelectorAll('.wx-pick').forEach((box) => box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-w]');
      if (!b) return;
      l[box.dataset.wx] = b.dataset.w;
      box.querySelectorAll('[data-w]').forEach((x) => x.classList.toggle('on', x === b));
      XY.store.save();
    }));
    // 自動暫存：任何輸入都即時寫回
    const auto = () => { read(); $('#crew-total').textContent = `合計 ${crewTotal(l)} 人`; XY.store.save(); };
    $('.form-page').addEventListener('input', auto);
    $('.form-page').addEventListener('change', auto);
    app.querySelectorAll('.safety input').forEach((i) => i.addEventListener('change', () => i.parentElement.classList.toggle('on', i.checked)));
    app.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => { read(); l[b.dataset.add].push({ t: '', n: '' }); formPage(app, l); }));
    app.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { read(); const r = b.closest('.kv-row'); l[r.dataset.k].splice(+r.dataset.i, 1); formPage(app, l); }));
    XY.photoStrip($('#l-ph'), l.photos, () => XY.store.save());

    $('#save').onclick = async () => { read(); await XY.store.flush(); XY.toast('日誌已儲存', 'ok'); };
    $('#del').onclick = async () => {
      if (!(await XY.confirm(`刪除 ${l.date} 的施工日誌？`, '刪除', true))) return;
      XY.state.logs = XY.state.logs.filter((x) => x !== l);
      l.photos.forEach((id) => XY.store.delBlob(id));
      XY.store.save();
      XY.go('#/daily-log');
    };
    $('#print').onclick = async () => {
      read();
      await XY.store.flush();
      XY.printPreview({ html: await sheetHTML(l), title: `施工日誌_${l.date}`, heading: `施工日誌 ${l.date}` });
    };
  }

  XY.route('daily-log', async (app, [id]) => {
    if (!id) return listPage(app);
    const l = XY.state.logs.find((x) => x.id === id);
    if (!l) return XY.go('#/daily-log');
    formPage(app, l);
  });
})();
