/* /player/dashboard/ — 웹 로그인 + 내 계정 대시보드(데모, 2026-12-15). 읽기 전용.
   흐름: 구글 로그인(Firebase 웹 SDK) → ID 토큰 → GET {API_BASE}/web-dashboard (Authorization: Bearer) → 화면.
   세션을 따로 두지 않는다 — 로그인 상태는 Firebase SDK 가 브라우저에 보관하고, 요청마다 ID 토큰(1시간, SDK 가 갱신)을 보낸다.
   언어 = 지구본 계열(?hl= · localStorage globeLang · 브라우저 언어). */
(function () {
  // ▼ 서버 주소 — 지금은 테스트 서버. live 로 옮길 때 이 한 줄만 바꾼다(live = https://2tyrh0141d.execute-api.ap-northeast-2.amazonaws.com/prod).
  var API_BASE = 'https://2tyrh0141d.execute-api.ap-northeast-2.amazonaws.com/prod';   // live(1217)
  var IS_TEST = API_BASE.indexOf('uwpaalwrka') >= 0;
  // 공개용 웹 설정(게임 google-services.json 의 프로젝트·API 키와 같은 값 — 비밀 값 아님). 서비스 계정·비밀 키는 웹에 두지 않는다.
  var FB_VER = '10.14.1';
  var FB_CONFIG = { apiKey: 'AIzaSyANzjzQ1-aFvwr-fTPy6cmUVX-W4WTJ1tA', authDomain: 'player-a9b2c.firebaseapp.com', projectId: 'player-a9b2c' };

  var LANGS = window.ME_I18N.LANGS, TM = window.ME_I18N.T, TD = window.DASH_I18N;
  var params = new URLSearchParams(location.search);
  var LANG = (function () {
    var s = null; try { s = localStorage.getItem('globeLang'); } catch (e) {}
    var q = params.get('hl') || params.get('lang');
    if (q && LANGS.indexOf(q) >= 0) return q;
    if (LANGS.indexOf(s) >= 0) return s;
    var nav = (navigator.language || 'en').toLowerCase();
    if (nav.indexOf('zh') === 0) return /tw|hk|mo|hant/.test(nav) ? 'zh-Hant' : 'zh-Hans';
    return LANGS.indexOf(nav.slice(0, 2)) >= 0 ? nav.slice(0, 2) : 'en';
  })();
  function t(k) { var row = TD[k] || TM[k]; return row ? (row[LANG] || row.en) : k; }
  function f(k, a, b) { return t(k).replace('{0}', a).replace('{1}', b); }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var nf; try { nf = new Intl.NumberFormat(LANG, { numberingSystem: 'latn' }); } catch (e) { nf = null; }
  function num(n) { n = Number(n) || 0; return nf ? nf.format(n) : String(n); }
  function date(sec, withTime) {
    if (!sec) return '';
    try {
      return new Intl.DateTimeFormat(LANG, withTime ? { dateStyle: 'medium', timeStyle: 'short', numberingSystem: 'latn' } : { dateStyle: 'medium', numberingSystem: 'latn' }).format(new Date(sec * 1000));
    } catch (e) { return new Date(sec * 1000).toISOString().slice(0, withTime ? 16 : 10).replace('T', ' '); }
  }

  document.documentElement.lang = LANG;
  if (LANG === 'ar') document.documentElement.dir = 'rtl';
  $('title').textContent = t('title');
  document.title = t('title') + ' — Player : Final Raid';
  if (IS_TEST) $('demo').textContent = t('demoNote'); else $('demo').hidden = true;
  var view = $('view');
  function clear() { view.textContent = ''; }
  function showLoading() { clear(); view.appendChild(el('p', 'note', t('loading'))); }

  // ── Firebase
  var fbReady = null;
  function loadScript(src) {
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  function loadFirebase() {
    if (!fbReady) {
      var base = 'https://www.gstatic.com/firebasejs/' + FB_VER + '/';
      fbReady = loadScript(base + 'firebase-app-compat.js')
        .then(function () { return loadScript(base + 'firebase-auth-compat.js'); })
        .then(function () { if (!firebase.apps.length) firebase.initializeApp(FB_CONFIG); })
        .catch(function (e) { fbReady = null; throw e; });
    }
    return fbReady;
  }
  function signOut() { try { return firebase.auth().signOut(); } catch (e) { return Promise.resolve(); } }

  // ── 서버
  function fetchDashboard(user, forceFresh) {
    return user.getIdToken(!!forceFresh).then(function (tok) {
      var gid = params.get('id');   // 유토비트 계정에 연결된 게임 계정 하나(여러 개 중) — /utobit 이 연결 여부를 확인한다
      var url = gid ? API_BASE + '/utobit?op=game&game=player&id=' + encodeURIComponent(gid) : API_BASE + '/web-dashboard';
      return fetch(url, { headers: { Authorization: 'Bearer ' + tok }, cache: 'no-store' });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  }

  // ── 화면: 로그인
  var GOOGLE_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.6 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.200 7-10.300 7-17.700z"/><path fill="#FBBC05" d="M10.5 28.700c-.5-1.500-.8-3.100-.8-4.700s.3-3.200.8-4.700l-7.900-6.100C1 16.400 0 20.100 0 24s1 7.600 2.600 10.800l7.900-6.100z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-7.900 6.100C6.500 42.600 14.600 48 24 48z"/></svg>';
  function showLogin(errMsg) {
    clear();
    var box = el('div', 'box login');
    box.appendChild(el('p', null, t('loginDesc')));
    var btn = el('button', 'btn'); btn.type = 'button'; btn.id = 'loginBtn';
    btn.innerHTML = GOOGLE_SVG;
    btn.appendChild(el('span', null, t('googleBtn')));
    box.appendChild(btn);
    var err = el('p', 'err', errMsg || ''); err.hidden = !errMsg;
    box.appendChild(err);
    box.appendChild(el('p', 'sub', t('guestNote')));
    view.appendChild(box);
    btn.onclick = function () {
      btn.disabled = true; err.hidden = true;
      firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(function () {
        /* 이후는 onAuthStateChanged 가 이어받는다 */
      }, function (e) {
        btn.disabled = false;
        var c = e && e.code;                               // 창을 닫은 것은 오류로 알리지 않는다
        if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return;
        err.textContent = c === 'auth/network-request-failed' ? t('errServer') : t('errLogin'); err.hidden = false;
      });
    };
  }
  function showError(msg, user) {
    clear();
    var box = el('div', 'box login');
    box.appendChild(el('p', 'err', msg));
    var b = el('button', 'btn', t('retry')); b.type = 'button'; b.onclick = function () { load(user); };
    box.appendChild(b);
    view.appendChild(box);
    footer();
  }

  // ── 화면: 대시보드
  function section(title) {
    var b = el('div', 'box'); b.appendChild(el('h2', null, title));
    var ul = el('ul', 'rows'); b.appendChild(ul); view.appendChild(b);
    return ul;
  }
  function row(ul, k, v, cls) {
    var li = el('li'); li.appendChild(el('span', 'k', k)); li.appendChild(el('span', 'v' + (cls ? ' ' + cls : ''), v)); ul.appendChild(li);
  }
  function yn(ok) { return ok ? t('claimed') : t('unclaimed'); }
  function showDashboard(j) {
    clear();
    var p = j.profile || {}, a = j.assets || {}, ul;

    var head = el('div', 'box head'), nm = el('div', 'nm', p.nick || '');
    if (p.order) nm.appendChild(el('small', null, '#' + p.order));
    head.appendChild(nm);
    ul = el('ul', 'rows'); head.appendChild(ul); view.appendChild(head);
    row(ul, t('level'), num(p.level), 'gd');
    row(ul, t('power'), num(p.power));
    row(ul, t('stat'), num(p.statTotal));
    row(ul, t('grade'), p.grade || 'F', 'gd');
    row(ul, t('guild'), (j.guild && j.guild.name) || t('none'), (j.guild && j.guild.name) ? '' : 'no');
    row(ul, t('rankPoints'), num(p.raidPoints));
    row(ul, t('kills'), num(p.totalKills));
    if (p.registeredAt) row(ul, t('joined'), date(p.registeredAt));

    ul = section(t('assets'));
    row(ul, t('gold'), num(a.gold), 'gd');
    row(ul, t('crystal'), num(a.crystal), 'gd');
    row(ul, t('crystal') + ' · ' + t('paid'), num(a.crystalPaid));
    row(ul, t('crystal') + ' · ' + t('free'), num(a.crystalFree));
    row(ul, t('maseok'), num(a.maseok));

    ul = section(t('pvp'));
    if (j.pvp) {
      row(ul, t('tier_' + j.pvp.tier), num(j.pvp.rating), 'gd');
      row(ul, t('peak'), num(j.pvp.peak));
      row(ul, f('record', num(j.pvp.wins), num(j.pvp.losses)), '');
    } else row(ul, t('noRecord'), '', 'no');

    ul = section(t('bossRaid'));
    Object.keys(j.bossRaid || {}).forEach(function (boss) {
      var clears = (j.bossRaid[boss] || {}).clears || [], parts = [];
      clears.forEach(function (c, i) { if (c > 0) parts.push(f('stage', i + 1) + ' ×' + num(c)); });
      row(ul, t('boss_' + boss), parts.length ? parts.join(' · ') : t('noRecord'), parts.length ? '' : 'no');
    });

    ul = section(t('lastRaid'));
    if (j.lastRaid) {
      row(ul, date(j.lastRaid.at, true), '');
      row(ul, t('gold'), num(j.lastRaid.gold));
      row(ul, t('exp'), num(j.lastRaid.exp));
      row(ul, t('items'), num(j.lastRaid.itemKinds));
    } else row(ul, t('noRecord'), '', 'no');

    ul = section(t('dex'));
    row(ul, t('items'), num((j.dex || {}).items));
    row(ul, t('skills'), num((j.dex || {}).skills));
    row(ul, t('monsters'), num((j.dex || {}).monsters));

    var at = j.attendance || {}, g = j.loginGift || {};
    ul = section(t('attendance'));
    row(ul, t('today'), yn(at.today), at.today ? 'gd' : 'no');
    row(ul, f('streak', num(at.streak), num(at.total)), '');
    row(ul, t('gift_w7'), f('day', num(g.welcome7)) + ' / 7');
    row(ul, t('gift_t5'), yn(g.thanks5k), g.thanks5k ? '' : 'no');
    row(ul, t('gift_t10'), yn(g.thanks10k), g.thanks10k ? '' : 'no');

    ul = section(t('mail'));
    row(ul, t('unclaimed'), num((j.mail || {}).unclaimed), (j.mail || {}).unclaimed ? 'gd' : 'no');

    var m = j.membership || {};
    ul = section(t('membership'));
    row(ul, t('hunterPass'), m.hunterPass ? t('owned') : t('notOwned'), m.hunterPass ? '' : 'no');
    var cons = m.constellationUntil && m.constellationUntil * 1000 > Date.now();
    row(ul, t('constellation'), cons ? date(m.constellationUntil) : t('notOwned'), cons ? '' : 'no');

    var pu = j.purchases || {}, rec = pu.recent || [];
    ul = section(t('purchases'));
    if (!rec.length) row(ul, t('purchasesNone'), '', 'no');
    rec.forEach(function (r) { row(ul, r.product + ' · ' + date(r.at, true), '₩' + num(r.krw)); });

    footer();
  }
  function footer() {
    var d = el('div', 'foot'), b = el('button', 'btn sm', t('logout'));
    b.type = 'button'; b.id = 'logoutBtn';
    b.onclick = function () { b.disabled = true; signOut(); };   // onAuthStateChanged 가 로그인 화면으로 돌린다
    d.appendChild(b); view.appendChild(d);
  }

  // ── 불러오기: 401 이면 토큰을 새로 받아 한 번 더, 그래도 401 이면 로그아웃
  function load(user, retried) {
    showLoading();
    fetchDashboard(user, retried).then(function (r) {
      var m = r.body && r.body.message;
      if (r.status === 200 && r.body.ok) { showDashboard(r.body); return; }
      if (r.status === 401 && !retried) { load(user, true); return; }
      if (r.status === 404 || r.status === 410 || r.status === 403 || r.status === 401) {
        var msg = r.status === 404 ? t('errNoAccount') : r.status === 410 ? t('errDeleted') : r.status === 403 ? t('guestNote') : t('errLogin');
        pendingMsg = msg; signOut();                       // 계정이 없으면 로그인 상태를 남기지 않는다
        return;
      }
      showError(r.status === 429 ? t('errBusy') : t('errServer'), user);
    }, function () { showError(t('errServer'), user); });
  }

  var pendingMsg = '';
  showLoading();
  loadFirebase().then(function () {
    firebase.auth().onAuthStateChanged(function (user) {
      if (user) { load(user); return; }
      var msg = pendingMsg; pendingMsg = '';
      showLogin(msg);
    });
  }, function () {
    clear();
    var box = el('div', 'box login'); box.appendChild(el('p', 'err', t('errServer'))); view.appendChild(box);
  });
})();
