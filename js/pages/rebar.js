/* 鋼筋快查（依混凝土結構設計規範 kgf/cm² 制，標準情況簡算） */
(function () {
  'use strict';
  const XY = window.XY;

  const BARS = [
    ['D10', '#3', 0.953], ['D13', '#4', 1.27], ['D16', '#5', 1.59], ['D19', '#6', 1.91], ['D22', '#7', 2.22],
    ['D25', '#8', 2.54], ['D29', '#9', 2.87], ['D32', '#10', 3.22], ['D36', '#11', 3.58],
  ].map(([n, no, db], i) => ({ n, no, db, i }));
  const FCS = [210, 245, 280, 350, 420];
  const FYS = [['SD280', 2800], ['SD420W', 4200], ['SD490W', 4900]];

  const st = { bar: 3, fc: 280, fy: null, epoxy: 0, light: false, simple: true, hookCover: true };

  const up = Math.ceil;

  function calc(bar, s) {
    const db = bar.db;
    const fy = s.fy || (bar.n === 'D10' ? 2800 : 4200);
    const lam = s.light ? 0.75 : 1;
    const rf = Math.min(Math.sqrt(s.fc), 26.5);
    const psiE = s.epoxy;
    const small = bar.i <= 3; // D19 以下
    const k = s.simple ? (small ? 6.6 : 5.3) : (small ? 4.4 : 3.5);
    // 未套 30 cm 下限的計算值（搭接長度要用這個值 ×1.3，再取 30 cm 下限）
    const rawLd = (psiT) => {
      const te = Math.min(psiT * (psiE || 1), 1.7);
      return (fy * te) / (k * lam * rf) * db;
    };
    const r1 = rawLd(1), r13 = rawLd(1.3);
    const ld = Math.max(30, r1), ldTop = Math.max(30, r13);
    const ldc = Math.max(20, Math.max((0.075 * fy) / (lam * rf), 0.0044 * fy) * db);
    let lsc = Math.max(30, (fy <= 4200 ? 0.0071 * fy : 0.013 * fy - 24) * db);
    if (s.fc < 210) lsc *= 4 / 3;
    const hookMin = Math.max(8 * db, 15);
    const ldh = Math.max(hookMin, ((0.075 * (psiE || 1) * fy) / (lam * rf)) * db * (s.hookCover ? 0.7 : 1));
    const ldhS = Math.max(hookMin, (fy * db) / (17.2 * rf)); // 耐震梁柱接頭
    const bendMain = bar.i <= 5 ? 6 : 8;
    const stirrup = bar.i <= 2;
    return {
      fy, db,
      ld: up(ld), ldTop: up(ldTop), lsB: up(Math.max(30, 1.3 * r1)), lsBTop: up(Math.max(30, 1.3 * r13)),
      lsA: up(ld), lsATop: up(ldTop), ldc: up(ldc), lsc: up(lsc), ldh: up(ldh), ldhS: up(ldhS),
      bendMain, h90: 12 * db, h90H: (12 + bendMain / 2 + 1) * db, h180: Math.max(4 * db, 6.5),
      sBend: stirrup ? 4 : bendMain, s135: Math.max(6 * db, 7.5), s90: (stirrup ? 6 : 12) * db,
    };
  }

  const dbx = (v, db) => `≈ ${Math.round(v / db)} d<sub>b</sub>`;

  function render(app) {
    const bar = BARS[st.bar];
    const r = calc(bar, st);
    const maxL = Math.max(r.lsBTop, 60);
    const barViz = (v, cls) => `<span class="len-viz ${cls}"><i style="width:${Math.min(100, (v / maxL) * 100)}%"></i></span>`;
    const val = (label, v, sub, cls = '') => `
      <div class="res ${cls}"><span class="res-l">${label}</span><span class="res-v"><b>${v}</b><small>cm</small></span>
      <span class="res-db">${dbx(v, r.db)}</span>${barViz(v, cls)}${sub ? `<em>${sub}</em>` : ''}</div>`;

    app.querySelector('#rb-body').innerHTML = `
      <div class="rebar-hero">
        <svg viewBox="0 0 120 120" class="bar-xs" aria-hidden="true">
          <circle cx="60" cy="60" r="${20 + bar.db * 12}" fill="url(#rbg)"/>
          ${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; const R = 20 + bar.db * 12; return `<circle cx="${60 + Math.cos(a) * R}" cy="${60 + Math.sin(a) * R}" r="${2 + bar.db}" fill="#8A96B8"/>`; }).join('')}
          <defs><radialGradient id="rbg" cx=".35" cy=".35"><stop offset="0" stop-color="#C4CCE4"/><stop offset="1" stop-color="#5D6B92"/></radialGradient></defs>
        </svg>
        <div><b>${bar.n}<small>（${bar.no}）</small></b><span>直徑 ${(bar.db * 10).toFixed(1)} mm・f<sub>c</sub>' ${st.fc}・f<sub>y</sub> ${r.fy}</span></div>
      </div>

      <section class="rcard">
        <h3>受拉伸展長度 ℓ<sub>d</sub><small>錨定進柱、梁、牆的直線段長度</small></h3>
        <div class="res-grid">${val('一般', r.ld)}${val('頂層筋', r.ldTop, '', 'top')}</div>
      </section>

      <section class="rcard">
        <h3>受拉搭接長度（乙級）<small>圖說未特別註明時，受拉搭接用乙級 = 1.3 ℓ<sub>d</sub></small></h3>
        <div class="res-grid">${val('一般', r.lsB)}${val('頂層筋', r.lsBTop, '', 'top')}</div>
        <p class="note">甲級搭接：一般 ${r.lsA} cm・頂層 ${r.lsATop} cm（需設計確認：配筋量 ≥ 需要量 2 倍，且同一處搭接 ≤ 50%）</p>
      </section>

      <section class="rcard">
        <h3>受壓<small>柱主筋只受壓時；柱筋一般仍依圖說用受拉乙級搭接</small></h3>
        <div class="res-grid">${val('受壓搭接', r.lsc, '', 'cmp')}${val('受壓伸展', r.ldc, '', 'cmp')}</div>
        <p class="note">「頂層筋」：鋼筋下方一次澆置的混凝土超過 30 cm 的水平筋（例如梁上層筋），長度 ×1.3。</p>
      </section>

      <section class="rcard">
        <h3>彎鉤錨定長度 ℓ<sub>dh</sub><small>從柱面（臨界斷面）量到彎鉤外緣</small></h3>
        <div class="res-grid">${val('一般', r.ldh, '', 'hook')}${val('耐震接頭', r.ldhS, '', 'hook')}</div>
        <label class="check"><input type="checkbox" id="hc" ${st.hookCover ? 'checked' : ''}><span>側面保護層 ≥ 6.5 cm、90° 彎鉤延伸段保護層 ≥ 5 cm（×0.7）</span></label>
      </section>

      <section class="rcard">
        <h3>彎鉤尺寸</h3>
        <div class="hooks">
          ${hookSVG(90)}<div><b>主筋 90° 彎鉤</b><span>直線延伸 12d<sub>b</sub> = ${r.h90.toFixed(1)} cm</span><span>彎曲內徑 ${r.bendMain}d<sub>b</sub> = ${(r.bendMain * r.db).toFixed(1)} cm・總高約 ${r.h90H.toFixed(1)} cm</span></div>
          ${hookSVG(180)}<div><b>主筋 180° 彎鉤</b><span>直線延伸 4d<sub>b</sub> 且 ≥ 6.5 cm = ${r.h180.toFixed(1)} cm</span><span>彎曲內徑 ${r.bendMain}d<sub>b</sub> = ${(r.bendMain * r.db).toFixed(1)} cm</span></div>
          ${hookSVG(135)}<div><b>箍筋 135° 耐震彎鉤</b><span>直線延伸 6d<sub>b</sub> 且 ≥ 7.5 cm = ${r.s135.toFixed(1)} cm</span><span>彎曲內徑 ${r.sBend}d<sub>b</sub> = ${(r.sBend * r.db).toFixed(1)} cm</span></div>
          ${hookSVG(91)}<div><b>箍筋 90° 彎鉤</b><span>直線延伸 ${bar.i <= 2 ? 6 : 12}d<sub>b</sub> = ${r.s90.toFixed(1)} cm</span><span>耐震箍筋、繫筋一端可 90°，另一端須 135°</span></div>
        </div>
      </section>

      <section class="rcard">
        <h3>保護層厚度（${bar.n}）<small>量到最外側鋼筋表面；梁柱量到箍筋</small></h3>
        <div class="covers">
          ${[
            ['直接澆置於土壤上', '基礎、筏基底面、基樁帽底', 7.5],
            ['外露於大氣或接觸土壤', '外牆、地下室外牆外側、外露梁柱', bar.i >= 3 ? 5 : 4],
            ['室內：樓板、牆、格柵小梁', '不淋雨、不接觸土壤', 2],
            ['室內：梁、柱、柱墩', '量到箍筋外側', 4],
          ].map(([a, b, c]) => `<div class="cover"><span class="cv-ico" style="--h:${(c * 3.6).toFixed(1)}px"><i></i></span><span><b>${a}</b><small>${b}</small></span><strong>${c}<small>cm</small></strong></div>`).join('')}
        </div>
      </section>

      <details class="rcard table-card">
        <summary>${XY.icon('info')}全部號數對照表（f<sub>c</sub>' ${st.fc}）</summary>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>號數</th><th>ℓd</th><th>ℓd 頂層</th><th>乙級搭接</th><th>乙級頂層</th><th>受壓搭接</th><th>ℓdh</th></tr></thead>
          <tbody>${BARS.map((b) => { const x = calc(b, st); return `<tr class="${b.i === st.bar ? 'on' : ''}"><th>${b.n}</th><td>${x.ld}</td><td>${x.ldTop}</td><td>${x.lsB}</td><td>${x.lsBTop}</td><td>${x.lsc}</td><td>${x.ldh}</td></tr>`; }).join('')}</tbody>
        </table></div>
        <p class="note">單位：cm。f<sub>y</sub> 依目前選擇（未指定時 D10 用 SD280，其他用 SD420W）。</p>
      </details>

      <div class="disclaimer">${XY.icon('info')}本表依規範標準情況簡算（λ=${st.light ? 0.75 : 1}、√fc' ≤ 26.5），供工地快速核對。結構圖或標準圖另有註明時，以圖說為準。</div>`;

    app.querySelector('#hc').onchange = (e) => { st.hookCover = e.target.checked; render(app); };
  }

  function hookSVG(type) {
    const paths = {
      90: 'M14 70 H50 Q62 70 62 58 V14',
      180: 'M10 38 H58 Q72 38 72 52 Q72 66 58 66 H40',
      135: 'M14 70 H50 Q62 70 62 58 L62 50 Q62 40 52 44 L28 56',
      91: 'M14 64 H58 V34 M58 64 H18',
    };
    return `<svg class="hook-svg" viewBox="0 0 84 84" aria-hidden="true"><rect x="1" y="1" width="82" height="82" rx="14" fill="#F1F3FB"/>
      <path d="${paths[type]}" fill="none" stroke="#5D6B92" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${paths[type]}" fill="none" stroke="#AEB8D6" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 5"/></svg>`;
  }

  XY.route('rebar', (app) => {
    app.innerHTML = `
      ${XY.pageHeader('鋼筋快查', { noSite: true })}
      <div class="page rebar">
        <p class="lead">選鋼筋號數與混凝土強度，立即查伸展長度、搭接長度、彎鉤與保護層。</p>
        <div class="card picks">
          <div class="pick-h">鋼筋號數</div>
          <div class="bar-picker">${BARS.map((b) => `<button data-bar="${b.i}" class="${b.i === st.bar ? 'on' : ''}"><b>${b.n}</b><small>${b.no}</small></button>`).join('')}</div>
          <div class="pick-h">混凝土強度 f<sub>c</sub>'<small>kgf/cm²，見結構圖一般說明</small></div>
          <div class="pill-picker" id="fcp">${FCS.map((v) => `<button data-fc="${v}" class="${v === st.fc ? 'on' : ''}">${v}</button>`).join('')}
            <input type="number" id="fc-o" placeholder="其他" min="140" max="700" value="${FCS.includes(st.fc) ? '' : st.fc}"></div>
          <div class="pick-h">鋼筋強度 f<sub>y</sub><small>未選時 D10 用 SD280，其餘用 SD420W</small></div>
          <div class="pill-picker">${FYS.map(([n, v]) => `<button data-fy="${v}" class="${st.fy === v ? 'on' : ''}">${n}</button>`).join('')}</div>
          <details class="special"><summary>特殊條件（一般不用改）</summary>
            <label class="check"><input type="checkbox" id="sp-simple" ${st.simple ? '' : 'checked'}><span>鋼筋淨間距或保護層不符簡算條件（長度 ×1.5）</span></label>
            <label class="check"><input type="checkbox" id="sp-light" ${st.light ? 'checked' : ''}><span>輕質混凝土（λ = 0.75）</span></label>
            <label class="field inline"><span>環氧樹脂塗層</span><select id="sp-ep">
              <option value="0">無塗層</option><option value="1.2" ${st.epoxy === 1.2 ? 'selected' : ''}>有（ψe = 1.2）</option><option value="1.5" ${st.epoxy === 1.5 ? 'selected' : ''}>有，保護層或間距較小（ψe = 1.5）</option></select></label>
          </details>
        </div>
        <div id="rb-body"></div>
      </div>`;

    const refresh = () => {
      app.querySelectorAll('[data-bar]').forEach((b) => b.classList.toggle('on', +b.dataset.bar === st.bar));
      app.querySelectorAll('[data-fc]').forEach((b) => b.classList.toggle('on', +b.dataset.fc === st.fc));
      app.querySelectorAll('[data-fy]').forEach((b) => b.classList.toggle('on', +b.dataset.fy === st.fy));
      render(app);
    };
    app.querySelectorAll('[data-bar]').forEach((b) => (b.onclick = () => { st.bar = +b.dataset.bar; refresh(); }));
    app.querySelectorAll('[data-fc]').forEach((b) => (b.onclick = () => { st.fc = +b.dataset.fc; app.querySelector('#fc-o').value = ''; refresh(); }));
    app.querySelector('#fc-o').oninput = (e) => { const v = +e.target.value; if (v >= 140 && v <= 700) { st.fc = v; refresh(); } };
    app.querySelectorAll('[data-fy]').forEach((b) => (b.onclick = () => { st.fy = st.fy === +b.dataset.fy ? null : +b.dataset.fy; refresh(); }));
    app.querySelector('#sp-simple').onchange = (e) => { st.simple = !e.target.checked; refresh(); };
    app.querySelector('#sp-light').onchange = (e) => { st.light = e.target.checked; refresh(); };
    app.querySelector('#sp-ep').onchange = (e) => { st.epoxy = +e.target.value; refresh(); };
    render(app);
  });
})();
