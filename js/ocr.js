/* 掃描文字（OCR）：拍照或選照片 → 辨識繁中＋英數 → 可修改確認 → 填入欄位
   使用 tesseract.js（需連網；第一次會下載約 10 MB 的辨識資料，之後瀏覽器會快取）
   自動在所有「多行文字欄」與自主檢查「實測值」旁加上「掃描文字」鈕 */
(function () {
  'use strict';
  const XY = window.XY;
  const LIB = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  let libP = null, workerP = null, progress = null;

  const loadLib = () => libP || (libP = new Promise((res, rej) => {
    if (window.Tesseract) return res();
    const s = document.createElement('script');
    s.src = LIB;
    s.onload = res;
    s.onerror = () => { libP = null; rej(new Error('無法載入辨識元件，請確認網路連線')); };
    document.head.appendChild(s);
  }));

  // 只建立一次辨識器，之後重複使用（第二次起很快）
  const getWorker = () => workerP || (workerP = (async () => {
    await loadLib();
    return Tesseract.createWorker(['chi_tra', 'eng'], 1, { logger: (m) => progress && progress(m) });
  })().catch((e) => { workerP = null; throw e; }));

  /* 圖片前處理：縮到長邊 2000，轉灰階提高對比，辨識比較準 */
  async function prep(url) {
    const img = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error('照片讀取失敗')); i.src = url; });
    const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  // 中文字之間的空白拿掉（OCR 常把每個字隔開），保留英數之間的空白
  const tidy = (t) => t
    .replace(/([　-鿿＀-￯])[ \t]+(?=[　-鿿＀-￯])/g, '$1')
    // 中文旁的半形標點改全形
    .replace(/\s*,\s*(?=[一-鿿])/g, '，').replace(/([一-鿿])\s*:\s*/g, '$1：').replace(/([一-鿿])\s*;\s*/g, '$1；')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

  /* 主流程：回傳辨識後（使用者確認過）的文字，取消回傳 null */
  XY.scanText = async (anchor, { single = false } = {}) => {
    if (!navigator.onLine) { XY.toast('掃描文字需要連網，目前離線中', 'warn'); return null; }
    const v = await XY.sourceMenu([
      { v: 'scan', icon: 'scanDoc', label: '掃描文件', sub: '先拉正去陰影再辨識，最準' },
      { v: 'camera', icon: 'camera', label: '拍照' },
      { v: 'photo', icon: 'image', label: '選擇照片' },
      { note: '可上傳：' + XY.FILE_TYPES.photo },
    ], anchor);
    if (!v) return null;
    let url = null;
    if (v === 'scan') url = await XY.scanDrawing();
    else {
      const [f] = await XY.pickFile('image/*', false, v === 'camera');
      if (f) url = await XY.fileToDataUrl(f, 2400, 0.9);
    }
    if (!url) return null;

    // 進度視窗
    const box = document.createElement('div');
    box.className = 'ocr-busy';
    box.innerHTML = `<div class="ocr-card"><b>辨識文字中…</b><small>準備中</small><div class="ocr-bar"><i></i></div></div>`;
    document.body.appendChild(box);
    const label = box.querySelector('small'), bar = box.querySelector('.ocr-bar i');
    const NAMES = { 'loading tesseract core': '載入辨識元件', 'initializing tesseract': '初始化', 'loading language traineddata': '下載中文辨識資料（第一次較久）', 'initializing api': '準備辨識', 'recognizing text': '辨識中' };
    progress = (m) => { label.textContent = (NAMES[m.status] || m.status) + (m.progress ? ` ${Math.round(m.progress * 100)}%` : ''); bar.style.width = Math.round((m.progress || 0) * 100) + '%'; };
    let text = '';
    try {
      const w = await getWorker();
      const { data } = await w.recognize(await prep(url));
      text = tidy(data.text || '');
    } catch (e) {
      box.remove(); progress = null;
      XY.toast(e.message || '辨識失敗', 'bad');
      return null;
    }
    box.remove(); progress = null;
    if (!text) { XY.toast('照片中沒有辨識到文字，請拍近一點、光線充足再試', 'warn'); return null; }

    // 確認／修改
    const res = await XY.modal({
      title: '辨識結果',
      wide: true,
      body: `<p class="muted" style="margin:0 0 8px;font-size:.82rem">請確認文字，可直接修改後再填入。</p>
        <div class="ocr-res"><img src="${url}" alt="原圖"><textarea id="ocr-t" rows="${single ? 3 : 10}">${XY.esc(single ? text.replace(/\s*\n\s*/g, ' ') : text)}</textarea></div>`,
      actions: [{ label: '取消', value: null }, { label: '附加到後面', cls: 'ghost', onClick: (w) => ({ mode: 'append', t: w.querySelector('#ocr-t').value }) }, { label: '取代原內容', onClick: (w) => ({ mode: 'replace', t: w.querySelector('#ocr-t').value }) }],
    });
    return res;
  };

  /* 把結果填進欄位，並觸發 input/change 讓頁面存檔 */
  async function fill(el, btn) {
    const single = el.tagName === 'INPUT';
    const r = await XY.scanText(btn, { single });
    if (!r) return;
    const t = r.t.trim();
    if (r.mode === 'replace' || !el.value.trim()) el.value = t;
    else el.value = el.value.replace(/\s+$/, '') + (single ? ' ' : '\n') + t;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    XY.toast('已填入', 'ok');
  }

  /* 自動加「掃描文字」鈕 */
  const btnHTML = () => `${XY.icon('scanText')}<span>掃描文字</span>`;
  function decorate(root) {
    root.querySelectorAll('label.field > textarea:not([data-ocr])').forEach((ta) => {
      ta.dataset.ocr = '1';
      const span = ta.parentElement.querySelector(':scope > span');
      if (!span) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ocr-btn';
      b.innerHTML = btnHTML();
      b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fill(ta, b); };
      span.classList.add('has-ocr');
      span.appendChild(b);
    });
    root.querySelectorAll('input.pt-measure:not([data-ocr])').forEach((inp) => {
      inp.dataset.ocr = '1';
      const tools = inp.parentElement.querySelector('.pt-tools');
      if (!tools) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ghost sm';
      b.innerHTML = btnHTML();
      b.onclick = () => fill(inp, b);
      tools.appendChild(b);
    });
  }
  new MutationObserver(() => decorate(document.body)).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => decorate(document.body));

  XY.ocr = { tidy, getWorker };
})();
