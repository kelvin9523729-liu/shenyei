/* 可縮放、拖曳的圖面檢視器（滑鼠滾輪、雙指縮放、拖曳平移） */
(function () {
  'use strict';
  const XY = window.XY;

  XY.createViewer = (host, { onTap } = {}) => {
    host.classList.add('viewer');
    host.innerHTML = '<div class="v-stage"></div>';
    const stage = host.firstElementChild;
    const v = { s: 1, x: 0, y: 0, w: 0, h: 0, min: 0.1, max: 8 };
    const pts = new Map();
    let moved = 0, pinch = null, last = null, downTarget = null;

    const apply = () => {
      stage.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.s})`;
      host.style.setProperty('--inv', 1 / v.s);
    };
    const zoomAt = (k, cx, cy) => {
      const ns = Math.min(v.max, Math.max(v.min, v.s * k));
      k = ns / v.s;
      v.x = cx - (cx - v.x) * k;
      v.y = cy - (cy - v.y) * k;
      v.s = ns;
      apply();
    };
    const local = (e) => { const r = host.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

    host.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = local(e);
      zoomAt(Math.exp(-e.deltaY * 0.0015), p.x, p.y);
    }, { passive: false });

    host.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.v-ui')) return;
      downTarget = e.target; // 擷取指標後 pointerup 的 target 會變成 host，所以先記下
      try { host.setPointerCapture(e.pointerId); } catch (err) { /* 部分裝置不支援，略過 */ }
      pts.set(e.pointerId, local(e));
      moved = 0;
      last = local(e);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: v.s };
      }
    });
    host.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const p = local(e);
      pts.set(e.pointerId, p);
      if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        zoomAt((pinch.s * d) / pinch.d / v.s, (a.x + b.x) / 2, (a.y + b.y) / 2);
        moved = 99;
        return;
      }
      const dx = p.x - last.x, dy = p.y - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      last = p;
      // 有自訂拖曳（例如疊圖移動上層）時交給它處理，位移換算成圖面座標
      if (v.drag) return v.drag(dx / v.s, dy / v.s);
      v.x += dx;
      v.y += dy;
      apply();
    });
    const up = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (pts.size === 0 && moved < 6 && onTap) {
        const p = local(e);
        onTap({ x: (p.x - v.x) / v.s / v.w, y: (p.y - v.y) / v.s / v.h, target: downTarget || e.target });
      }
      if (pts.size === 1) last = [...pts.values()][0];
    };
    host.addEventListener('pointerup', up);
    host.addEventListener('pointercancel', up);

    v.stage = stage;
    v.setSize = (w, h) => { v.w = w; v.h = h; stage.style.width = w + 'px'; stage.style.height = h + 'px'; };
    v.fit = () => {
      const r = host.getBoundingClientRect();
      if (!v.w) return;
      v.s = Math.min(r.width / v.w, r.height / v.h) * 0.96;
      v.min = v.s * 0.5;
      v.x = (r.width - v.w * v.s) / 2;
      v.y = (r.height - v.h * v.s) / 2;
      apply();
    };
    v.zoom = (k) => { const r = host.getBoundingClientRect(); zoomAt(k, r.width / 2, r.height / 2); };
    v.apply = apply;
    return v;
  };

  XY.loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
})();
