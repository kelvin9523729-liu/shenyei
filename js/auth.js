/* 開機登入：APP 每次開啟先顯示 LOGO 與帳密輸入
   - 初始帳號 Demo／密碼 Demo1234；每台裝置可各自更改（存在本機，密碼只存雜湊值）
   - 同一次開啟中重新載入（例如自動更新）不會再問
   注意：這是本機的使用門檻，不是伺服器端的資安保護 */
(function () {
  'use strict';
  const XY = window.XY;
  const KEY = 'xunyi-auth';
  const SESSION = 'xunyi-authed';
  const DEF_USER = 'Demo', DEF_PASS = 'Demo1234';

  // 雜湊：可用時用 SHA-256，否則（http 開啟）用簡易雜湊
  async function hash(user, pass, salt) {
    const s = `${salt}|${user.toLowerCase()}|${pass}`;
    if (window.crypto && crypto.subtle && window.isSecureContext) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return 'sha256:' + [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h1 = 0x811c9dc5, h2 = 0x1000193;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 + c, 2246822519) ^ (h2 >>> 13); }
    return 'fnv:' + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
  }
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const isDefault = () => !read();

  async function check(user, pass) {
    const a = read();
    if (!a) return user.trim().toLowerCase() === DEF_USER.toLowerCase() && pass === DEF_PASS;
    if (user.trim().toLowerCase() !== a.user.toLowerCase()) return false;
    // 依當初存的雜湊方式比對
    const h = await hash(a.user, pass, a.salt);
    if (h.split(':')[0] === a.hash.split(':')[0]) return h === a.hash;
    return false;
  }
  async function save(user, pass) {
    const salt = XY.uid();
    localStorage.setItem(KEY, JSON.stringify({ user: user.trim(), salt, hash: await hash(user.trim(), pass, salt), at: Date.now() }));
  }
  const currentUser = () => (read() || { user: DEF_USER }).user;

  /* 顯示登入畫面，登入成功後才繼續 */
  function gate() {
    if (sessionStorage.getItem(SESSION)) return Promise.resolve();
    return new Promise((resolve) => {
      const w = document.createElement('div');
      w.className = 'login-wrap';
      w.innerHTML = `
        <form class="login-card" data-nohist autocomplete="off" novalidate>
          <div class="login-logo">${XY.mascot(170)}</div>
          <h1 class="login-title"><span>工地</span>巡查箱</h1>
          <p class="login-sub">隨帶隨查　無所不能</p>
          <label class="login-f">${XY.icon('users')}<input id="lg-u" placeholder="帳號" autocapitalize="off" autocorrect="off" spellcheck="false" value="${XY.esc(localStorage.getItem('xunyi-last-user') || '')}"></label>
          <label class="login-f">${XY.icon('shield')}<input id="lg-p" type="password" placeholder="密碼"><button type="button" class="lg-eye" aria-label="顯示密碼">顯示</button></label>
          <p class="login-err" role="alert"></p>
          <button class="btn primary login-btn" type="submit">登入</button>
          ${isDefault() ? '<small class="login-hint">初始帳號 Demo／密碼 Demo1234，登入後可在首頁「帳號設定」更改</small>' : ''}
        </form>`;
      document.body.appendChild(w);
      document.body.classList.add('locked');
      const u = w.querySelector('#lg-u'), p = w.querySelector('#lg-p'), err = w.querySelector('.login-err');
      setTimeout(() => (u.value ? p : u).focus(), 200);
      w.querySelector('.lg-eye').onclick = (e) => {
        const show = p.type === 'password';
        p.type = show ? 'text' : 'password';
        e.target.textContent = show ? '隱藏' : '顯示';
      };
      w.querySelector('form').onsubmit = async (e) => {
        e.preventDefault();
        if (!u.value.trim() || !p.value) { err.textContent = '請輸入帳號與密碼'; return; }
        if (!(await check(u.value, p.value))) {
          err.textContent = '帳號或密碼錯誤';
          w.querySelector('.login-card').classList.remove('shake');
          void w.offsetWidth;
          w.querySelector('.login-card').classList.add('shake');
          p.select();
          return;
        }
        sessionStorage.setItem(SESSION, '1');
        localStorage.setItem('xunyi-last-user', u.value.trim());
        w.classList.add('out');
        document.body.classList.remove('locked');
        setTimeout(() => w.remove(), 350);
        resolve();
      };
    });
  }

  /* 更改帳號密碼 */
  async function changeDialog() {
    await XY.modal({
      title: '帳號設定',
      body: `<div data-nohist>
        <p class="muted" style="margin:0 0 10px;font-size:.84rem">帳密只存在這台裝置，每位使用者可在自己的手機設定自己的帳密，互不影響。${isDefault() ? '<br><b style="color:#c2185b">目前仍是初始帳密 Demo／Demo1234，建議更改。</b>' : ''}</p>
        <label class="field"><span>目前密碼</span><input id="ac-old" type="password" autocomplete="current-password"></label>
        <label class="field"><span>新帳號</span><input id="ac-u" value="${XY.esc(currentUser())}" autocapitalize="off" autocomplete="username"></label>
        <label class="field"><span>新密碼（至少 4 碼）</span><input id="ac-p" type="password" autocomplete="new-password"></label>
        <label class="field"><span>再輸入一次新密碼</span><input id="ac-p2" type="password" autocomplete="new-password"></label>
        <p class="login-err" id="ac-err"></p>
        <small class="muted">請記住新密碼：忘記時需清除這台裝置的瀏覽器資料才能重設，工地資料也會一起清除。建議先「匯出」備份。</small></div>`,
      actions: [
        { label: '登出', cls: 'ghost', onClick: () => { setTimeout(logout, 220); } },
        { label: '取消', value: null },
        {
          label: '儲存',
          onClick: (w) => {
            const g = (id) => w.querySelector(id).value;
            const errEl = w.querySelector('#ac-err');
            (async () => {
              if (!(await check(currentUser(), g('#ac-old')))) return (errEl.textContent = '目前密碼不正確');
              if (!g('#ac-u').trim()) return (errEl.textContent = '請輸入新帳號');
              if (g('#ac-p').length < 4) return (errEl.textContent = '新密碼至少 4 碼');
              if (g('#ac-p') !== g('#ac-p2')) return (errEl.textContent = '兩次輸入的新密碼不同');
              await save(g('#ac-u'), g('#ac-p'));
              localStorage.setItem('xunyi-last-user', g('#ac-u').trim());
              w.querySelector('[data-close]').click();
              XY.toast('帳密已更新，下次開啟請用新帳密登入', 'ok');
              XY.render();
            })();
            return false; // 驗證完成前不關閉
          },
        },
      ],
    });
  }

  function logout() {
    sessionStorage.removeItem(SESSION);
    gate().then(() => XY.render());
  }

  XY.auth = { gate, changeDialog, logout, currentUser, isDefault };
})();
