/* /player/admin/ — 관리 창(마스터 전용, 2026-12-24). 지휘 세션 보고(out)를 보고 글(in)을 보낸다.
   흐름: 구글 로그인(Firebase 웹 SDK, /player/dashboard/ 와 같은 설정) → ID 토큰 → GET·POST {API_BASE}/web-admin.
   서버가 관리자(구글 이메일·uid 허용 목록)만 통과시킨다 — 이 페이지에는 비밀 값이 없다. */
(function () {
  var API = 'https://2tyrh0141d.execute-api.ap-northeast-2.amazonaws.com/prod/web-admin';
  var FB_VER = '10.14.1';
  var FB_CONFIG = { apiKey: 'AIzaSyANzjzQ1-aFvwr-fTPy6cmUVX-W4WTJ1tA', authDomain: 'player-a9b2c.firebaseapp.com', projectId: 'player-a9b2c' };
  var REFRESH_MS = 20000;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function when(sec) {
    if (!sec) return '';
    var d = new Date(sec * 1000);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return (d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  var view = $('view');
  var user = null, timer = null, replyTo = '', older = [], oldestId = '', hasMore = false, lastFeed = [];

  function loadScript(src) {
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  var base = 'https://www.gstatic.com/firebasejs/' + FB_VER + '/';
  loadScript(base + 'firebase-app-compat.js')
    .then(function () { return loadScript(base + 'firebase-auth-compat.js'); })
    .then(function () {
      if (!firebase.apps.length) firebase.initializeApp(FB_CONFIG);
      firebase.auth().onAuthStateChanged(function (u) { user = u; if (u) start(); else showLogin(''); });
    })
    .catch(function () { view.textContent = ''; view.appendChild(el('p', 'err', '로그인 모듈을 불러오지 못했습니다. 새로고침 해 주세요.')); });

  function api(method, body, query) {
    return user.getIdToken().then(function (tok) {
      var opt = { method: method, headers: { Authorization: 'Bearer ' + tok }, cache: 'no-store' };
      if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
      return fetch(API + (query || ''), opt);
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }

  function showLogin(msg) {
    if (timer) { clearInterval(timer); timer = null; }
    $('who').textContent = '';
    view.textContent = '';
    var box = el('div', 'center');
    box.appendChild(el('p', null, '관리자 구글 계정으로 로그인하세요.'));
    var b = el('button', 'btn', '구글 로그인'); b.type = 'button'; b.style.marginTop = '14px';
    b.onclick = function () {
      b.disabled = true;
      firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(function (e) {
        b.disabled = false;
        var c = e && e.code;
        if (c !== 'auth/popup-closed-by-user' && c !== 'auth/cancelled-popup-request') showLogin('로그인 실패: ' + (c || '알 수 없음'));
      });
    };
    box.appendChild(b);
    if (msg) box.appendChild(el('p', 'err', msg));
    view.appendChild(box);
  }

  function signOutBtn() {
    var b = el('button', 'btn sm', '로그아웃'); b.type = 'button';
    b.onclick = function () { firebase.auth().signOut(); };
    $('who').textContent = ''; $('who').appendChild(b);
  }

  // 화면 뼈대: 상태 카드 · 글쓰기 · 피드
  var cardsEl, feedEl, ta, sendBtn, replyEl, errEl, moreBtn;
  function start() {
    signOutBtn();
    view.textContent = '';
    cardsEl = el('div', 'cards'); view.appendChild(cardsEl);
    var c = el('div', 'compose');
    ta = el('textarea'); ta.placeholder = '지휘 세션에 보낼 글 (Ctrl+Enter 보내기)'; c.appendChild(ta);
    var row = el('div', 'row');
    replyEl = el('span', 'reply', ''); row.appendChild(replyEl);
    sendBtn = el('button', 'btn', '보내기'); sendBtn.type = 'button'; sendBtn.onclick = send; row.appendChild(sendBtn);
    c.appendChild(row);
    errEl = el('p', 'err', ''); errEl.hidden = true; c.appendChild(errEl);
    view.appendChild(c);
    feedEl = el('div', 'feed'); view.appendChild(feedEl);
    moreBtn = el('button', 'btn sm', '이전 글 더 보기'); moreBtn.type = 'button'; moreBtn.hidden = true; moreBtn.style.marginTop = '12px';
    moreBtn.onclick = loadMore; view.appendChild(moreBtn);
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); });
    older = []; oldestId = ''; hasMore = false;
    refresh();
    if (timer) clearInterval(timer);
    timer = setInterval(function () { if (!document.hidden) refresh(); }, REFRESH_MS);
  }

  function setReply(id, title) {
    replyTo = id || '';
    replyEl.textContent = '';
    if (!replyTo) return;
    replyEl.appendChild(document.createTextNode('답장: ' + (title || id) + ' '));
    var x = el('button', 'btn sm', '취소'); x.type = 'button'; x.onclick = function () { setReply(''); };
    replyEl.appendChild(x);
  }

  function refresh() {
    if (!user) return;
    api('GET').then(function (r) {
      if (r.status === 403) { view.textContent = ''; view.appendChild(el('p', 'err', '이 계정은 관리자가 아닙니다. 다른 구글 계정으로 로그인하세요.')); return; }
      if (r.status !== 200) { showErr('불러오기 실패(' + r.status + ' ' + (r.body.message || '') + ')'); return; }
      errEl.hidden = true;
      renderStatus(r.body.status || {});
      lastFeed = r.body.messages || [];
      if (!oldestId) { hasMore = !!r.body.more; if (lastFeed.length) oldestId = lastFeed[lastFeed.length - 1].id; }
      renderFeed();
    }).catch(function () { showErr('서버에 연결하지 못했습니다.'); });
  }
  function loadMore() {
    moreBtn.disabled = true;
    api('GET', null, '?before=' + encodeURIComponent(oldestId)).then(function (r) {
      moreBtn.disabled = false;
      if (r.status !== 200) return showErr('불러오기 실패(' + r.status + ')');
      var ms = r.body.messages || [];
      older = older.concat(ms); hasMore = !!r.body.more;
      if (ms.length) oldestId = ms[ms.length - 1].id;
      renderFeed();
    });
  }
  function showErr(m) { if (errEl) { errEl.textContent = m; errEl.hidden = false; } }

  function card(k, v, cls) { var c = el('div', 'card'); c.appendChild(el('div', 'k', k)); c.appendChild(el('div', 'v' + (cls ? ' ' + cls : ''), v)); cardsEl.appendChild(c); }
  function renderStatus(s) {
    cardsEl.textContent = '';
    card('live 버전 (최신 / 최소)', (s.latestVersion || '?') + ' / ' + (s.minVersion || '?'));
    card('서버 점검', s.maintenance == null ? '?' : (s.maintenance ? '점검 중' : '정상'), s.maintenance ? 'warn' : 'ok');
    card('건의함 미처리', s.suggestionsOpen == null ? '?' : s.suggestionsOpen + '건');
    var c = s.cost;
    card('이번 달 서버비(추정)', c ? c.pct + '% · ' + Number(c.krw).toLocaleString('ko-KR') + '원' : '?', c && c.pct >= 60 ? 'warn' : '');
  }

  function renderFeed() {
    var seen = {}, all = [];
    lastFeed.concat(older).forEach(function (m) { if (!seen[m.id]) { seen[m.id] = 1; all.push(m); } });
    var byId = {}; all.forEach(function (m) { byId[m.id] = m; });
    feedEl.textContent = '';
    if (!all.length) feedEl.appendChild(el('p', 'note', '아직 글이 없습니다.'));
    all.forEach(function (m) {
      var d = el('div', 'msg ' + (m.dir === 'in' ? 'in' : 'out'));
      var meta = el('div', 'meta');
      meta.appendChild(el('span', null, m.dir === 'in' ? '나' : '지휘 세션'));
      meta.appendChild(el('span', null, when(m.at)));
      if (m.dir === 'in') meta.appendChild(el('span', m.handled ? 'ok' : 'warn', m.handled ? '처리됨' : '대기'));
      if (m.ref) { var rf = byId[m.ref]; meta.appendChild(el('span', null, '↳ ' + (rf ? (rf.title || (rf.body || '').slice(0, 30)) : m.ref))); }
      d.appendChild(meta);
      if (m.title) d.appendChild(el('h3', null, m.title));
      d.appendChild(el('pre', null, m.body || ''));
      if (m.dir !== 'in') {
        var rb = el('button', 'btn sm', '답장'); rb.type = 'button'; rb.style.marginTop = '8px';
        rb.onclick = function () { setReply(m.id, m.title); ta.focus(); };
        d.appendChild(rb);
      }
      feedEl.appendChild(d);
    });
    moreBtn.hidden = !hasMore;
  }

  function send() {
    var text = (ta.value || '').trim();
    if (!text || sendBtn.disabled) return;
    sendBtn.disabled = true;
    var body = { body: text }; if (replyTo) body.ref = replyTo;
    api('POST', body).then(function (r) {
      sendBtn.disabled = false;
      if (r.status !== 200) return showErr('보내기 실패(' + r.status + ' ' + (r.body.message || '') + ')');
      ta.value = ''; setReply(''); refresh();
    }).catch(function () { sendBtn.disabled = false; showErr('서버에 연결하지 못했습니다.'); });
  }
})();
