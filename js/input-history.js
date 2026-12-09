/* 輸入記憶：所有文字輸入欄／多行欄位都會記住最近 6 組輸入過的內容，
   點進欄位時在下方列出，點一下即可帶入；可個別刪除。資料只存在本機（localStorage） */
(function () {
  'use strict';
  const XY = window.XY;
  const KEY = 'xunyi-input-history';
  const MAX = 6;
  const MAX_LEN = 500; // 太長的內容不記
  let db = {};
  try { db = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { db = {}; }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 空間滿就略過 */ } };

  // 哪些欄位要記：一般文字輸入與多行欄位；排除日期、數字、勾選、密碼、檔案等，以及標 data-nohist 的欄位
  const eligible = (el) => {
    if (!el || el.disabled || el.readOnly || el.closest('[data-nohist]')) return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName !== 'INPUT') return false;
    const t = (el.getAttribute('type') || 'text').toLowerCase();
    return ['text', 'search', 'tel', 'email', 'url'].includes(t);
  };

  // 欄位識別：所在功能頁＋欄位 id（沒有 id 就用欄位標題或提示文字）
  const fieldKey = (el) => {
    const page = (location.hash.split('/')[1] || 'home').split('?')[0];
    let name = el.id || el.name || '';
    const grp = el.closest('[data-k]'); // 例如日誌的工種、機具列分開記
    if (!name && grp) name = grp.dataset.k + '.' + el.className;
    if (!name) {
      const lab = el.closest('label, .field');
      const span = lab && lab.querySelector('span');
      name = (span && span.textContent.trim()) || el.placeholder || el.className || '';
    }
    // 各種彈窗的欄位不分頁面共用（例如新增工地）
    if (el.closest('.modal')) return 'modal|' + name;
    return page + '|' + name;
  };

  const remember = (el) => {
    if (!eligible(el)) return;
    const v = el.value.trim();
    if (!v || v.length > MAX_LEN) return;
    const k = fieldKey(el);
    const list = (db[k] || []).filter((x) => x !== v);
    list.unshift(v);
    db[k] = list.slice(0, MAX);
    persist();
  };

  /* ---------- 建議清單 ---------- */
  let pop = null, cur = null;
  const hide = () => { if (pop) pop.remove(); pop = null; cur = null; };
  const place = () => {
    if (!pop || !cur) return;
    const r = cur.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return hide();
    const below = innerHeight - r.bottom;
    pop.style.left = Math.max(8, r.left) + 'px';
    pop.style.width = Math.min(r.width, innerWidth - 16) + 'px';
    // 下方空間不夠（例如鍵盤彈出）就改顯示在上方
    if (below < 160 && r.top > below) { pop.style.top = ''; pop.style.bottom = innerHeight - r.top + 4 + 'px'; }
    else { pop.style.bottom = ''; pop.style.top = r.bottom + 4 + 'px'; }
  };

  function show(el) {
    const k = fieldKey(el);
    const q = el.tagName === 'INPUT' ? el.value.trim() : '';
    const list = (db[k] || []).filter((v) => v !== el.value.trim() && (!q || v.includes(q)));
    if (!list.length) return hide();
    if (!pop) { pop = document.createElement('div'); pop.className = 'ih-pop'; document.body.appendChild(pop); }
    cur = el;
    pop.innerHTML = `<div class="ih-h">最近輸入</div>` + list.map((v) => `
      <div class="ih-row"><button type="button" class="ih-v" data-v="${XY.esc(v)}">${XY.esc(v.length > 80 ? v.slice(0, 80) + '…' : v)}</button>
      <button type="button" class="ih-x" data-x="${XY.esc(v)}" aria-label="刪除這筆">×</button></div>`).join('');
    place();
  }

  document.addEventListener('focusin', (e) => { if (eligible(e.target)) show(e.target); else hide(); });
  document.addEventListener('input', (e) => { if (e.target === cur || (eligible(e.target) && e.target.tagName === 'INPUT')) show(e.target); });
  document.addEventListener('change', (e) => remember(e.target), true);
  document.addEventListener('focusout', (e) => {
    remember(e.target);
    setTimeout(() => { if (cur && document.activeElement !== cur) hide(); }, 150);
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', place, true);
  window.addEventListener('resize', place);
  window.addEventListener('hashchange', hide);

  // 用 pointerdown 並阻止預設，點清單時欄位不會失焦
  document.addEventListener('pointerdown', (e) => {
    if (!pop || !pop.contains(e.target)) return;
    e.preventDefault();
    const el = cur;
    const pick = e.target.closest('[data-v]');
    const del = e.target.closest('[data-x]');
    if (pick && el) {
      el.value = pick.dataset.v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      hide();
      el.focus();
    } else if (del && el) {
      const k = fieldKey(el);
      db[k] = (db[k] || []).filter((x) => x !== del.dataset.x);
      persist();
      show(el);
    }
  });

  XY.inputHistory = { get: (k) => db[k] || [], clear: () => { db = {}; persist(); } };
})();
