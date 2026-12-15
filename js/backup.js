/* 備份與匯入
   備份
   1. 備份檔「一張一張做」：照片逐張讀出、逐張放進檔案，不會一次把所有照片塞進記憶體
   2. 可選照片範圍：全部（完整備份）／只放最近 1 個月／不放照片；平面圖、疊圖、簽名一律保留
   3. 匯出或分享後，要按「我確認備份檔已經存好了」才記錄備份時間；部分備份不解除完整備份提醒
   4. 超過 7 天沒完整備份（期間有新增或修改）：首頁與各工具頁顯示提醒
   5. 手機空間用到 80% 提醒、95% 停收新照片與平面圖（實作在 store.js 的 XY.space、putBlob）
   匯入
   7. 每個欄位先檢查再存（日期只收「年-月-日」、圖片只收真的圖片），格式不對的略過；文字一律當純文字
   8. 同一筆資料比較最後修改時間，只留下比較新的那份，舊備份不會蓋掉新資料
   9. 匯入前先列出「新增、覆蓋、跳過較舊、格式不對、缺圖」，按兩次「確定匯入」才寫入；完成後列出實際筆數
   10. 全部檢查完才一次寫入，中途出錯整筆不寫，不會只匯入一半 */
(function () {
  'use strict';
  const XY = window.XY;
  const esc = XY.esc;
  const DAY = 86400000;
  const REMIND_DAYS = 7;
  const STATUS_KEY = 'xunyi-backup-status';
  const MODES = {
    full: { name: '完整', label: '全部照片（完整備份）' },
    month: { name: '近1個月照片', label: '只放最近 1 個月的照片' },
    none: { name: '不含照片', label: '不放照片' },
  };
  const LIST_NAMES = {
    sites: '工地', records: '自主檢查表', customForms: '自訂檢查表', defects: '缺失改善', vendors: '廠商',
    plans: '平面圖', overlays: '疊圖', logs: '施工日誌', schedules: '進度工項', progressHistory: '進度紀錄',
  };

  /* ---------- 共用 ---------- */
  const readStatus = () => { try { return JSON.parse(localStorage.getItem(STATUS_KEY)) || {}; } catch (_) { return {}; } };
  const writeStatus = (s) => { try { localStorage.setItem(STATUS_KEY, JSON.stringify(s)); } catch (_) { /* 無痕模式略過 */ } };
  const itemTime = (x) => (x && (x.updatedAt || x.createdAt)) || 0;
  const sigOf = (x) => { const { updatedAt, ...rest } = x; return JSON.stringify(rest); };
  const fmtTime = (t) => { const d = new Date(t), p = (v) => String(v).padStart(2, '0'); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
  const mb = (bytes) => (!bytes ? '0' : bytes < 104858 ? '不到 0.1' : (bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0));
  // 讓出畫面更新進度：用 MessageChannel（切到背景時不會被瀏覽器拖慢），且最多每 60 毫秒讓一次
  const ch = new MessageChannel(), waiting = [];
  ch.port1.onmessage = () => { const r = waiting.shift(); if (r) r(); };
  let lastYield = 0;
  const tick = () => {
    const now = performance.now();
    if (now - lastYield < 60) return Promise.resolve();
    lastYield = now;
    return new Promise((r) => { waiting.push(r); ch.port2.postMessage(0); });
  };

  // 照片 id 前段是建立時間（XY.uid），用來判斷「最近 1 個月」；讀不出來就當作新照片
  const photoTime = (id) => {
    const t = parseInt(String(id).slice(0, -5), 36);
    return t > 1.5e12 && t < Date.now() + DAY ? t : Date.now();
  };

  /* 進度視窗（沿用掃描文字的樣式） */
  function busy(title) {
    const box = document.createElement('div');
    box.className = 'ocr-busy';
    box.innerHTML = `<div class="ocr-card"><b>${esc(title)}</b><small>準備中…</small><div class="ocr-bar"><i></i></div></div>`;
    document.body.appendChild(box);
    return {
      set(text, p) {
        box.querySelector('small').textContent = text;
        if (p != null) box.querySelector('.ocr-bar i').style.width = Math.round(p * 100) + '%';
      },
      remove: () => box.remove(),
    };
  }

  /* ---------- 4. 備份提醒 ---------- */
  function reminder() {
    if (!XY.store.hasData()) return null;
    const st = readStatus();
    if (!st.firstSeen) { st.firstSeen = Date.now(); writeStatus(st); }
    const base = st.full || 0;
    const per = {};
    let pending = 0;
    for (const list of XY.store.ID_LISTS) for (const x of XY.state[list] || []) {
      if (!base || itemTime(x) > base) { pending++; per[list] = (per[list] || 0) + 1; }
    }
    if (!pending) return null;
    const days = Math.floor((Date.now() - (st.full || st.firstSeen)) / DAY);
    if (days < REMIND_DAYS) return null;
    return { days, pending, per, never: !st.full };
  }

  function pillsInner() {
    let h = '';
    const lv = XY.space.level();
    if (lv !== 'ok') {
      const pct = Math.round(XY.space.last.pct * 100);
      h += `<button class="bk-pill ${lv === 'stop' ? 'bad' : 'warn'}" data-act="space">${XY.icon('info')}手機空間已用 ${pct}%${lv === 'stop' ? '，已暫停加入照片' : '，建議先備份清理'}</button>`;
    }
    const r = reminder();
    if (r) h += `<button class="bk-pill warn" data-act="backup">${XY.icon('save')}${r.never ? '超過 7 天沒有完整備份' : `已 ${r.days} 天沒有完整備份`}・${r.pending} 筆資料未備份，點此備份</button>`;
    return h;
  }
  XY.backupPills = () => `<div class="bk-pills">${pillsInner()}</div>`;
  XY.paintBackupPills = () => document.querySelectorAll('.bk-pills').forEach((el) => { el.innerHTML = pillsInner(); });

  /* 首頁「資料備份」區的狀態文字 */
  XY.backupStatusHTML = () => {
    const st = readStatus();
    const ago = (t) => { const d = Math.floor((Date.now() - t) / DAY); return d <= 0 ? '今天' : `${d} 天前`; };
    return `<div class="bk-status">
      <span>上次完整備份：${st.full ? `<b>${fmtTime(st.full)}</b>（${ago(st.full)}）` : '<b>尚未完整備份</b>'}</span>
      ${st.partial ? `<span>上次部分備份：${fmtTime(st.partial)}（${ago(st.partial)}，不含全部照片）</span>` : ''}
    </div>`;
  };

  /* ---------- 5. 空間說明 ---------- */
  XY.spaceDialog = async () => {
    const sp = await XY.space.check();
    const lv = XY.space.level();
    const body = sp
      ? `<div class="space-bar ${lv}"><i style="width:${Math.min(100, sp.pct * 100).toFixed(1)}%"></i></div>
         <p style="margin:8px 0 10px">已用 <b>${mb(sp.usage)} MB</b>／這個 APP 可用約 <b>${mb(sp.quota)} MB</b>（${Math.round(sp.pct * 100)}%）</p>
         ${lv === 'stop' ? '<p class="bk-note bad">已用超過 95%：為避免資料存不進去，暫停加入新照片和平面圖。文字資料仍可照常修改。</p>' : lv === 'warn' ? '<p class="bk-note">已用超過 80%：建議現在先備份，再清理。</p>' : '<p class="muted">空間充足。</p>'}`
      : '<p class="muted">這個瀏覽器無法查詢剩餘空間。</p>';
    const r = await XY.modal({
      title: '手機儲存空間',
      body: `${body}
        <p style="margin:12px 0 4px"><b>清理建議</b></p>
        <ol class="bk-steps">
          <li>先按「匯出備份」，選「全部照片」，存到雲端硬碟或電腦</li>
          <li>刪除已結案工地（工地選單 → 刪除），或刪除不需要的照片</li>
          <li>清理手機本身的照片、影片、其他 APP，空出手機空間</li>
        </ol>`,
      actions: [{ label: '關閉', value: null }, { label: '匯出備份', value: 'bk' }],
    });
    if (r === 'bk') XY.backup();
  };

  /* ---------- 1～3. 匯出備份 ---------- */
  async function buildBackup(mode, ids, prog) {
    const at = Date.now();
    const head = JSON.stringify({ format: 'xunyi-backup', v: 2, at, build: XY.BUILD || '', mode, state: XY.state });
    const parts = [head.slice(0, -1) + ',"images":{'];
    let n = 0, missing = 0, bytes = head.length;
    for (let i = 0; i < ids.length; i++) {
      const url = await XY.store.getBlob(ids[i]); // 一次只讀一張
      if (typeof url !== 'string') { missing++; continue; }
      // 每張照片立刻變成獨立的檔案片段，原本的文字就可以被釋放
      parts.push(new Blob([(n ? ',' : '') + JSON.stringify(ids[i]) + ':' + JSON.stringify(url)]));
      n++; bytes += url.length;
      prog(`照片 ${i + 1}／${ids.length} 張・${mb(bytes)} MB`, (i + 1) / ids.length);
      await tick();
    }
    parts.push(`},"imageCount":${n}}`);
    return { blob: new Blob(parts, { type: 'application/json' }), n, missing, at };
  }

  function failDialog(e) {
    const s = `${(e && e.name) || ''} ${(e && e.message) || ''}`;
    let reason, steps;
    if (/quota|space|空間/i.test(s)) {
      reason = '手機儲存空間不足，備份檔放不下。';
      steps = ['先清出手機空間（刪除不需要的照片、影片或 APP）後再試', '或改選「只放最近 1 個月的照片」或「不放照片」，檔案會小很多'];
    } else if (/memory|allocation|RangeError|string length|NotReadable/i.test(s)) {
      reason = '照片太多，手機記憶體一次處理不完。';
      steps = ['關掉其他 APP 後再試一次', '或改選「只放最近 1 個月的照片」，分次備份', '照片很多時，建議改用電腦開啟 APP 備份'];
    } else {
      reason = `發生未預期的錯誤（${(e && e.message) || '未知'}）。`;
      steps = ['重新整理頁面後再試一次', '仍失敗時，改選「不放照片」先把文字資料備份起來'];
    }
    return XY.modal({
      title: '備份檔沒有做出來',
      body: `<p><b>原因：</b>${esc(reason)}</p><p style="margin:10px 0 4px"><b>下一步：</b></p><ol class="bk-steps">${steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
        <p class="muted" style="font-size:.82rem">資料仍完整保存在這台手機上，沒有任何損失。</p>`,
      actions: [{ label: '知道了', value: null }],
    });
  }

  async function deliver(blob, name) {
    const file = new File([blob], name, { type: 'application/json' });
    // 手機：可直接分享到 LINE、雲端硬碟、檔案 App
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return 'share'; } catch (e) { if (e.name === 'AbortError') return null; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return 'download';
  }

  XY.backup = async () => {
    try { await XY.store.flush(); } catch (e) { /* 存檔失敗也照樣備份記憶體中的資料 */ }
    const fixed = XY.store.fixedImageIds();
    const photos = [...XY.store.imageIds()].filter((id) => !fixed.has(id));
    const cutoff = Date.now() - 30 * DAY;
    const recent = photos.filter((id) => photoTime(id) >= cutoff);
    const pick = {
      full: [...fixed, ...photos],
      month: [...fixed, ...recent],
      none: [...fixed],
    };
    const mode = await XY.modal({
      title: '匯出備份',
      body: `<p class="muted" style="margin:0 0 10px;font-size:.85rem">選擇要放進備份檔的照片。檢查表、平面圖筆記、施工日誌、缺失的照片都適用；平面圖、疊圖本身與簽名一律保留。</p>
        <div class="bk-opts">
          ${['full', 'month', 'none'].map((m, i) => `
          <label class="bk-opt"><input type="radio" name="bkm" value="${m}" ${i ? '' : 'checked'}>
            <span><b>${MODES[m].label}</b><small>${m === 'full' ? `${photos.length} 張照片` : m === 'month' ? `${recent.length} 張照片（30 天內加入）` : '只備份文字、圖面與簽名，檔案最小'}</small></span></label>`).join('')}
        </div>
        <p class="bk-note">只放部分照片的「部分備份」，不會解除「完整備份」提醒。</p>`,
      actions: [{ label: '取消', value: null }, { label: '產生備份檔', onClick: (w) => w.querySelector('input[name="bkm"]:checked').value }],
    });
    if (!mode) return;

    const box = busy('產生備份檔中…');
    let res;
    const t0 = performance.now();
    try {
      res = await buildBackup(mode, pick[mode], (t, p) => box.set(t, p));
    } catch (e) {
      box.remove();
      return failDialog(e);
    }
    box.remove();
    const name = `巡邑工具箱備份_${XY.today()}_${MODES[mode].name}.json`;
    let how;
    try { how = await deliver(res.blob, name); } catch (e) { return failDialog(e); }
    if (!how) { XY.toast('已取消分享，這次沒有備份', 'warn'); return; }
    XY._lastBackup = { name, size: res.blob.size, n: res.n, ms: Math.round(performance.now() - t0) }; // 測試用

    // 網頁無法得知是否真的存好，請使用者自己確認後才記錄
    const ok = await XY.modal({
      title: '備份檔存好了嗎？',
      body: `<p style="margin:0 0 8px">檔名：<b>${esc(name)}</b><br>大小 ${mb(res.blob.size)} MB・照片與圖面 ${res.n} 張${res.missing ? `（${res.missing} 張讀不到，已略過）` : ''}</p>
        <p class="muted" style="font-size:.84rem">${how === 'share' ? '已開啟分享。' : '已交給瀏覽器下載。'}網頁無法得知檔案是否真的下載完成或分享成功，請到「檔案」、LINE 或雲端硬碟確認看得到這個檔案，再按下方按鈕；按了才會記錄這次備份。</p>
        ${mode !== 'full' ? '<p class="bk-note">這是部分備份（不含全部照片），不會解除「完整備份」提醒。</p>' : ''}`,
      actions: [{ label: '還沒存好', value: false }, { label: '✅ 我確認備份檔已經存好了', value: true }],
    });
    if (!ok) { XY.toast('沒有記錄這次備份，存好後可再匯出一次', 'warn'); return; }
    const st = readStatus();
    st[mode === 'full' ? 'full' : 'partial'] = res.at;
    writeStatus(st);
    XY.paintBackupPills();
    const sEl = document.querySelector('.bk-status');
    if (sEl) sEl.outerHTML = XY.backupStatusHTML();
    XY.toast(mode === 'full' ? '已記錄完整備份' : '已記錄部分備份', 'ok');
  };

  /* ---------- 7. 匯入檢查 ---------- */
  const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
  const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const IMG_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
  const IMG_HEAD = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/]/;
  const KEY_RE = /^[A-Za-z_][A-Za-z0-9_]{0,40}$/;
  const DATE_KEYS = new Set(['date', 'foundDate', 'due', 'fixDate', 'start', 'end']);
  const REF_KEYS = new Set(['imageId', 'baseId', 'topId', 'vendorId', 'recordId', 'templateId']);
  const PHOTO_LISTS = new Set(['photos', 'fixPhotos']);
  const MAX_TEXT = 20000;

  const validDate = (s) => {
    const m = DATE_RE.exec(s);
    if (!m) return false;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
  };

  /* 逐欄清理：只留下純資料（文字、數字、是非、陣列、物件），其他一律丟掉；fix 計算被修正的欄位數 */
  function clean(v, key, depth, fix) {
    if (depth > 8) { fix.n++; return undefined; }
    if (v === null) return null;
    switch (typeof v) {
      case 'string': {
        let s = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
        if (s.length > MAX_TEXT) { s = s.slice(0, MAX_TEXT); fix.n++; }
        if (DATE_KEYS.has(key) && s !== '' && !validDate(s)) { fix.n++; fix.badDate = true; return ''; }
        if (REF_KEYS.has(key) && s !== '' && !ID_RE.test(s)) { fix.n++; return ''; }
        return s;
      }
      case 'number': if (Number.isFinite(v)) return v; fix.n++; return undefined;
      case 'boolean': return v;
      case 'object': {
        if (Array.isArray(v)) {
          const out = [];
          for (const x of v.slice(0, 2000)) {
            if (PHOTO_LISTS.has(key) && !(typeof x === 'string' && ID_RE.test(x))) { fix.n++; continue; }
            const c = clean(x, key, depth + 1, fix);
            if (c !== undefined) out.push(c);
          }
          return out;
        }
        if (Object.getPrototypeOf(v) !== Object.prototype) { fix.n++; return undefined; }
        const out = {};
        for (const k of Object.keys(v)) {
          if (!KEY_RE.test(k) || k === '__proto__' || k === 'constructor' || k === 'prototype') { fix.n++; continue; }
          let c = clean(v[k], k, depth + 1, fix);
          if (key === 'signs' && c !== '' && !(typeof c === 'string' && ID_RE.test(c))) { fix.n++; continue; }
          if (c !== undefined) out[k] = c;
        }
        return out;
      }
      default: fix.n++; return undefined;
    }
  }

  /* 讀備份檔：大檔不整個讀進記憶體。
     新版備份檔的照片都放在最後的 "images":{…}，先只解析前面的資料，
     照片只記下「在檔案的第幾個位元組」，要用時再一張一張讀出來 */
  const MARK = ',"images":{';
  async function readBackupFile(f, prog) {
    const whole = async () => {
      let data;
      try { data = JSON.parse(await f.text()); } catch (e) { throw XY.userError('檔案無法讀取：可能不是備份檔，或檔案沒有下載完整。'); }
      const images = data && data.images && typeof data.images === 'object' ? data.images : {};
      return { data, has: (id) => Object.prototype.hasOwnProperty.call(images, id), get: async (id) => images[id], head: async (id) => (typeof images[id] === 'string' ? images[id].slice(0, 48) : ''), size: (id) => (typeof images[id] === 'string' ? images[id].length : 0) };
    };
    if (f.size < 20 * 1048576) return whole();

    // 1. 讀資料段：一段一段解碼，直到找到照片區開頭
    const CH = 4 * 1048576, dec = new TextDecoder();
    let head = '', pos = 0, idx = -1;
    while (pos < f.size && idx < 0) {
      head += dec.decode(await f.slice(pos, pos + CH).arrayBuffer(), { stream: true });
      pos += CH;
      idx = head.indexOf(MARK);
      if (head.length > 200 * 1048576) break;
    }
    if (idx < 0 || !/^\{"format":"xunyi-backup"/.test(head)) return whole(); // 舊版備份檔
    let data;
    try { data = JSON.parse(head.slice(0, idx) + '}'); } catch (e) { return whole(); }
    let p = new TextEncoder().encode(head.slice(0, idx + MARK.length)).length;
    head = '';

    // 2. 掃描照片區：只記位置，不留照片內容（照片區都是英數字）
    const index = new Map();
    let buf = '', base = p, done = false;
    const need = async (n) => {
      while (buf.length < n && p < f.size) {
        const s = await f.slice(p, p + CH).text();
        buf += s; p += CH;
        prog(`讀取照片位置 ${Math.round(Math.min(p, f.size) / f.size * 100)}%`, Math.min(p, f.size) / f.size);
        await tick();
      }
    };
    let i = 0;
    const drop = () => { if (i > CH) { buf = buf.slice(i); base += i; i = 0; } };
    while (!done) {
      await need(i + 2);
      if (buf[i] === ',') i++;
      if (buf[i] === '}') { done = true; break; }
      if (buf[i] !== '"') throw XY.userError('備份檔的照片區格式不對（檔案可能沒有下載完整）。');
      let q = buf.indexOf('"', i + 1);
      while (q < 0 && p < f.size) { await need(buf.length + CH); q = buf.indexOf('"', i + 1); }
      const id = buf.slice(i + 1, q);
      if (buf[q + 1] !== ':' || buf[q + 2] !== '"') { await need(q + 3); if (buf[q + 1] !== ':' || buf[q + 2] !== '"') throw XY.userError('備份檔的照片區格式不對（檔案可能沒有下載完整）。'); }
      const vs = q + 3;
      let ve = buf.indexOf('"', vs);
      while (ve < 0) {
        if (p >= f.size) throw XY.userError('備份檔不完整（照片區沒有結尾），可能沒有下載完整。');
        // 照片很大時，先把前面用不到的部分丟掉，只留下還沒看完的這張
        await need(buf.length + CH);
        ve = buf.indexOf('"', vs);
      }
      index.set(id, [base + vs, base + ve]);
      i = ve + 1;
      drop();
    }
    buf = '';
    return {
      data,
      has: (id) => index.has(id),
      get: async (id) => { const r = index.get(id); return r ? f.slice(r[0], r[1]).text() : undefined; },
      head: async (id) => { const r = index.get(id); return r ? f.slice(r[0], Math.min(r[1], r[0] + 48)).text() : ''; },
      size: (id) => { const r = index.get(id); return r ? r[1] - r[0] : 0; },
    };
  }

  /* 檢查一份備份，算出匯入結果（還沒寫入）
     how：merge＝合併（比新舊，不刪手機上的資料）；replace＝完全取代（結果只剩備份裡的資料） */
  async function analyze(file, prog, how = 'merge') {
    const { data, has, get, head, size } = file;
    if (!data || typeof data !== 'object' || !data.state || typeof data.state !== 'object') throw XY.userError('這不是巡邑工具箱的備份檔（找不到資料內容）。');
    const inc = data.state;
    const replace = how === 'replace';
    const merged = replace
      ? Object.assign(XY.store.defaultState(), { lang: XY.state.lang, currentSiteId: XY.state.currentSiteId })
      : JSON.parse(JSON.stringify(XY.state));
    const rows = {};
    const changed = XY.store.defaultState();
    const addKeys = new Set(); // 這次是「新增」的資料（其餘 changed 為覆蓋）
    let bad = 0, fixedFields = 0;
    const badWhy = {};
    const markBad = (why) => { bad++; badWhy[why] = (badWhy[why] || 0) + 1; };

    for (const list of XY.store.ID_LISTS) {
      const src = Array.isArray(inc[list]) ? inc[list] : [];
      const row = (rows[list] = { add: 0, over: 0, older: 0, same: 0 });
      const at = new Map(merged[list].map((x, i) => [XY.store.keyOf(list, x), i]));
      const siteIds = new Set(merged.sites.map((s) => s.id));
      for (const raw of src) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { markBad('不是一筆資料'); continue; }
        const fix = { n: 0 };
        const x = clean(raw, list, 0, fix);
        if (!x) { markBad('內容無法讀取'); continue; }
        if (list !== 'progressHistory' && !(typeof x.id === 'string' && ID_RE.test(x.id))) { markBad('編號不正確'); continue; }
        if (list === 'sites' && !(typeof x.name === 'string' && x.name.trim())) { markBad('工地沒有名稱'); continue; }
        if (list !== 'sites') {
          if (!(typeof x.siteId === 'string' && siteIds.has(x.siteId))) { markBad('找不到所屬工地'); continue; }
          if ((list === 'logs' || list === 'progressHistory') && !validDate(x.date || '')) { markBad('日期不是「年-月-日」'); continue; }
        }
        if (typeof x.updatedAt !== 'number') delete x.updatedAt;
        fixedFields += fix.n;
        const k = XY.store.keyOf(list, x);
        const i = at.get(k);
        if (i === undefined) {
          at.set(k, merged[list].length);
          merged[list].push(x); changed[list].push(x); row.add++; addKeys.add(list + ':' + k);
          if (list === 'sites') siteIds.add(x.id);
        } else {
          const L = merged[list][i];
          if (sigOf(x) === sigOf(L)) row.same++;
          else if (itemTime(x) > itemTime(L)) { merged[list][i] = x; changed[list].push(x); row.over++; }
          else row.older++; // 手機上的比較新（或無法判斷新舊）：保留手機上的
        }
      }
      prog(`檢查${LIST_NAMES[list]}…`);
      await tick();
    }
    if (!merged.sites.some((s) => s.id === merged.currentSiteId)) merged.currentSiteId = merged.sites[0] ? merged.sites[0].id : null;

    // 需要的圖片：只看這次新增／覆蓋的資料
    const need = XY.store.imageIds(null, changed);
    const planIds = XY.store.fixedImageIds(changed);
    const write = [];
    let missing = 0, badImg = 0, writeBytes = 0, n = 0;
    for (const id of need) {
      prog(`檢查圖片 ${++n}／${need.size}…`, n / need.size);
      await tick();
      if (await XY.store.hasBlob(id)) continue; // 手機上已有
      if (!has(id)) { missing++; continue; }
      const lim = planIds.has(id) ? XY.imageLimit.plan : XY.imageLimit.photo;
      if (!ID_RE.test(id) || size(id) * 0.75 > lim + 1024) { badImg++; continue; }
      // 只讀開頭確認是圖片；完整內容在寫入時才一張一張讀、逐張再驗一次
      if (!IMG_HEAD.test(await head(id))) { badImg++; continue; }
      write.push(id); writeBytes += size(id);
    }
    const tot = { add: 0, over: 0, older: 0, same: 0 };
    Object.values(rows).forEach((r) => Object.keys(tot).forEach((k) => (tot[k] += r[k])));
    // 完全取代：手機上有、備份裡沒有的資料會被移除
    const removed = {};
    let removedN = 0;
    if (replace) for (const list of XY.store.ID_LISTS) {
      const keep = new Set(merged[list].map((x) => XY.store.keyOf(list, x)));
      for (const x of XY.state[list] || []) if (!keep.has(XY.store.keyOf(list, x))) { removedN++; removed[list] = (removed[list] || 0) + 1; }
    }
    return { how, merged, changed, addKeys, rows, tot, bad, badWhy, badImg, fixedFields, missing, write, writeBytes, get, data, removed, removedN };
  }

  /* ---------- 9. 匯入預覽 ---------- */
  function previewHTML(p, fileName) {
    const d = p.data;
    const kind = d.format === 'xunyi-backup' ? (d.mode === 'full' ? '完整備份' : '部分備份（不含全部照片）') : '舊版備份檔';
    const rows = Object.entries(p.rows).filter(([, r]) => r.add + r.over + r.older); // 只列有變動的類別
    const modeBar = `<div class="imp-mode">
        <button type="button" data-how="merge" class="${p.how === 'merge' ? 'on' : ''}"><b>合併（建議）</b><small>比較新舊，只補上較新的，不刪手機上的資料</small></button>
        <button type="button" data-how="replace" class="${p.how === 'replace' ? 'on danger' : ''}"><b>完全取代</b><small>手機上的資料整份換成備份內容（換手機、整台還原用）</small></button>
      </div>`;
    const badNotes = `
        ${p.bad ? `<li class="bad">${p.bad} 筆資料格式不對，已略過：${Object.entries(p.badWhy).map(([k, v]) => `${esc(k)} ${v} 筆`).join('、')}</li>` : ''}
        ${p.badImg ? `<li class="bad">${p.badImg} 張圖片不是正確的圖片檔或太大，已略過</li>` : ''}
        ${p.fixedFields ? `<li>有 ${p.fixedFields} 個欄位格式不對（例如日期不是「年-月-日」），已清空該欄，其餘內容照常匯入</li>` : ''}
        ${p.missing ? `<li>${p.missing} 張照片不在備份檔內${d.mode && d.mode !== 'full' ? '（部分備份本來就不含全部照片）' : ''}，匯入後會顯示空白</li>` : ''}`;
    if (p.how === 'replace') {
      const listRows = XY.store.ID_LISTS.map((k) => [k, (XY.state[k] || []).length, p.merged[k].length, p.removed[k] || 0]).filter(([, a, b]) => a || b);
      const total = XY.store.ID_LISTS.reduce((n, k) => n + p.merged[k].length, 0);
      return `${modeBar}
      <p class="muted" style="margin:0 0 8px;font-size:.84rem">檔案：${esc(fileName)}<br>${d.at ? `備份時間：${fmtTime(d.at)}・` : ''}${kind}</p>
      <div class="imp-sum">
        <div class="over"><b>${p.merged.sites.length}</b><span>取代後工地數</span></div>
        <div class="add"><b>${total}</b><span>取代後資料筆數</span></div>
        <div class="bad"><b>${p.removedN}</b><span>手機上會被移除</span></div>
        <div class="bad"><b>${p.bad + p.badImg}</b><span>格式不對略過</span></div>
        <div class="miss"><b>${p.missing}</b><span>缺圖</span></div>
      </div>
      <table class="imp-table"><thead><tr><th>資料</th><th>手機上現在</th><th>取代後</th><th>會被移除</th></tr></thead><tbody>
        ${listRows.map(([k, a, b, r]) => `<tr><td>${LIST_NAMES[k]}</td><td>${a}</td><td>${b}</td><td>${r ? `<b style="color:var(--bad)">${r}</b>` : ''}</td></tr>`).join('')}
      </tbody></table>
      <ul class="imp-notes">
        <li class="bad">完全取代不比新舊：手機上有、備份裡沒有的資料（共 ${p.removedN} 筆）會被移除，手機上較新的修改也會被備份內容取代</li>
        <li>會寫入 ${p.write.length} 張照片與圖面（約 ${mb(p.writeBytes * 0.75)} MB）</li>
        ${badNotes}
        <li>取代前會自動保留一份目前資料，可從首頁「資料備份 → 更新前資料」換回來</li>
      </ul>`;
    }
    return `${modeBar}
      <p class="muted" style="margin:0 0 8px;font-size:.84rem">檔案：${esc(fileName)}<br>${d.at ? `備份時間：${fmtTime(d.at)}・` : ''}${kind}</p>
      <div class="imp-sum">
        <div class="add"><b>${p.tot.add}</b><span>新增</span></div>
        <div class="over"><b>${p.tot.over}</b><span>覆蓋（備份較新）</span></div>
        <div class="older"><b>${p.tot.older}</b><span>跳過（手機上較新）</span></div>
        <div class="bad"><b>${p.bad + p.badImg}</b><span>格式不對略過</span></div>
        <div class="miss"><b>${p.missing}</b><span>缺圖</span></div>
      </div>
      ${rows.length ? `<table class="imp-table"><thead><tr><th>資料</th><th>新增</th><th>覆蓋</th><th>跳過較舊</th></tr></thead><tbody>
        ${rows.map(([k, r]) => `<tr><td>${LIST_NAMES[k]}</td><td>${r.add || ''}</td><td>${r.over || ''}</td><td>${r.older || ''}</td></tr>`).join('')}
      </tbody></table>` : ''}
      <ul class="imp-notes">
        ${p.tot.same ? `<li>另有 ${p.tot.same} 筆與手機上完全相同，不用動</li>` : ''}
        <li>會寫入 ${p.write.length} 張照片與圖面（約 ${mb(p.writeBytes * 0.75)} MB）</li>
        ${badNotes}
        ${p.tot.older ? '<li>「跳過較舊」：同一份表手機上改得比備份還新，保留手機上的</li>' : ''}
        <li>匯入前會自動保留一份目前資料，可從首頁「更新前資料」還原</li>
      </ul>`;
  }

  XY.importBackup = async () => {
    const [f] = await XY.pickFile('application/json,.json');
    if (!f) return;
    const box = busy('檢查備份檔中…');
    let file;
    const plans = {}; // 兩種方式的分析結果，切換時不用重新讀檔
    const plan = async (how) => {
      if (plans[how]) return plans[how];
      const b = busy(how === 'replace' ? '計算完全取代的結果…' : '檢查備份檔中…');
      try { return (plans[how] = await analyze(file, (t, v) => b.set(t, v), how)); } finally { b.remove(); }
    };
    try {
      box.set('讀取檔案…');
      file = await readBackupFile(f, (t, v) => box.set(t, v));
      box.remove();
      await plan('merge');
    } catch (e) {
      box.remove();
      return XY.modal({ title: '無法匯入', body: `<p>${esc(e.userMsg ? e.message : '檢查備份檔時發生錯誤（' + (e.message || '未知') + '）。')}</p><p class="muted" style="font-size:.84rem">手機上的資料沒有任何變動。</p>`, actions: [{ label: '知道了', value: null }] });
    }

    // 預覽：可在「合併／完全取代」之間切換，按兩次確定才寫入
    let how = 'merge', p;
    for (;;) {
      p = await plan(how);
      const replace = how === 'replace';
      const nothing = !replace && !p.tot.add && !p.tot.over && !p.write.length;
      const noSite = replace && !p.merged.sites.length;
      let armed = false;
      const r = await XY.modal({
        title: '匯入前確認',
        wide: true,
        body: previewHTML(p, f.name) + (nothing ? '<p class="bk-note">合併：沒有需要匯入的資料，手機上已經是最新的。若要整份換成備份內容，請選「完全取代」。</p>' : '')
          + (noSite ? '<p class="bk-note bad">備份裡沒有任何可用的工地，不能用來完全取代。</p>' : ''),
        actions: nothing || noSite ? [{ label: '關閉', value: false }] : [
          { label: '取消', value: false },
          {
            label: replace ? '完全取代' : '確定匯入',
            cls: replace ? 'danger' : 'primary',
            onClick: (w) => {
              if (armed) return true;
              armed = true;
              const b = w.querySelector('.modal-foot [data-i="1"]');
              b.textContent = replace ? `再按一次完全取代（移除 ${p.removedN} 筆）` : `再按一次確定匯入（新增 ${p.tot.add}、覆蓋 ${p.tot.over}）`;
              b.classList.remove('primary');
              b.classList.add('danger');
              return false;
            },
          },
        ],
        onMount: (w, close) => w.querySelectorAll('.imp-mode [data-how]').forEach((b) => (b.onclick = () => { if (b.dataset.how !== how) close('how:' + b.dataset.how); })),
      });
      if (typeof r === 'string' && r.startsWith('how:')) { how = r.slice(4); continue; } // 切換方式後重新顯示
      if (!r) return;
      break;
    }

    // 空間預估：寫入後超過 95% 就先擋下
    const sp = await XY.space.check();
    if (sp && (sp.usage + p.writeBytes * 0.75) / sp.quota >= XY.space.STOP) {
      return XY.modal({ title: '手機空間不夠', body: `<p>這次要寫入約 ${mb(p.writeBytes * 0.75)} MB，寫入後手機空間會超過 95%，為避免只寫入一半，這次不匯入。</p><p class="muted">請先清出空間，或請對方改用「只放最近 1 個月的照片」重新備份。</p>`, actions: [{ label: '知道了', value: null }] });
    }

    /* 10. 全部檢查完才寫入：
       先一張一張寫入照片（都是新照片，還沒有任何資料用到它們），最後資料一次寫入；
       任何一步出錯：已寫入的新照片全部刪掉，資料維持匯入前的樣子 */
    const box2 = busy('寫入中…');
    const written = [];
    const planIds = XY.store.fixedImageIds(p.changed);
    let badLate = 0;
    try {
      box2.set('保留目前資料…', 0);
      if (XY.store.hasData()) await XY.store.snapshot('import');
      for (const id of p.write) {
        const url = await p.get(id);
        if (typeof url !== 'string') throw XY.userError('讀取備份檔中的照片時失敗（檔案可能在匯入途中被移動或刪除）。');
        const lim = planIds.has(id) ? XY.imageLimit.plan : XY.imageLimit.photo;
        if (!IMG_RE.test(url) || XY.dataUrlBytes(url) > lim) { badLate++; continue; } // 內容不是正確的圖片：略過這張
        await XY.store.putMany([['img:' + id, url]]);
        written.push(id);
        box2.set(`寫入照片 ${written.length}／${p.write.length} 張`, written.length / (p.write.length + 1));
        await tick();
      }
      box2.set('寫入資料…', 0.99);
      await XY.store.putMany([['state', p.merged]]);
      XY.state = Object.assign(XY.store.defaultState(), p.merged);
      XY.store.adopt();
    } catch (e) {
      for (const id of written) await XY.store.delBlob(id).catch(() => {});
      box2.remove();
      return XY.modal({ title: '匯入失敗，沒有寫入任何資料', body: `<p>${esc(XY.friendlyError(e))}</p><p class="muted" style="font-size:.84rem">匯入是「全部成功才算數」，這次中途出錯，手機上的資料維持匯入前的樣子。</p>`, actions: [{ label: '知道了', value: null }] });
    }

    // 寫入後實際清點
    box2.set('清點結果…', 0.9);
    let realAdd = 0, realOver = 0, realImg = 0;
    for (const list of XY.store.ID_LISTS) {
      const now = new Map(XY.state[list].map((x) => [XY.store.keyOf(list, x), x]));
      for (const x of p.changed[list]) {
        const k = XY.store.keyOf(list, x), y = now.get(k);
        if (!y || sigOf(y) !== sigOf(x)) continue;
        if (p.addKeys.has(list + ':' + k)) realAdd++; else realOver++;
      }
    }
    for (const id of p.write) if (await XY.store.hasBlob(id)) realImg++;
    box2.remove();
    XY.render();
    XY.paintBackupPills();
    if (p.how === 'replace') {
      const total = XY.store.ID_LISTS.reduce((n, k) => n + XY.state[k].length, 0);
      return XY.modal({
        title: '已完全取代',
        body: `<p>手機上的資料已換成備份內容：目前共 <b>${XY.state.sites.length}</b> 個工地、<b>${total}</b> 筆資料，寫入照片與圖面 <b>${realImg}</b> 張。</p>
          <p class="muted" style="font-size:.84rem">移除 ${p.removedN} 筆、格式不對 ${p.bad + p.badImg + badLate} 筆、缺圖 ${p.missing} 張。<br>
          取代前的資料已自動保留，若要換回來：首頁「資料備份 → 更新前資料」→「匯入前的資料」→ 還原。</p>`,
        actions: [{ label: '好', value: null }],
      });
    }
    await XY.modal({
      title: '匯入完成',
      body: `<p>實際寫入：新增 <b>${realAdd}</b> 筆、覆蓋 <b>${realOver}</b> 筆、照片與圖面 <b>${realImg}</b> 張。</p>
        <p class="muted" style="font-size:.84rem">跳過較舊 ${p.tot.older} 筆、相同 ${p.tot.same} 筆、格式不對 ${p.bad + p.badImg + badLate} 筆、缺圖 ${p.missing} 張。<br>
        目前共 ${XY.state.sites.length} 個工地。若匯入結果不對，可從首頁「資料備份 → 更新前資料」還原成匯入前。</p>`,
      actions: [{ label: '好', value: null }],
    });
  };

  // 開啟後檢查一次空間（store.load 也會檢查），並在回到前景時更新提醒
  document.addEventListener('visibilitychange', () => { if (!document.hidden) XY.space.check(); });
})();
