/* 플레이어 지구본 › 내 헌터(대시보드 + 로그인) 1차. 17개 언어(me_i18n.js).
   들어오는 길: ① 세션(localStorage 'globeSession' — 구글 로그인으로 서버가 발급) → POST op=me
               ② 게임이 붙여 준 계정 키(?k= 또는 localStorage 'globeKey') → GET ?me=1&k=
               ③ 둘 다 없으면 로그인 화면(구글). 세션이 bad_session 이면 지우고 ②로.
   POST 는 Content-Type: text/plain (사전 요청 회피). 테스트 서버 = 주소에 ?s=test. */
(function () {
  var I = window.ME_I18N, LANGS = I.LANGS, T = I.T;
  var API = {
    live: 'https://2tyrh0141d.execute-api.ap-northeast-2.amazonaws.com/prod',
    test: 'https://uwpaalwrka.execute-api.ap-northeast-2.amazonaws.com/prod'
  };
  var FB_VER = '10.14.1';
  var FB_CONFIG = { apiKey: 'AIzaSyANzjzQ1-aFvwr-fTPy6cmUVX-W4WTJ1tA', authDomain: 'player-a9b2c.firebaseapp.com', projectId: 'player-a9b2c' };

  var params = new URLSearchParams(location.search);
  var TEST = params.get('s') === 'test';
  var apiBase = TEST ? API.test : API.live;

  var LANG = (function () {
    var s = null; try { s = localStorage.getItem('globeLang'); } catch (e) {}
    var q = params.get('hl') || params.get('lang');
    if (q && LANGS.indexOf(q) >= 0) return q;
    if (LANGS.indexOf(s) >= 0) return s;
    var nav = (navigator.language || 'en').toLowerCase();
    if (nav.indexOf('zh') === 0) return /tw|hk|mo|hant/.test(nav) ? 'zh-Hant' : 'zh-Hans';
    return LANGS.indexOf(nav.slice(0, 2)) >= 0 ? nav.slice(0, 2) : 'en';
  })();
  function t(k) { return T[k][LANG] || T[k].en; }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var nf; try { nf = new Intl.NumberFormat(LANG, { numberingSystem: 'latn' }); } catch (e) { nf = null; }
  function num(n) { n = Number(n) || 0; return nf ? nf.format(n) : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  document.documentElement.lang = LANG;
  if (LANG === 'ar') document.documentElement.dir = 'rtl';
  var HL = '?hl=' + LANG + (TEST ? '&s=test' : '');
  $('back').href = '../' + HL;
  $('back').textContent = (LANG === 'ar' ? '› ' : '‹ ') + t('toGlobe');
  $('title').textContent = t('title');
  document.title = t('title') + ' — Player : Final Raid';
  var view = $('view');

  // ── 저장소(세션·계정 키). 주소의 ?k= 는 받아서 저장한 뒤 주소 줄에서 지운다(화면 공유·복사로 새지 않게)
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  var key = params.get('k') || '';
  if (key) {
    lsSet('globeKey', key);
    try { params.delete('k'); var qs = params.toString(); history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash); } catch (e) {}
  } else key = lsGet('globeKey');
  function session() {
    var s = lsGet('globeSession'), exp = parseInt(lsGet('globeSessionExp'), 10) || 0;
    if (s && exp && exp * 1000 < Date.now()) { clearSession(); return ''; }
    return s;
  }
  function clearSession() { lsDel('globeSession'); lsDel('globeSessionExp'); }

  // ── 서버
  function getJson(r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }
  function post(body) {
    body.lang = LANG;
    return fetch(apiBase + '/globe', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }).then(getJson);
  }
  function getByKey() {
    return fetch(apiBase + '/globe?me=1&k=' + encodeURIComponent(key) + '&lang=' + encodeURIComponent(LANG)).then(getJson);
  }

  // 아이콘이 있는 아이템 목록(지구본과 같은 ../items/index.json). 못 받으면 아이콘 없이 이름만.
  var iconIds = {};
  var iconsReady = fetch('../items/index.json').then(function (r) { return r.ok ? r.json() : []; })
    .then(function (a) { (a || []).forEach(function (id) { iconIds[id] = true; }); })
    .catch(function () {});

  // ── 화면
  function clear() { view.textContent = ''; }
  function showLoading() { clear(); view.appendChild(el('p', 'note', t('loading'))); }
  function showError(msg, onRetry) {
    clear();
    var box = el('div', 'box login');
    box.appendChild(el('p', 'err', msg));
    if (onRetry) { var b = el('button', 'btn', t('retry')); b.type = 'button'; b.onclick = onRetry; box.appendChild(b); }
    view.appendChild(box);
  }

  function countryText(cc) {
    cc = String(cc || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return '';
    var name = cc;
    try { name = new Intl.DisplayNames([LANG], { type: 'region' }).of(cc) || cc; } catch (e) {}
    var flag = String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65, 0x1F1E6 + cc.charCodeAt(1) - 65);
    return flag + ' ' + name;
  }
  function chip(label, value, cls) {
    var c = el('span', 'chip' + (cls ? ' ' + cls : ''));
    c.appendChild(el('i', null, label));
    c.appendChild(el('b', null, value));
    return c;
  }

  function showDashboard(j, bySession) {
    clear();
    if (j.hidden) {
      var hb = el('div', 'box head');
      hb.appendChild(el('div', 'nm', j.nick || ''));
      hb.appendChild(el('p', 'note', t('hiddenNote')));
      view.appendChild(hb);
      footer(bySession);
      return;
    }
    var me = j.me || {}, ranks = j.ranks || {}, items = j.items || [];

    // 머리: 닉네임#순번 · 등급 · 국가 · 길드
    var head = el('div', 'box head'), nm = el('div', 'nm', me.nick || me.name || '');
    if (me.nick && me.order) nm.appendChild(el('small', null, '#' + me.order));
    head.appendChild(nm);
    var chips = el('div', 'chips');
    if (me.grade) chips.appendChild(chip(t('grade'), me.grade, 'gd'));
    var ct = countryText(me.country);
    if (ct) chips.appendChild(chip(t('country'), ct));
    if (me.guild && me.guild.name) chips.appendChild(chip(t('guild'), me.guild.name));
    if (chips.childNodes.length) head.appendChild(chips);
    view.appendChild(head);

    // 수치 3칸
    var nums = el('div', 'nums');
    [['level', me.level], ['power', me.power], ['stat', me.statTotal]].forEach(function (p) {
      var c = el('div', 'num');
      c.appendChild(el('b', null, num(p[1])));
      c.appendChild(el('span', null, t(p[0])));
      nums.appendChild(c);
    });
    view.appendChild(nums);

    // 내 순위 4줄
    var rb = el('div', 'box'), ul = el('ul', 'ranks');
    rb.style.marginTop = '14px';
    rb.appendChild(el('h2', null, t('myRank')));
    [['points', 'rankPoints'], ['level', 'level'], ['power', 'power'], ['eclipse', 'eclipse']].forEach(function (p) {
      var r = ranks[p[0]] || {}, li = el('li'), lb = el('span', 'lb', t(p[1]));
      lb.appendChild(el('b', null, num(r.score)));
      li.appendChild(lb);
      if (r.rank > 0) li.appendChild(el('span', 'rk', t('rankLine').replace('{r}', num(r.rank)).replace('{t}', num(r.total))));
      else li.appendChild(el('span', 'rk no', t('noRank')));
      ul.appendChild(li);
    });
    rb.appendChild(ul);
    view.appendChild(rb);

    // 착용 장비
    var eb = el('div', 'box equip'), eul = el('ul');
    eb.appendChild(el('h2', null, t('equip')));
    items.forEach(function (it) {
      var li = el('li');
      if (iconIds[it.id]) {
        var img = document.createElement('img');
        img.src = '../items/' + encodeURIComponent(it.id) + '.png';
        img.alt = ''; img.width = 36; img.height = 36;
        li.appendChild(img);
      } else {
        li.appendChild(el('i'));               // 아이콘이 없는 아이템 = 빈 칸(줄 맞춤)
      }
      var tier = Math.min(6, Math.max(1, parseInt(it.grade, 10) || 1));   // 인게임 등급 배경
      li.firstChild.style.backgroundImage = "url('../tier" + tier + ".jpg')";
      li.appendChild(el('span', null, it.name));
      if (it.enhance > 0) li.appendChild(el('b', null, '+' + it.enhance));
      eul.appendChild(li);
    });
    if (items.length) eb.appendChild(eul); else eb.appendChild(el('p', null, t('noEquip')));
    view.appendChild(eb);
    footer(bySession);
  }
  function footer(bySession) {
    if (!bySession) return;                    // 로그아웃 = 세션 로그인일 때만
    var f = el('div', 'foot'), b = el('button', 'btn sm', t('logout'));
    b.type = 'button';
    b.onclick = function () { clearSession(); start(); };
    f.appendChild(b); view.appendChild(f);
  }

  // ── 로그인 화면(구글). Firebase SDK 는 이 화면에서만 받는다.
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
  function showLogin(errMsg) {
    clear();
    var box = el('div', 'box login');
    box.appendChild(el('p', null, t('loginDesc')));
    var btn = el('button', 'btn'); btn.type = 'button'; btn.disabled = true;
    btn.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.6 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.200 7-10.300 7-17.700z"/><path fill="#FBBC05" d="M10.5 28.700c-.5-1.500-.8-3.100-.8-4.700s.3-3.200.8-4.700l-7.900-6.100C1 16.400 0 20.100 0 24s1 7.600 2.600 10.800l7.900-6.100z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-7.900 6.100C6.500 42.600 14.600 48 24 48z"/></svg>';
    btn.appendChild(el('span', null, t('googleBtn')));
    box.appendChild(btn);
    var err = el('p', 'err', errMsg || ''); err.hidden = !errMsg;
    box.appendChild(err);
    box.appendChild(el('p', 'sub', t('loginNote').replace('{b}', t('globeBtn'))));
    view.appendChild(box);
    function fail(msg) { err.textContent = msg; err.hidden = false; btn.disabled = false; }

    loadFirebase().then(function () { btn.disabled = false; }, function () { fail(t('errServer')); btn.disabled = true; });
    btn.onclick = function () {
      btn.disabled = true; err.hidden = true;
      var auth = firebase.auth();
      auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())
        .then(function (res) { return res.user.getIdToken(); })
        .then(function (idToken) {
          auth.signOut().catch(function () {});          // 세션은 서버가 준 토큰으로 유지한다
          return post({ op: 'login', idToken: idToken }).then(function (j) {
            if (j && j.ok && j.session) {
              lsSet('globeSession', j.session); lsSet('globeSessionExp', String(j.exp || 0));
              iconsReady.then(function () { showDashboard(j, true); });
            } else {
              var m = j && j.message;
              fail(m === 'no_account' ? t('errNoAccount') : m === 'account_deleted' ? t('errDeleted') : t('errServer'));
            }
          }, function () { fail(t('errServer')); });
        }, function (e) {
          var c = e && e.code;                           // 창을 닫은 것은 오류로 알리지 않는다
          if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') { btn.disabled = false; return; }
          fail(c === 'auth/network-request-failed' ? t('errServer') : t('errLogin'));
        });
    };
  }

  // ── 시작: 세션 → 계정 키 → 로그인 화면
  function byKey() {
    if (!key) { showLogin(); return; }
    showLoading();
    Promise.all([getByKey(), iconsReady]).then(function (a) {
      var j = a[0];
      if (j && j.ok) showDashboard(j, false);
      else showLogin(t('errKey'));                       // no_key = 계정 키 불일치
    }, function () { showError(t('errServer'), start); });
  }
  function start() {
    var s = session();
    if (!s) { byKey(); return; }
    showLoading();
    Promise.all([post({ op: 'me', session: s }), iconsReady]).then(function (a) {
      var j = a[0];
      if (j && j.ok) { showDashboard(j, true); return; }
      if (j && j.message === 'bad_session') clearSession();
      byKey();
    }, function () {
      if (key) byKey(); else showError(t('errServer'), start);   // 연결 실패 = 세션은 지우지 않는다
    });
  }
  start();
})();
