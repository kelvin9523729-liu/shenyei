/* 巡邑營造工具箱：資料層（IndexedDB 鍵值儲存 + 記憶體狀態） */
(function () {
  'use strict';
  const XY = (window.XY = window.XY || {});

  const DB_NAME = 'xunyi-toolbox';
  const STORE = 'kv';
  let dbp = null;

  function openDB() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('no-idb'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbp;
  }

  async function idbGet(key) {
    try {
      const db = await openDB();
      return await new Promise((res, rej) => {
        const r = db.transaction(STORE).objectStore(STORE).get(key);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    } catch (e) {
      const v = localStorage.getItem('xy:' + key);
      return v ? JSON.parse(v) : undefined;
    }
  }

  /* 把各種存檔錯誤翻成中文：空間不足最常見 */
  const SPACE_MSG = '手機儲存空間不足，存不進去。請先到首頁「資料備份 → 匯出」把資料備份起來，再刪除不需要的照片或舊工地，或清出手機空間後再試。';
  XY.friendlyError = (e) => {
    const name = (e && (e.name || '')) + ' ' + (e && (e.message || ''));
    if (/quota|空間不足|exceeded/i.test(name)) return SPACE_MSG;
    if (e && e.userMsg) return e.message;
    return '存檔失敗（' + ((e && e.message) || '未知原因') + '），請重新整理頁面後再試一次。';
  };
  // 給使用者看的錯誤（已是中文說明）
  XY.userError = (msg) => Object.assign(new Error(msg), { userMsg: true });

  async function idbSet(key, val) {
    let db;
    try { db = await openDB(); } catch (e) {
      // 只有瀏覽器完全不支援資料庫時才退回 localStorage；空間不足等錯誤要讓使用者知道
      try { localStorage.setItem('xy:' + key, JSON.stringify(val)); return; } catch (e2) { throw XY.userError(XY.friendlyError(e2)); }
    }
    try {
      await new Promise((res, rej) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(val, key);
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error || new Error('寫入中斷'));
      });
    } catch (e) {
      throw XY.userError(XY.friendlyError(e));
    }
  }

  /* 一次寫入多筆：同一個交易，全部成功才算數，中途出錯整筆不寫（匯入用） */
  async function idbPutMany(entries) {
    const db = await openDB();
    await new Promise((res, rej) => {
      const tx = db.transaction(STORE, 'readwrite');
      const os = tx.objectStore(STORE);
      for (const [k, v] of entries) os.put(v, k);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error || new Error('寫入中斷'));
    });
  }

  /* 只查有沒有這個鍵，不把整張照片讀出來 */
  async function idbHas(key) {
    try {
      const db = await openDB();
      return await new Promise((res) => {
        const r = db.transaction(STORE).objectStore(STORE).getKey(key);
        r.onsuccess = () => res(r.result !== undefined);
        r.onerror = () => res(false);
      });
    } catch (e) {
      return localStorage.getItem('xy:' + key) != null;
    }
  }

  /* ---------- 手機儲存空間 ---------- */
  const SPACE_WARN = 0.8, SPACE_STOP = 0.95;
  XY.space = {
    last: null, // {usage, quota, pct}
    warned: false,
    async check() {
      try {
        if (!navigator.storage || !navigator.storage.estimate) return (this.last = null);
        const e = await navigator.storage.estimate();
        this.last = e && e.quota ? { usage: e.usage || 0, quota: e.quota, pct: (e.usage || 0) / e.quota } : null;
      } catch (_) { this.last = null; }
      if (XY.paintBackupPills) XY.paintBackupPills();
      // 用到 80%：每次開啟 APP 主動提醒一次
      if (this.last && this.last.pct >= SPACE_WARN && !this.warned && XY.toast) {
        this.warned = true;
        XY.toast(`手機空間已用 ${Math.round(this.last.pct * 100)}%，建議先備份，再清理舊照片或舊工地`, 'warn');
      }
      return this.last;
    },
    level() {
      const p = this.last && this.last.pct;
      return p >= SPACE_STOP ? 'stop' : p >= SPACE_WARN ? 'warn' : 'ok';
    },
    WARN: SPACE_WARN,
    STOP: SPACE_STOP,
  };

  /* 圖片大小上限：照片 5 MB、平面圖／疊圖 40 MB（拍照時已自動縮小，一般碰不到） */
  const LIMIT = { photo: 5 * 1024 * 1024, plan: 40 * 1024 * 1024 };
  const dataUrlBytes = (u) => Math.round(((u || '').length - (u || '').indexOf(',') - 1) * 0.75);
  XY.imageLimit = LIMIT;
  XY.dataUrlBytes = dataUrlBytes;

  async function idbDel(key) {
    try {
      const db = await openDB();
      await new Promise((res) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(key);
        tx.oncomplete = res;
      });
    } catch (e) {
      localStorage.removeItem('xy:' + key);
    }
  }

  /* ---------- 全域狀態 ---------- */
  const defaultState = () => ({
    version: 1,
    sites: [],            // {id, name, company, createdAt}
    currentSiteId: null,
    lang: 'zh',
    // 以下資料都帶 siteId
    records: [],          // 自主檢查紀錄
    customForms: [],      // 自訂檢查表
    defects: [],          // 缺失
    vendors: [],          // {id, siteId, name, trade, phone}
    plans: [],            // 平面圖（圖片存另一個 key）
    overlays: [],         // 疊圖組
    logs: [],             // 施工日誌
    schedules: [],        // 進度表工項 {id, siteId, group, name, start, end, progress, weight}
    progressHistory: [],  // 實際進度快照 {siteId, date, actual}
  });

  // 帶 siteId 的資料清單
  const SITE_LISTS = ['records', 'customForms', 'defects', 'vendors', 'plans', 'overlays', 'logs', 'schedules', 'progressHistory'];
  XY.state = defaultState();
  let saveTimer = null;

  /* ---------- 最後修改時間：存檔時比對內容，有變動的那一筆自動蓋上 updatedAt ----------
     匯入時用它判斷「誰比較新」，舊備份就不會蓋掉新資料 */
  const ID_LISTS = ['sites', ...SITE_LISTS];
  const keyOf = (list, x) => (list === 'progressHistory' ? `${x.siteId}|${x.date}` : x.id);
  let sigs = new Map();
  const sigOf = (x) => { const { updatedAt, ...rest } = x; return JSON.stringify(rest); };
  function stamp(adoptOnly) {
    const now = Date.now(), next = new Map();
    for (const list of ID_LISTS) for (const x of XY.state[list] || []) {
      if (!x || typeof x !== 'object') continue;
      const k = list + ':' + keyOf(list, x), s = sigOf(x);
      if (!adoptOnly && sigs.get(k) !== s) x.updatedAt = now;
      next.set(k, s);
    }
    sigs = next;
  }

  /* 更新前快照：只複製文字資料，照片沿用同一份（快照用到的照片不會被刪），不佔兩倍空間 */
  const SNAP_KEY = 'snapshots';
  const SNAP_MAX = 3;
  let protectedIds = new Set();
  const clone = (o) => JSON.parse(JSON.stringify(o));
  async function readSnaps() { return (await idbGet(SNAP_KEY)) || []; }
  function refreshProtected(snaps) {
    protectedIds = new Set();
    snaps.forEach((s) => XY.store.imageIds(null, s.state).forEach((id) => protectedIds.add(id)));
  }
  // 照片只有在「目前資料」和「所有快照」都沒用到時才真正刪除
  async function safeDelImg(id) {
    if (protectedIds.has(id) || XY.store.imageIds().has(id)) return;
    await idbDel('img:' + id);
  }

  XY.store = {
    async load() {
      const s = await idbGet('state');
      if (s && typeof s === 'object') XY.state = Object.assign(defaultState(), s);
      stamp(true);
      refreshProtected(await readSnaps());
      XY.space.check();
    },
    hasData(st = XY.state) {
      return st.sites.length > 0 || SITE_LISTS.some((k) => (st[k] || []).length);
    },
    summary(st = XY.state) {
      return { sites: st.sites.length, records: st.records.length, defects: st.defects.length, logs: st.logs.length, plans: st.plans.length, schedules: st.schedules.length };
    },
    /* 建立快照 reason：update（版本更新前）／restore（還原前） */
    async snapshot(reason, from, to) {
      const snaps = await readSnaps();
      snaps.unshift({ id: XY.uid(), reason, from: from || '', to: to || '', at: Date.now(), state: clone(XY.state), summary: this.summary() });
      const removed = snaps.splice(SNAP_MAX);
      await idbSet(SNAP_KEY, snaps);
      refreshProtected(snaps);
      // 被淘汰的快照：其照片若已沒人用就清掉
      for (const old of removed) for (const id of this.imageIds(null, old.state)) await safeDelImg(id);
      return snaps[0];
    },
    snapshots: () => readSnaps(),
    /* 開啟時比對版本號：不同就先保留一份更新前資料 */
    async checkUpgrade() {
      const prev = await idbGet('build');
      const cur = XY.BUILD || '';
      if (prev === cur) return null;
      let snap = null;
      if (this.hasData()) snap = await this.snapshot('update', prev || '更早版本', cur);
      await idbSet('build', cur);
      return snap;
    },
    async restoreSnapshot(id) {
      const snaps = await readSnaps();
      const s = snaps.find((x) => x.id === id);
      if (!s) throw new Error('找不到這份快照');
      const target = clone(s.state);
      await this.snapshot('restore', '', ''); // 還原前把目前資料也留一份，萬一還原錯可以再換回來
      XY.state = Object.assign(defaultState(), target);
      stamp(true);
      await this.flush();
    },
    async deleteSnapshot(id) {
      const snaps = await readSnaps();
      const gone = snaps.filter((x) => x.id === id);
      const keep = snaps.filter((x) => x.id !== id);
      await idbSet(SNAP_KEY, keep);
      refreshProtected(keep);
      for (const old of gone) for (const img of this.imageIds(null, old.state)) await safeDelImg(img);
    },
    async exportSnapshot(id) {
      const s = (await readSnaps()).find((x) => x.id === id);
      const out = { state: s.state, images: {} };
      for (const img of this.imageIds(null, s.state)) out.images[img] = await idbGet('img:' + img);
      return out;
    },
    save() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => { stamp(); idbSet('state', XY.state).catch((e) => XY.toast && XY.toast(XY.friendlyError(e), 'bad')); }, 150);
    },
    async flush() {
      clearTimeout(saveTimer);
      stamp();
      await idbSet('state', XY.state);
    },
    /* 大型圖片另外存。kind：photo（照片、簽名，上限 5 MB）／plan（平面圖、疊圖，上限 40 MB）
       手機空間用到 95% 時不再收新照片和平面圖 */
    async putBlob(id, dataUrl, kind = 'photo') {
      const lim = LIMIT[kind] || LIMIT.photo;
      if (dataUrlBytes(dataUrl) > lim) {
        const e = XY.userError(`這張${kind === 'plan' ? '圖面' : '照片'}太大（超過 ${lim / 1048576} MB），請改用較小的檔案或重新拍照。`);
        if (XY.toast) XY.toast(e.message, 'bad');
        throw e;
      }
      const sp = await XY.space.check();
      if (sp && sp.pct >= SPACE_STOP) {
        const e = XY.userError(`手機空間已用 ${Math.round(sp.pct * 100)}%，為避免資料存不進去，暫停加入新照片和平面圖。請先備份，再刪除舊照片、舊工地或清出手機空間。`);
        if (XY.toast) XY.toast(e.message, 'bad');
        throw e;
      }
      try {
        await idbSet('img:' + id, dataUrl);
      } catch (e) {
        if (XY.toast) XY.toast(XY.friendlyError(e), 'bad');
        throw e;
      }
    },
    hasBlob: (id) => idbHas('img:' + id),
    putMany: idbPutMany,
    /* 匯入寫入後：記下目前內容，不要把匯入的資料當成「剛修改」 */
    adopt: () => stamp(true),
    keyOf,
    ID_LISTS,
    SITE_LISTS,
    defaultState,
    getBlob: (id) => idbGet('img:' + id),
    delBlob: (id) => (protectedIds.has(id) ? Promise.resolve() : idbDel('img:' + id)),

    site() {
      return XY.state.sites.find((s) => s.id === XY.state.currentSiteId) || null;
    },
    bySite(list) {
      const sid = XY.state.currentSiteId;
      return XY.state[list].filter((x) => x.siteId === sid);
    },
    /* 收集圖片 id；給 siteId 時只收該工地 */
    imageIds(siteId, st = XY.state) {
      const ids = new Set();
      const of = (list) => (st[list] || []).filter((x) => !siteId || x.siteId === siteId);
      of('records').forEach((r) => (r.photos || []).forEach((p) => ids.add(p)));
      of('records').forEach((r) => (r.points || []).forEach((pt) => (pt.photos || []).forEach((p) => ids.add(p))));
      of('records').forEach((r) => Object.values(r.signs || {}).forEach((p) => p && ids.add(p)));
      of('defects').forEach((d) => (d.photos || []).concat(d.fixPhotos || []).forEach((p) => ids.add(p)));
      of('plans').forEach((p) => {
        ids.add(p.imageId);
        (p.pins || []).forEach((pin) => (pin.photos || []).forEach((x) => ids.add(x)));
      });
      of('overlays').forEach((o) => { ids.add(o.baseId); ids.add(o.topId); (o.layers || []).forEach((L) => ids.add(L.imageId)); });
      of('logs').forEach((l) => (l.photos || []).forEach((p) => ids.add(p)));
      ids.delete(undefined); ids.delete(null); ids.delete('');
      return ids;
    },
    /* 刪除工地與其全部資料（含照片） */
    async removeSite(siteId) {
      const ids = this.imageIds(siteId);
      SITE_LISTS.forEach((k) => { XY.state[k] = XY.state[k].filter((x) => x.siteId !== siteId); });
      XY.state.sites = XY.state.sites.filter((s) => s.id !== siteId);
      if (XY.state.currentSiteId === siteId) XY.state.currentSiteId = XY.state.sites[0] ? XY.state.sites[0].id : null;
      await this.flush();
      for (const id of ids) await safeDelImg(id);
    },
    countSite(siteId) {
      return SITE_LISTS.filter((k) => k !== 'progressHistory').reduce((n, k) => n + XY.state[k].filter((x) => x.siteId === siteId).length, 0);
    },
    /* 圖片分類：平面圖、疊圖、簽名一律保留；其餘是「照片」，備份時可選擇範圍 */
    fixedImageIds(st = XY.state) {
      const ids = new Set();
      (st.plans || []).forEach((p) => ids.add(p.imageId));
      (st.overlays || []).forEach((o) => { ids.add(o.baseId); ids.add(o.topId); (o.layers || []).forEach((L) => ids.add(L.imageId)); });
      (st.records || []).forEach((r) => Object.values(r.signs || {}).forEach((p) => ids.add(p)));
      ids.delete(undefined); ids.delete(null); ids.delete('');
      return ids;
    },
  };

  /* ---------- 小工具 ---------- */
  XY.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  XY.today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  XY.esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  XY.rocDate = (iso) => {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return `${y - 1911} 年 ${m} 月 ${d} 日`;
  };
  XY.daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
})();
