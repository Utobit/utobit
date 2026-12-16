/* 유토비트 계정 공용 모듈(2026-12-17) — 어느 페이지든 이 파일 + ub_i18n.js 를 넣으면 오른쪽 위에 '유저 버튼'이 생긴다.
   로그인 = 구글(Firebase, 게임과 같은 프로젝트) · 서버 = /utobit (Serverless/lambda_utobit_account.py, live).
   페이지가 버튼 자리를 정하려면 <button id="ubUser"> 를 미리 두면 그 버튼을 쓴다(지구본 = 랭킹 막대 왼쪽).
   window.UB = { lang, t, api(path, opts), user(), onChange(fn), signIn(), signOut() } */
(function () {
  var API = 'https://2tyrh0141d.execute-api.ap-northeast-2.amazonaws.com/prod/utobit';
  var FB_VER = '10.14.1';
  var FB_CONFIG = { apiKey: 'AIzaSyANzjzQ1-aFvwr-fTPy6cmUVX-W4WTJ1tA', authDomain: 'player-a9b2c.firebaseapp.com', projectId: 'player-a9b2c' };
  var I = window.UB_I18N, LANGS = I.LANGS;
  var params = new URLSearchParams(location.search);
  var lang = (function () {
    var s = null; try { s = localStorage.getItem('globeLang'); } catch (e) {}
    var q = params.get('hl') || params.get('lang');
    if (q && LANGS.indexOf(q) >= 0) return q;
    if (LANGS.indexOf(s) >= 0) return s;
    var nav = (navigator.language || 'en').toLowerCase();
    if (nav.indexOf('zh') === 0) return /tw|hk|mo|hant/.test(nav) ? 'zh-Hant' : 'zh-Hans';
    return LANGS.indexOf(nav.slice(0, 2)) >= 0 ? nav.slice(0, 2) : 'en';
  })();
  function t(k) { var r = I.T[k]; return r ? (r[lang] || r.en) : k; }
  var ROOT = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/assets\/ub\/ub\.js.*$/, '') : '/'; })();

  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  var fb = null;
  function firebaseReady() {
    if (!fb) {
      var b = 'https://www.gstatic.com/firebasejs/' + FB_VER + '/';
      fb = loadScript(b + 'firebase-app-compat.js').then(function () { return loadScript(b + 'firebase-auth-compat.js'); })
        .then(function () { if (!firebase.apps.length) firebase.initializeApp(FB_CONFIG); return firebase.auth(); })
        .catch(function (e) { fb = null; throw e; });
    }
    return fb;
  }

  var cur = null, me = null, subs = [];
  function emit() { subs.forEach(function (f) { try { f(cur, me); } catch (e) {} }); paint(); }

  function api(query, opts) {
    opts = opts || {};
    var p = cur ? cur.getIdToken() : Promise.resolve(null);
    return p.then(function (tok) {
      var h = {}; if (tok) h.Authorization = 'Bearer ' + tok;
      if (opts.body) h['Content-Type'] = 'application/json';
      return fetch(API + (query || ''), { method: opts.body ? 'POST' : 'GET', headers: h, cache: 'no-store', body: opts.body ? JSON.stringify(opts.body) : undefined });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
  }
  function refreshMe() {
    if (!cur) { me = null; emit(); return Promise.resolve(null); }
    return api('?op=me').then(function (j) { me = j.ok ? j : { error: j.message || 'server' }; emit(); return me; },
      function () { me = { error: 'server' }; emit(); return me; });
  }
  function signIn() {
    return firebaseReady().then(function (a) { return a.signInWithPopup(new firebase.auth.GoogleAuthProvider()); });
  }
  function signOut() { return firebaseReady().then(function (a) { return a.signOut(); }); }

  // ── 유저 버튼 + 메뉴
  var css = document.createElement('style');
  css.textContent =
    '.ub-btn{position:fixed;z-index:20;top:max(16px,env(safe-area-inset-top));right:20px;width:44px;height:44px;border-radius:14px;border:1px solid rgba(150,130,255,.28);' +
    'background:rgba(14,10,34,.72);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#eee;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;font:700 16px/1 Inter,"Noto Sans KR",sans-serif;transition:border-color .15s,color .15s}' +
    '.ub-btn:hover,.ub-btn[aria-expanded="true"]{border-color:rgba(190,170,255,.6)}.ub-btn svg{width:20px;height:20px;fill:currentColor}.ub-btn.in{color:#f5c84c}' +
    '.ub-menu{position:fixed;z-index:21;min-width:220px;max-width:min(320px,calc(100vw - 32px));padding:6px;border-radius:14px;border:1px solid rgba(150,130,255,.28);background:rgba(14,10,34,.94);' +
    '-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#eee;font:14px/1.5 Inter,"Noto Sans KR","Noto Sans JP",sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.4)}' +
    '.ub-menu .who{padding:10px 12px 8px;font-weight:700;overflow-wrap:anywhere}.ub-menu .who small{display:block;font-weight:400;font-size:12px;color:#a9a3c4}' +
    '.ub-menu a,.ub-menu button{display:block;width:100%;text-align:start;padding:10px 12px;border:0;border-radius:9px;background:transparent;color:inherit;font:inherit;cursor:pointer;text-decoration:none}' +
    '.ub-menu a:hover,.ub-menu button:hover{background:rgba(150,130,255,.16)}.ub-menu hr{border:0;border-top:1px solid rgba(150,130,255,.2);margin:4px 6px}' +
    /* 밝은 사이트(유토비트 본 사이트·계정·게시판) — <html data-theme="light"> 또는 window.UB_THEME = "light" */
    '.ub-menu.light{background:#fff;color:#111827;border-color:#e5e7eb;box-shadow:0 12px 32px rgba(17,24,39,.12)}.ub-menu.light .who small{color:#6b7280}.ub-menu.light a:hover,.ub-menu.light button:hover{background:#f3f4f6}.ub-menu.light hr{border-top-color:#f3f4f6}' +
    '.ub-nav{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:999px;border:1px solid #e5e7eb;background:#fff;color:#111827;font:600 13px/1 Inter,"Noto Sans KR",sans-serif;cursor:pointer;transition:border-color .15s,background .15s}' +
    '.ub-nav:hover,.ub-nav[aria-expanded="true"]{border-color:#d1d5db;background:#f9fafb}.ub-nav svg{width:16px;height:16px;fill:currentColor}.ub-nav.in{border-color:#111827}' +
    '[data-theme="dark"] .ub-nav{background:#161b22;color:#f0f6fc;border-color:#30363d}[data-theme="dark"] .ub-nav.in{border-color:#f0f6fc}';
  document.head.appendChild(css);

  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.7-4.4 4.1-7 8.5-7s7.8 2.6 8.5 7z"/></svg>';
  var btn, menu;
  function mount() {
    btn = document.getElementById('ubUser');
    if (!btn) { btn = document.createElement('button'); btn.className = 'ub-btn'; document.body.appendChild(btn); }
    btn.type = 'button'; btn.setAttribute('aria-haspopup', 'menu'); btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function (e) { e.stopPropagation(); menu && !menu.hidden ? close() : open(); });
    menu = document.createElement('div'); menu.className = 'ub-menu'; menu.hidden = true; menu.setAttribute('role', 'menu');
    if (lang === 'ar') menu.dir = 'rtl';
    if (window.UB_THEME === 'light' || (window.UB_THEME !== 'dark' && document.documentElement.getAttribute('data-theme') === 'light')) menu.classList.add('light');
    document.body.appendChild(menu);
    document.addEventListener('click', function (e) { if (menu && !menu.hidden && !menu.contains(e.target)) close(); });
    paint();
  }
  function close() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  function open() {
    render();
    var r = btn.getBoundingClientRect();
    menu.style.top = (r.bottom + 8) + 'px';
    menu.style.right = Math.max(16, window.innerWidth - r.right) + 'px';
    menu.hidden = false; btn.setAttribute('aria-expanded', 'true');
  }
  function item(label, href, fn) {
    var e = document.createElement(href ? 'a' : 'button'); e.textContent = label; e.setAttribute('role', 'menuitem');
    if (href) e.href = href; else { e.type = 'button'; e.onclick = function () { close(); fn(); }; }
    menu.appendChild(e);
  }
  function hl() { return lang === 'en' ? '' : '?hl=' + encodeURIComponent(lang); }
  function render() {
    menu.textContent = '';
    if (!cur) {
      item(t('google'), null, function () { signIn().catch(function () {}); });
      menu.appendChild(document.createElement('hr'));
      item(t('board'), ROOT + 'board/' + hl());
      return;
    }
    var w = document.createElement('div'); w.className = 'who';
    w.textContent = (me && me.account && me.account.nick) || t('account');
    var s = document.createElement('small'); s.textContent = t('account'); w.appendChild(s); menu.appendChild(w);
    menu.appendChild(document.createElement('hr'));
    item(me && me.account ? t('games') : t('createTitle'), ROOT + 'account/' + hl());
    item(t('board'), ROOT + 'board/' + hl());
    menu.appendChild(document.createElement('hr'));
    item(t('logout'), null, function () { signOut(); });
  }
  function paint() {
    if (!btn) return;
    var nick = me && me.account && me.account.nick;
    if (btn.classList.contains('ub-nav')) {   // 본 사이트 상단 메뉴 — 글자 버튼(로그인 / 닉네임)
      btn.innerHTML = ICON; btn.appendChild(document.createElement('span')).textContent = cur ? (nick || t('account')) : t('login');
    } else {
      btn.innerHTML = nick ? '' : ICON;
      if (nick) btn.textContent = Array.from(nick)[0].toUpperCase();
    }
    btn.classList.toggle('in', !!cur);
    btn.setAttribute('aria-label', cur ? (nick || t('account')) : t('login'));
    btn.title = cur ? (nick || t('account')) : t('login');
    if (menu && !menu.hidden) render();
  }

  window.UB = { lang: lang, t: t, api: api, refresh: refreshMe, signIn: signIn, signOut: signOut,
    user: function () { return cur; }, me: function () { return me; },
    onChange: function (f) { subs.push(f); }, ready: null };
  window.UB.ready = new Promise(function (done) {
    firebaseReady().then(function (a) {
      var first = true;
      a.onAuthStateChanged(function (u) {
        if (u && u.isAnonymous) { a.signOut(); return; }
        cur = u || null;
        refreshMe().then(function () { if (first) { first = false; done(); } });
      });
    }).catch(function () { done(); });
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
