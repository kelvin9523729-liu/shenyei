/* 手機掃描：用相機拍紙本圖面 → 自動抓四個角（可手動拖曳調整）→ 透視校正拉正 → 去陰影變清晰
   XY.scanDrawing() 回傳 dataURL（取消時回傳 null），全程在手機本機運算，離線可用 */
(function () {
  'use strict';
  const XY = window.XY;
  const MAX_OUT = 2600; // 校正後長邊上限（像素）

  /* ---------- 數學：單應性矩陣（四點對四點） ---------- */
  function solve(A, b) { // 高斯消去
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let m = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
      [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
      for (let r = i + 1; r < n; r++) {
        const f = A[r][i] / A[i][i];
        for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
        b[r] -= f * b[i];
      }
    }
    const x = new Array(n);
    for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; }
    return x;
  }
  // 求把 src 四點映到 dst 四點的矩陣
  function homography(src, dst) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = dst[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    const h = solve(A, b);
    return [...h, 1];
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  /* 透視校正：把四邊形 quad（左上、右上、右下、左下）拉成矩形 */
  function warp(img, quad) {
    let W = Math.max(dist(quad[0], quad[1]), dist(quad[3], quad[2]));
    let H = Math.max(dist(quad[0], quad[3]), dist(quad[1], quad[2]));
    const k = Math.min(1, MAX_OUT / Math.max(W, H));
    W = Math.round(W * k); H = Math.round(H * k);
    const sc = document.createElement('canvas');
    sc.width = img.naturalWidth; sc.height = img.naturalHeight;
    const sg = sc.getContext('2d');
    sg.drawImage(img, 0, 0);
    const src = sg.getImageData(0, 0, sc.width, sc.height).data, sw = sc.width, sh = sc.height;
    const m = homography([[0, 0], [W, 0], [W, H], [0, H]], quad); // 輸出座標 → 原圖座標
    const oc = document.createElement('canvas');
    oc.width = W; oc.height = H;
    const og = oc.getContext('2d');
    const out = og.createImageData(W, H), o = out.data;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const d = m[6] * x + m[7] * y + 1;
        const fx = (m[0] * x + m[1] * y + m[2]) / d, fy = (m[3] * x + m[4] * y + m[5]) / d;
        const x0 = Math.max(0, Math.min(sw - 2, fx | 0)), y0 = Math.max(0, Math.min(sh - 2, fy | 0));
        const ax = Math.min(1, Math.max(0, fx - x0)), ay = Math.min(1, Math.max(0, fy - y0));
        const i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4;
        const p = (y * W + x) * 4;
        for (let c = 0; c < 3; c++) {
          const top = src[i00 + c] + (src[i10 + c] - src[i00 + c]) * ax;
          const bot = src[i01 + c] + (src[i11 + c] - src[i01 + c]) * ax;
          o[p + c] = top + (bot - top) * ay;
        }
        o[p + 3] = 255;
      }
    }
    og.putImageData(out, 0, 0);
    return oc;
  }

  /* 去陰影：用大範圍平均亮度當「紙張底色」，把每個像素除以底色 → 光線不均也能變白底 */
  function enhance(canvas, mode) {
    const W = canvas.width, H = canvas.height;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.drawImage(canvas, 0, 0);
    if (mode === 'color') return c;
    const im = g.getImageData(0, 0, W, H), a = im.data;
    const gray = new Float32Array(W * H);
    for (let i = 0, p = 0; i < gray.length; i++, p += 4) gray[i] = 0.299 * a[p] + 0.587 * a[p + 1] + 0.114 * a[p + 2];
    // 積分圖做快速區域平均
    const S = new Float64Array((W + 1) * (H + 1));
    for (let y = 1; y <= H; y++) {
      let row = 0;
      for (let x = 1; x <= W; x++) { row += gray[(y - 1) * W + x - 1]; S[y * (W + 1) + x] = S[(y - 1) * (W + 1) + x] + row; }
    }
    const r = Math.max(8, Math.round(Math.max(W, H) / 32));
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
      for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1);
        const sum = S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0];
        const mean = sum / ((x1 - x0) * (y1 - y0)) || 1;
        const v = gray[y * W + x];
        let out;
        if (mode === 'bw') out = v < mean * 0.86 ? 0 : 255; // 比周圍暗 14% 以上視為線條
        else { const n = Math.min(1, v / mean); out = 255 * Math.pow(n, 2.2); } // 灰階：底色拉白、線條加深
        const p = (y * W + x) * 4;
        a[p] = a[p + 1] = a[p + 2] = out;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  const rotate90 = (canvas) => {
    const c = document.createElement('canvas');
    c.width = canvas.height; c.height = canvas.width;
    const g = c.getContext('2d');
    g.translate(c.width, 0); g.rotate(Math.PI / 2);
    g.drawImage(canvas, 0, 0);
    return c;
  };

  /* 自動找紙張四角：縮小 → Otsu 分出亮區（紙）→ 取四個極端點 */
  function autoCorners(img) {
    const k = 240 / Math.max(img.naturalWidth, img.naturalHeight);
    const w = Math.max(2, Math.round(img.naturalWidth * k)), h = Math.max(2, Math.round(img.naturalHeight * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    const gray = new Uint8Array(w * h), hist = new Array(256).fill(0);
    for (let i = 0; i < w * h; i++) { const v = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) | 0; gray[i] = v; hist[v]++; }
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sB = 0, wB = 0, best = 0, th = 128;
    for (let t = 0; t < 256; t++) {
      wB += hist[t]; if (!wB) continue;
      const wF = w * h - wB; if (!wF) break;
      sB += t * hist[t];
      const mB = sB / wB, mF = (sum - sB) / wF, between = wB * wF * (mB - mF) ** 2;
      if (between > best) { best = between; th = t; }
    }
    let tl = null, tr = null, br = null, bl = null, n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (gray[y * w + x] <= th) continue;
      n++;
      if (!tl || x + y < tl[0] + tl[1]) tl = [x, y];
      if (!br || x + y > br[0] + br[1]) br = [x, y];
      if (!tr || x - y > tr[0] - tr[1]) tr = [x, y];
      if (!bl || y - x > bl[1] - bl[0]) bl = [x, y];
    }
    const inset = () => { const mx = img.naturalWidth * 0.06, my = img.naturalHeight * 0.06; return [[mx, my], [img.naturalWidth - mx, my], [img.naturalWidth - mx, img.naturalHeight - my], [mx, img.naturalHeight - my]]; };
    if (!tl || n < w * h * 0.15 || n > w * h * 0.97) return inset();
    const q = [tl, tr, br, bl].map(([x, y]) => [x / k, y / k]);
    // 面積太小（沒抓到紙）就用預設內縮框
    const area = Math.abs((q[0][0] * q[1][1] - q[1][0] * q[0][1]) + (q[1][0] * q[2][1] - q[2][0] * q[1][1]) + (q[2][0] * q[3][1] - q[3][0] * q[2][1]) + (q[3][0] * q[0][1] - q[0][0] * q[3][1])) / 2;
    return area < img.naturalWidth * img.naturalHeight * 0.2 ? inset() : q;
  }

  /* ---------- 介面 ---------- */
  XY.scanDrawing = async (file) => {
    if (!file) {
      [file] = await XY.pickFile('image/*', false, true); // 手機會直接開相機
      if (!file) return null;
    }
    XY.toast('讀取照片中…');
    const url = await XY.fileToDataUrl(file, 3000, 0.92);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('照片讀取失敗')); i.src = url; });
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'scan-wrap';
      document.body.appendChild(wrap);
      let quad = autoCorners(img);
      let warped = null, result = null, mode = 'bw';
      const finish = (v) => { wrap.remove(); window.removeEventListener('resize', fit); resolve(v); };

      /* 第 1 步：調整四角 */
      function stepCorners() {
        wrap.innerHTML = `
          <div class="scan-bar"><button class="btn ghost sm" data-a="cancel">取消</button><b>1／2　拖曳四個角對準圖紙</b><button class="btn primary sm" data-a="next">校正</button></div>
          <div class="scan-stage"><div class="scan-box"><img src="${url}" alt="" draggable="false"><svg class="scan-svg"></svg>
            ${[0, 1, 2, 3].map((i) => `<i class="scan-h" data-i="${i}"></i>`).join('')}</div></div>
          <div class="scan-foot"><button class="btn ghost sm" data-a="auto">自動抓角</button><button class="btn ghost sm" data-a="full">整張</button><button class="btn ghost sm" data-a="retake">重拍</button></div>`;
        const box = wrap.querySelector('.scan-box'), svg = wrap.querySelector('.scan-svg');
        const hs = [...wrap.querySelectorAll('.scan-h')];
        const paint = () => {
          const s = box.clientWidth / img.naturalWidth;
          svg.setAttribute('viewBox', `0 0 ${box.clientWidth} ${box.clientHeight}`);
          svg.innerHTML = `<polygon points="${quad.map(([x, y]) => `${x * s},${y * s}`).join(' ')}"/>`;
          hs.forEach((h, i) => { h.style.left = quad[i][0] * s + 'px'; h.style.top = quad[i][1] * s + 'px'; });
        };
        fitBox = () => {
          const st = wrap.querySelector('.scan-stage');
          const s = Math.min(st.clientWidth / img.naturalWidth, st.clientHeight / img.naturalHeight);
          box.style.width = img.naturalWidth * s + 'px';
          box.style.height = img.naturalHeight * s + 'px';
          paint();
        };
        fitBox();
        hs.forEach((h, i) => {
          h.onpointerdown = (e) => {
            e.preventDefault();
            h.setPointerCapture(e.pointerId);
            h.classList.add('on');
            const move = (ev) => {
              const r = box.getBoundingClientRect(), s = r.width / img.naturalWidth;
              quad[i] = [Math.max(0, Math.min(img.naturalWidth, (ev.clientX - r.left) / s)), Math.max(0, Math.min(img.naturalHeight, (ev.clientY - r.top) / s))];
              paint();
            };
            h.onpointermove = move;
            h.onpointerup = h.onpointercancel = () => { h.onpointermove = null; h.classList.remove('on'); };
          };
        });
        wrap.querySelector('[data-a=auto]').onclick = () => { quad = autoCorners(img); paint(); };
        wrap.querySelector('[data-a=full]').onclick = () => { quad = [[0, 0], [img.naturalWidth, 0], [img.naturalWidth, img.naturalHeight], [0, img.naturalHeight]]; paint(); };
        wrap.querySelector('[data-a=retake]').onclick = async () => { finish(await XY.scanDrawing()); };
        wrap.querySelector('[data-a=cancel]').onclick = () => finish(null);
        wrap.querySelector('[data-a=next]').onclick = () => {
          XY.toast('校正中…');
          setTimeout(() => { warped = warp(img, quad); stepResult(); }, 30);
        };
      }

      /* 第 2 步：選效果、旋轉、使用 */
      function stepResult() {
        const draw = () => {
          result = enhance(warped, mode);
          const host = wrap.querySelector('.scan-out');
          host.innerHTML = '';
          result.className = 'scan-res';
          host.appendChild(result);
          wrap.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
        };
        wrap.innerHTML = `
          <div class="scan-bar"><button class="btn ghost sm" data-a="back">上一步</button><b>2／2　選擇效果</b><button class="btn primary sm" data-a="use">使用這張</button></div>
          <div class="scan-stage scan-out"></div>
          <div class="scan-foot">
            <div class="seg sm"><button data-m="bw">黑白線圖</button><button data-m="gray">灰階增強</button><button data-m="color">原色</button></div>
            <button class="btn ghost sm" data-a="rot">${XY.icon('rotate')}旋轉</button>
          </div>`;
        wrap.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { mode = b.dataset.m; XY.toast('處理中…'); setTimeout(draw, 30); }));
        wrap.querySelector('[data-a=rot]').onclick = () => { warped = rotate90(warped); draw(); };
        wrap.querySelector('[data-a=back]').onclick = () => { fitBox = null; stepCorners(); };
        wrap.querySelector('[data-a=use]').onclick = () => {
          const out = mode === 'bw' ? result.toDataURL('image/png') : result.toDataURL('image/jpeg', 0.9);
          const d = new Date();
          XY.lastFileName = `掃描圖面_${d.getMonth() + 1}${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
          finish(out);
        };
        fitBox = null;
        draw();
      }

      let fitBox = null;
      const fit = () => fitBox && fitBox();
      window.addEventListener('resize', fit);
      stepCorners();
    });
  };

  XY.scan = { warp, enhance, autoCorners, homography }; // 供測試用
})();
