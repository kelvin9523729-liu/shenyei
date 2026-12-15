/* 疊圖比對：一張底圖＋最多 4 張疊圖（結構、機電、消防…），各自顯示／深淺／顏色／對位，可輸出成圖檔 */
(function () {
  'use strict';
  const XY = window.XY;
  const esc = XY.esc;

  const MAX_LAYERS = 4;
  const TINTS = {
    red: { rgb: [229, 57, 53], label: '紅' },
    blue: { rgb: [37, 99, 235], label: '藍' },
    green: { rgb: [22, 163, 74], label: '綠' },
    orange: { rgb: [234, 120, 12], label: '橘' },
    purple: { rgb: [124, 58, 237], label: '紫' },
    none: { rgb: null, label: '原色' },
  };
  const NEXT_TINT = ['red', 'blue', 'green', 'orange'];
  const tintCss = (k) => (TINTS[k] && TINTS[k].rgb ? `rgb(${TINTS[k].rgb})` : '#334155');

  /* 把疊圖轉成「透明底＋單色線條」，疊起來最清楚 */
  function tintCanvas(img, tint) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const rgb = TINTS[tint] ? TINTS[tint].rgb : null;
    const d = g.getImageData(0, 0, c.width, c.height);
    const a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const L = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
      const alpha = Math.max(0, Math.min(255, (255 - L) * 1.35));
      if (rgb) { a[i] = rgb[0]; a[i + 1] = rgb[1]; a[i + 2] = rgb[2]; }
      a[i + 3] = alpha;
    }
    g.putImageData(d, 0, 0);
    return c;
  }

  /* 舊版資料（一張上層）轉成多圖層格式 */
  function migrate(s) {
    if (s.layers) return s;
    s.layers = s.topId ? [{
      id: XY.uid(), imageId: s.topId, name: s.topName || '疊圖', tint: s.tint || 'red', opacity: s.opacity ?? 0.85, visible: true,
      tx: s.tx || 0, ty: s.ty || 0, scale: s.scale || 1, rot90: s.rot90 || 0, fine: s.fine || 0,
    }] : [];
    s.baseOpacity = s.baseOpacity ?? 1;
    ['topId', 'topName', 'tint', 'opacity', 'tx', 'ty', 'scale', 'rot90', 'fine'].forEach((k) => delete s[k]);
    return s;
  }

  async function addLayer(s, baseImg) {
    if (s.layers.length >= MAX_LAYERS) { XY.toast(`最多疊 ${MAX_LAYERS} 張`, 'warn'); return null; }
    const url = await XY.importDrawing();
    if (!url) return null;
    const name = await XY.askName('疊圖名稱', '例如：水電圖、結構圖', XY.lastFileName || '');
    if (name === null) return null;
    const imageId = XY.uid();
    await XY.store.putBlob(imageId, url, 'plan');
    const img = await XY.loadImage(url);
    const used = s.layers.map((l) => l.tint);
    const L = {
      id: XY.uid(), imageId, name: name || '疊圖', tint: NEXT_TINT.find((t) => !used.includes(t)) || 'purple', opacity: 0.85, visible: true,
      tx: 0, ty: 0, rot90: 0, fine: 0, scale: +(baseImg.naturalWidth / img.naturalWidth).toFixed(4), // 依寬度自動對比例
    };
    s.layers.push(L);
    await XY.store.flush();
    return L;
  }

  /* ---------- 清單 ---------- */
  async function listPage(app) {
    if (!(await XY.requireSite())) return;
    const sets = XY.store.bySite('overlays').map(migrate);
    const thumbs = await Promise.all(sets.map((s) => XY.store.getBlob(s.baseId)));
    app.innerHTML = `
      ${XY.pageHeader('疊圖比對')}
      <div class="page">
        <p class="lead">以建築圖為底，最多再疊 4 張結構、機電、消防圖，各自換色、調深淺、微調位置，找出管線、設備與梁柱的衝突。</p>
        ${sets.length ? `
          ${XY.fileTypesHTML('drawing')}
          <div class="toolbar"><span class="muted">${sets.length} 組疊圖</span><button class="btn primary sm" id="add">${XY.icon('plus')}新增疊圖</button></div>
          <div class="plan-grid">${sets.map((s, i) => `
            <a class="plan-card" href="#/overlay/${s.id}">
              <span class="plan-thumb"><img src="${thumbs[i] || ''}" alt=""><i class="layer-badge">${XY.icon('layers')}</i></span>
              <span class="plan-info"><b>${esc(s.name)}</b>
                <small>${esc(s.baseName)}${s.layers.length ? ' ＋ ' + s.layers.map((l) => `<i class="tdot" style="background:${tintCss(l.tint)}"></i>${esc(l.name)}`).join('、') : '（尚未疊圖）'}</small></span>
            </a>`).join('')}</div>` : `
          <div class="empty-state big">${XY.icon('layers')}<p>還沒有疊圖</p>
            <small>先選底圖（例如建築平面圖），進去後按「加一張圖」疊上結構、水電、消防圖。疊圖會自動轉成彩色線條，拖曳即可對位。</small>
            ${XY.fileTypesHTML('drawing')}
            <button class="btn primary" id="add">${XY.icon('plus')}新增第一組疊圖</button></div>`}
      </div>`;
    app.querySelector('#add').onclick = async () => {
      XY.toast('選擇底圖（例如建築平面圖）');
      const base = await XY.importDrawing();
      if (!base) return;
      const baseFile = XY.lastFileName || '';
      const res = await XY.modal({
        title: '新增疊圖',
        body: `<label class="field"><span>名稱（通常是樓層）</span><input id="o-n" placeholder="例如：B2F"></label>
          <label class="field"><span>底圖名稱</span><input id="o-b" value="${esc(baseFile || '建築圖')}"></label>`,
        actions: [{ label: '取消', value: null }, { label: '建立', onClick: (w) => ({ n: w.querySelector('#o-n').value.trim(), b: w.querySelector('#o-b').value.trim() }) }],
      });
      if (!res) return;
      const baseId = XY.uid();
      await XY.store.putBlob(baseId, base, 'plan');
      const s = { id: XY.uid(), siteId: XY.state.currentSiteId, name: res.n || '未命名疊圖', baseName: res.b || '底圖', baseId, baseOpacity: 1, layers: [] };
      XY.state.overlays.push(s);
      await XY.store.flush();
      XY.go('#/overlay/' + s.id);
    };
  }

  /* ---------- 疊圖頁 ---------- */
  async function setPage(app, s) {
    migrate(s);
    let adjustId = null; // 目前展開「調整」的圖層
    let dragLayer = false; // true＝拖曳移動該圖層；false＝拖曳平移畫面

    app.innerHTML = `
      ${XY.pageHeader('疊圖比對', { back: '#/overlay' })}
      <div class="page plan-page">
        <div class="ov-head">
          <div class="ov-title"><h2>${esc(s.name)}</h2><small>${esc(s.baseName)}</small></div>
          <button class="btn primary sm" id="export">${XY.icon('download')}輸出</button>
          <button class="btn danger-ghost sm" id="del">刪除</button>
        </div>
        <div class="card ov-layers" id="layers"></div>
        <div class="viewer-wrap tall">
          <div id="vw"></div>
          <div class="v-ui v-tools">
            <button class="icon-btn" data-z="1.3" aria-label="放大">${XY.icon('zoomIn')}</button>
            <button class="icon-btn" data-z="0.77" aria-label="縮小">${XY.icon('zoomOut')}</button>
            <button class="icon-btn" id="fit" aria-label="全圖">${XY.icon('fit')}</button>
          </div>
          <div class="v-ui mode-tip" id="tip"></div>
        </div>
      </div>`;

    const $ = (q) => app.querySelector(q);
    const baseUrl = await XY.store.getBlob(s.baseId);
    const bi = await XY.loadImage(baseUrl);
    const imgs = new Map(); // 圖層 id → 原圖
    const tinted = new Map(); // 圖層 id → { tint, url, canvas }
    await Promise.all(s.layers.map(async (L) => imgs.set(L.id, await XY.loadImage(await XY.store.getBlob(L.imageId)))));

    const viewer = XY.createViewer($('#vw'));
    viewer.setSize(bi.naturalWidth, bi.naturalHeight);
    requestAnimationFrame(() => viewer.fit());

    const tintOf = (L) => {
      let t = tinted.get(L.id);
      if (!t || t.tint !== L.tint) {
        const canvas = tintCanvas(imgs.get(L.id), L.tint);
        t = { tint: L.tint, canvas, url: canvas.toDataURL('image/png') };
        tinted.set(L.id, t);
      }
      return t;
    };
    const tf = (L) => `translate(${L.tx}px,${L.ty}px) rotate(${L.rot90 * 90 + L.fine}deg) scale(${L.scale})`;

    function drawStage() {
      viewer.stage.innerHTML = `<img class="v-img base" src="${baseUrl}" draggable="false" alt="" style="opacity:${s.baseOpacity}">` +
        s.layers.map((L) => {
          const im = imgs.get(L.id);
          return `<img class="v-img top" data-l="${L.id}" src="${tintOf(L).url}" draggable="false" alt=""
            style="width:${im.naturalWidth}px;height:${im.naturalHeight}px;opacity:${L.visible ? L.opacity : 0};transform:${tf(L)}">`;
        }).join('');
    }
    const updLayer = (L) => {
      const el = viewer.stage.querySelector(`[data-l="${L.id}"]`);
      if (!el) return;
      el.style.opacity = L.visible ? L.opacity : 0;
      el.style.transform = tf(L);
      XY.store.save();
    };

    function drawPanel() {
      const adj = s.layers.find((L) => L.id === adjustId);
      $('#layers').innerHTML = `
        ${s.layers.slice().reverse().map((L) => `
          <div class="ly-row ${L.id === adjustId ? 'adj' : ''}" data-id="${L.id}">
            <label class="ly-check"><input type="checkbox" ${L.visible ? 'checked' : ''} data-vis aria-label="顯示 ${esc(L.name)}"><i style="background:${tintCss(L.tint)}"></i></label>
            <span class="ly-name" title="${esc(L.name)}">${esc(L.name)}</span>
            <input type="range" min="0.05" max="1" step="0.05" value="${L.opacity}" data-op aria-label="${esc(L.name)} 深淺">
            <button class="btn ghost sm" data-adj>${XY.icon('edit')}${L.id === adjustId ? '完成' : '調整'}</button>
          </div>`).join('')}
        <div class="ly-row base">
          <span class="ly-check"><i style="background:#141b3d"></i></span>
          <span class="ly-name" title="${esc(s.baseName)}"><b>底圖</b>｜${esc(s.baseName)}</span>
          <input type="range" min="0.1" max="1" step="0.05" value="${s.baseOpacity}" id="base-op" aria-label="底圖深淺">
          <button class="btn ghost sm add-ly" id="add-ly" ${s.layers.length >= MAX_LAYERS ? 'disabled' : ''}>${XY.icon('plus')}加一張圖</button>
        </div>
        <p class="ly-hint">勾選＝顯示，拉桿＝深淺；按「調整」可換顏色、微調位置。最多疊 ${MAX_LAYERS} 張（結構、機電、消防…），目前 ${s.layers.length} 張</p>
        ${adj ? adjustPanel(adj) : ''}`;
      bindPanel(adj);
    }

    function adjustPanel(L) {
      return `
        <div class="adj-panel">
          <div class="adj-h"><i style="background:${tintCss(L.tint)}"></i><b>調整：${esc(L.name)}</b></div>
          <div class="seg sm">
            <button data-mode="layer" class="${dragLayer ? 'on' : ''}">${XY.icon('hand')}拖曳移動此圖</button>
            <button data-mode="pan" class="${dragLayer ? '' : 'on'}">${XY.icon('fit')}拖曳平移畫面</button>
          </div>
          <div class="ctrl-row"><span class="ctrl-label">線條顏色</span>
            <div class="swatches">${Object.keys(TINTS).map((k) => `<button class="sw sw-${k} ${L.tint === k ? 'on' : ''}" data-tint="${k}" aria-label="${TINTS[k].label}"></button>`).join('')}</div></div>
          <label class="slider"><span>比例</span><input type="range" id="a-sc" min="0.25" max="4" step="0.001" value="${L.scale}"><output>${L.scale.toFixed(3)}×</output></label>
          <label class="slider"><span>微調旋轉</span><input type="range" id="a-rt" min="-10" max="10" step="0.1" value="${L.fine}"><output>${L.fine.toFixed(1)}°</output></label>
          <div class="ctrl-row"><span class="ctrl-label">微調位置</span>
            <div class="nudge">
              <button class="icon-btn" data-n="0,-1" aria-label="上移">↑</button><button class="icon-btn" data-n="0,1" aria-label="下移">↓</button>
              <button class="icon-btn" data-n="-1,0" aria-label="左移">←</button><button class="icon-btn" data-n="1,0" aria-label="右移">→</button>
              <button class="icon-btn" id="a-r90" aria-label="旋轉 90 度">${XY.icon('rotate')}</button>
              <button class="btn ghost sm" id="a-reset">重設</button>
            </div></div>
          <div class="ctrl-row adj-foot">
            <button class="btn ghost sm" id="a-rename">${XY.icon('edit')}改名</button>
            <button class="btn danger-ghost sm" id="a-del">${XY.icon('trash')}移除此圖</button>
          </div>
        </div>`;
    }

    function setDrag() {
      const L = s.layers.find((x) => x.id === adjustId);
      viewer.drag = L && dragLayer ? (dx, dy) => { L.tx += dx; L.ty += dy; updLayer(L); } : null;
      const tip = $('#tip');
      tip.textContent = L && dragLayer ? `拖曳畫面＝移動「${L.name}」` : '';
      tip.classList.toggle('show', !!(L && dragLayer));
    }

    function bindPanel(adj) {
      const box = $('#layers');
      box.querySelectorAll('.ly-row[data-id]').forEach((row) => {
        const L = s.layers.find((x) => x.id === row.dataset.id);
        row.querySelector('[data-vis]').onchange = (e) => { L.visible = e.target.checked; updLayer(L); };
        row.querySelector('[data-op]').oninput = (e) => { L.opacity = +e.target.value; if (!L.visible) { L.visible = true; row.querySelector('[data-vis]').checked = true; } updLayer(L); };
        row.querySelector('[data-adj]').onclick = () => { adjustId = adjustId === L.id ? null : L.id; dragLayer = !!adjustId; drawPanel(); setDrag(); };
      });
      $('#base-op').oninput = (e) => { s.baseOpacity = +e.target.value; viewer.stage.querySelector('.base').style.opacity = s.baseOpacity; XY.store.save(); };
      $('#add-ly').onclick = async () => {
        const L = await addLayer(s, bi);
        if (!L) return;
        imgs.set(L.id, await XY.loadImage(await XY.store.getBlob(L.imageId)));
        drawStage();
        adjustId = L.id; dragLayer = true;
        drawPanel(); setDrag();
        XY.toast('已加入，拖曳畫面即可對位', 'ok');
      };
      if (!adj) return;
      const L = adj;
      box.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { dragLayer = b.dataset.mode === 'layer'; drawPanel(); setDrag(); }));
      box.querySelectorAll('[data-tint]').forEach((b) => (b.onclick = () => {
        L.tint = b.dataset.tint;
        const el = viewer.stage.querySelector(`[data-l="${L.id}"]`);
        if (el) el.src = tintOf(L).url;
        XY.store.save(); drawPanel();
      }));
      const sc = $('#a-sc'), rt = $('#a-rt');
      sc.oninput = () => { L.scale = +sc.value; sc.nextElementSibling.textContent = L.scale.toFixed(3) + '×'; updLayer(L); };
      rt.oninput = () => { L.fine = +rt.value; rt.nextElementSibling.textContent = L.fine.toFixed(1) + '°'; updLayer(L); };
      box.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => {
        const [x, y] = b.dataset.n.split(',').map(Number);
        const step = 2 / viewer.s; // 每次約 2 個螢幕像素
        L.tx += x * step; L.ty += y * step; updLayer(L);
      }));
      $('#a-r90').onclick = () => { L.rot90 = (L.rot90 + 1) % 4; updLayer(L); };
      $('#a-reset').onclick = () => {
        Object.assign(L, { tx: 0, ty: 0, fine: 0, rot90: 0, scale: +(bi.naturalWidth / imgs.get(L.id).naturalWidth).toFixed(4) });
        updLayer(L); drawPanel();
      };
      $('#a-rename').onclick = async () => {
        const n = await XY.askName('疊圖名稱', '', L.name);
        if (n) { L.name = n; XY.store.save(); drawPanel(); }
      };
      $('#a-del').onclick = async () => {
        if (!(await XY.confirm(`移除疊圖「${L.name}」？`, '移除', true))) return;
        s.layers = s.layers.filter((x) => x !== L);
        XY.store.delBlob(L.imageId);
        adjustId = null; dragLayer = false;
        XY.store.save(); drawStage(); drawPanel(); setDrag();
      };
    }

    drawStage();
    drawPanel();
    setDrag();
    app.querySelectorAll('[data-z]').forEach((b) => (b.onclick = () => viewer.zoom(+b.dataset.z)));
    $('#fit').onclick = () => viewer.fit();

    /* 輸出：依目前顯示狀態合成一張 PNG */
    $('#export').onclick = async () => {
      XY.toast('輸出中…');
      const k = Math.min(1, 4000 / Math.max(bi.naturalWidth, bi.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(bi.naturalWidth * k);
      c.height = Math.round(bi.naturalHeight * k);
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.scale(k, k);
      g.globalAlpha = s.baseOpacity;
      g.drawImage(bi, 0, 0);
      s.layers.forEach((L) => {
        if (!L.visible) return;
        g.save();
        g.globalAlpha = L.opacity;
        g.translate(L.tx, L.ty);
        g.rotate(((L.rot90 * 90 + L.fine) * Math.PI) / 180);
        g.scale(L.scale, L.scale);
        g.drawImage(tintOf(L).canvas, 0, 0);
        g.restore();
      });
      // 圖例
      g.setTransform(1, 0, 0, 1, 0, 0);
      const vis = s.layers.filter((L) => L.visible);
      const fs = Math.max(14, Math.round(c.width / 90));
      g.font = `bold ${fs}px "Noto Sans TC","Microsoft JhengHei",sans-serif`;
      const lines = [`${s.name}｜底圖：${s.baseName}`, ...vis.map((L) => L.name)];
      const w = Math.max(...lines.map((t) => g.measureText(t).width)) + fs * 2.6;
      const h = lines.length * fs * 1.6 + fs * 0.8;
      g.globalAlpha = 0.92; g.fillStyle = '#fff'; g.fillRect(fs, fs, w, h);
      g.globalAlpha = 1; g.strokeStyle = '#141b3d'; g.lineWidth = 1; g.strokeRect(fs, fs, w, h);
      lines.forEach((t, i) => {
        const y = fs * 1.4 + i * fs * 1.6 + fs * 0.4;
        if (i) { g.fillStyle = tintCss(vis[i - 1].tint); g.fillRect(fs * 1.5, y - fs * 0.45, fs * 1.1, fs * 0.3); }
        g.fillStyle = '#141b3d';
        g.fillText(t, i ? fs * 3 : fs * 1.5, y);
      });
      const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
      const name = `疊圖_${s.name}_${XY.today()}.png`;
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      XY.toast('已輸出圖檔', 'ok');
    };

    $('#del').onclick = async () => {
      if (!(await XY.confirm(`刪除疊圖「${s.name}」與其中 ${s.layers.length} 張疊圖？`, '刪除', true))) return;
      XY.state.overlays = XY.state.overlays.filter((x) => x !== s);
      XY.store.delBlob(s.baseId);
      s.layers.forEach((L) => XY.store.delBlob(L.imageId));
      XY.store.save();
      XY.go('#/overlay');
    };
  }

  XY.route('overlay', async (app, [id]) => {
    if (!id) return listPage(app);
    const s = XY.state.overlays.find((x) => x.id === id);
    if (!s) return XY.go('#/overlay');
    setPage(app, s);
  });
})();
