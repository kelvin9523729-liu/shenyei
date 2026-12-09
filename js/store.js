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

  async function idbSet(key, val) {
    try {
      const db = await openDB();
      await new Promise((res, rej) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(val, key);
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
      });
    } catch (e) {
      localStorage.setItem('xy:' + key, JSON.stringify(val));
    }
  }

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
      refreshProtected(await readSnaps());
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
      saveTimer = setTimeout(() => idbSet('state', XY.state), 150);
    },
    async flush() {
      clearTimeout(saveTimer);
      await idbSet('state', XY.state);
    },
    // 大型圖片另外存
    putBlob: (id, dataUrl) => idbSet('img:' + id, dataUrl),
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
    async exportAll() {
      const out = { state: XY.state, images: {} };
      for (const id of this.imageIds()) out.images[id] = await idbGet('img:' + id);
      return out;
    },
    async importAll(data) {
      if (!data || !data.state) throw new Error('格式不正確');
      for (const [id, url] of Object.entries(data.images || {})) if (url) await idbSet('img:' + id, url);
      XY.state = Object.assign(defaultState(), data.state);
      await this.flush();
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
