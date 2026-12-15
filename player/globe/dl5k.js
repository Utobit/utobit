/* 5,000 다운로드 감사 팝업 — 지구본(PLAYER GLOBE) 왼쪽 위 상시 버튼 + 처음 들어올 때 팝업.
   이 파일 하나로 끝난다(스타일·문구 17개 언어·동작). index.html 에는 <script src="dl5k.js"> 한 줄만 넣는다.
   - 언어: 지구본과 같은 규칙(?hl= → localStorage globeLang → 브라우저 언어 → 영어).
   - 처음 들어오면 팝업을 띄운다. "오늘 하루 보지 않기"를 누르면 그날은 다시 띄우지 않는다. 버튼을 누르면 언제든 다시 뜬다.
   - 행사를 끝낼 때는 DL5K_ON = false 로 바꾸거나 script 줄을 지운다. */
(function () {
  'use strict';
  var DL5K_ON = true;
  var ICON = window.DL5K_ICON || '../assets/icon.jpg';
  var STORE = 'https://play.google.com/store/apps/details?id=com.utobit.playerfinalraid';
  var KEY = 'dl5kHide';   // localStorage: 숨김을 고른 날(YYYY-MM-DD)
  if (!DL5K_ON || window.DL10K_ON) return;   // 10,000 판(dl10k.js)이 켜지면 물러난다

  // ── 문구: [버튼 둘째 줄, 머리표, 제목, 본문, 스토어 버튼, 오늘 하루 보지 않기, 닫기] ──
  //  숫자(5,000)는 언어별 표기로 따로 찍는다. {n} = 숫자 자리.
  var S = {
    ko: ['다운로드!', 'THANK YOU', '{n} 다운로드 돌파!', '헌터 여러분 덕분에 플레이어가 {n} 다운로드를 넘었습니다.\n함께해 주셔서 감사합니다.', 'Google Play에서 보기', '오늘 하루 보지 않기', '닫기'],
    en: ['Downloads!', 'THANK YOU', '{n} Downloads!', 'Thanks to you, Hunters, Player has passed {n} downloads.\nThank you for being with us.', 'View on Google Play', "Don't show again today", 'Close'],
    ja: ['ダウンロード!', 'THANK YOU', '{n}ダウンロード突破!', 'ハンターの皆さんのおかげで、プレイヤーが{n}ダウンロードを突破しました。\nいつもありがとうございます。', 'Google Playで見る', '今日は表示しない', '閉じる'],
    'zh-Hans': ['次下载!', 'THANK YOU', '下载量突破 {n}!', '感谢各位猎人，Player 的下载量已突破 {n}。\n感谢一路同行。', '在 Google Play 查看', '今天不再显示', '关闭'],
    'zh-Hant': ['次下載!', 'THANK YOU', '下載量突破 {n}!', '感謝各位獵人，Player 的下載量已突破 {n}。\n感謝一路相伴。', '在 Google Play 查看', '今天不再顯示', '關閉'],
    de: ['Downloads!', 'THANK YOU', '{n} Downloads!', 'Dank euch, Jäger, hat Player {n} Downloads überschritten.\nDanke, dass ihr dabei seid.', 'Bei Google Play ansehen', 'Heute nicht mehr anzeigen', 'Schließen'],
    fr: ['téléchargements !', 'THANK YOU', '{n} téléchargements !', 'Grâce à vous, chasseurs, Player a dépassé les {n} téléchargements.\nMerci d’être à nos côtés.', 'Voir sur Google Play', 'Ne plus afficher aujourd’hui', 'Fermer'],
    es: ['¡descargas!', 'THANK YOU', '¡{n} descargas!', 'Gracias a vosotros, cazadores, Player ha superado las {n} descargas.\nGracias por acompañarnos.', 'Ver en Google Play', 'No mostrar más hoy', 'Cerrar'],
    it: ['download!', 'THANK YOU', '{n} download!', 'Grazie a voi, cacciatori, Player ha superato i {n} download.\nGrazie di essere con noi.', 'Vedi su Google Play', 'Non mostrare più oggi', 'Chiudi'],
    pt: ['downloads!', 'THANK YOU', '{n} downloads!', 'Graças a vocês, caçadores, Player passou de {n} downloads.\nObrigado por estarem conosco.', 'Ver no Google Play', 'Não mostrar mais hoje', 'Fechar'],
    pl: ['pobrań!', 'THANK YOU', '{n} pobrań!', 'Dzięki wam, łowcy, Player przekroczył {n} pobrań.\nDziękujemy, że jesteście z nami.', 'Zobacz w Google Play', 'Nie pokazuj dziś więcej', 'Zamknij'],
    ru: ['загрузок!', 'THANK YOU', '{n} загрузок!', 'Благодаря вам, охотники, у Player уже больше {n} загрузок.\nСпасибо, что вы с нами.', 'Открыть в Google Play', 'Не показывать сегодня', 'Закрыть'],
    tr: ['indirme!', 'THANK YOU', '{n} indirme!', 'Siz avcılar sayesinde Player {n} indirmeyi geçti.\nBizimle olduğunuz için teşekkürler.', "Google Play'de gör", 'Bugün bir daha gösterme', 'Kapat'],
    vi: ['lượt tải!', 'THANK YOU', '{n} lượt tải!', 'Nhờ các Thợ săn, Player đã vượt mốc {n} lượt tải.\nCảm ơn vì đã đồng hành cùng chúng tôi.', 'Xem trên Google Play', 'Không hiện lại hôm nay', 'Đóng'],
    id: ['unduhan!', 'THANK YOU', '{n} unduhan!', 'Berkat kalian para Hunter, Player telah melewati {n} unduhan.\nTerima kasih sudah bersama kami.', 'Lihat di Google Play', 'Jangan tampilkan lagi hari ini', 'Tutup'],
    th: ['ดาวน์โหลด!', 'THANK YOU', 'ดาวน์โหลดครบ {n}!', 'ขอบคุณเหล่าฮันเตอร์ทุกคน Player มียอดดาวน์โหลดเกิน {n} แล้ว\nขอบคุณที่อยู่เคียงข้างกัน', 'ดูใน Google Play', 'ไม่ต้องแสดงอีกวันนี้', 'ปิด'],
    ar: ['تنزيل!', 'THANK YOU', '{n} تنزيل!', 'بفضلكم أيها الصيادون، تجاوزت Player ‏{n} تنزيل.\nشكرًا لوجودكم معنا.', 'عرض على Google Play', 'لا تُظهر مرة أخرى اليوم', 'إغلاق']
  };

  var LANG = (function () {
    var saved = '', p = new URLSearchParams(location.search);
    try { saved = p.get('hl') || localStorage.getItem('globeLang') || ''; } catch (e) {}
    if (S[saved]) return saved;
    var nav = (navigator.language || 'en').toLowerCase();
    if (nav.indexOf('zh') === 0) return /tw|hk|mo|hant/.test(nav) ? 'zh-Hant' : 'zh-Hans';
    return S[nav.slice(0, 2)] ? nav.slice(0, 2) : 'en';
  })();
  var t = S[LANG], RTL = LANG === 'ar';
  var N = (5000).toLocaleString(LANG === 'ar' ? 'ar-u-nu-latn' : LANG);   // 5,000 / 5.000 / 5 000 — 언어별 자릿점
  var fill = function (s) { return s.replace(/\{n\}/g, N); };

  // ── 스타일 ─────────────────────────────────────────────────────────
  var css = `
    .dl5k-tile {
      position:relative; box-sizing:border-box; isolation:isolate; width:104px; height:104px;
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      gap:3px; padding:7px 5px; overflow:hidden; cursor:pointer; font:inherit;
      border:1px solid #947253; border-radius:12px; color:#fff0d0;
      background:radial-gradient(ellipse at 50% 18%,#3c2864,transparent 76%),#120b24;
      box-shadow:inset 0 0 0 3px #130d22,0 6px 18px #05020c80;
      transition:border-color .2s,box-shadow .2s;
    }
    .dl5k-tile::before {
      content:""; position:absolute; z-index:-1; inset:13px 9px auto; height:37px;
      border:1px solid #d2a96866; border-radius:50%; transform:rotate(-21deg);
    }
    .dl5k-tile:hover {
      border-color:#f4cc89; box-shadow:inset 0 0 0 3px #130d22,0 0 18px #e5ae6538;
    }
    .dl5k-tile img {
      width:39px; height:39px; box-sizing:border-box; object-fit:cover; border-radius:10px;
      border:1px solid #e3bc7a; box-shadow:0 0 10px #9181ff66;
    }
    .dl5k-tile b,.dl5k-num {
      font-family:Georgia,"Times New Roman",serif; font-weight:700; font-variant-numeric:lining-nums;
      color:#ffd38c;
    }
    .dl5k-tile b { font-size:23px; line-height:1; }
    .dl5k-tile span {
      font-size:10px; font-weight:700; line-height:1.12; max-width:100%;
      text-align:center; overflow-wrap:anywhere;
    }
    .dl5k-tile i {
      display:none; position:absolute; top:10px; inset-inline-end:10px; width:6px; height:6px;
      transform:rotate(45deg); background:#ffdf9b; box-shadow:0 0 9px #ffbc67;
    }
    .dl5k-tile.new i { display:block; }

    .dl5k-veil {
      position:fixed; inset:0; z-index:50; display:grid; place-items:center;
      padding:16px; background:#070414ad; backdrop-filter:blur(4px); animation:dl5k-fade .24s ease-out;
    }
    .dl5k-veil[hidden] { display:none; }
    .dl5k-pop {
      position:relative; isolation:isolate; box-sizing:border-box; width:min(404px,100%);
      max-height:calc(100vh - 32px); max-height:calc(100dvh - 32px);
      overflow:hidden auto; padding:28px clamp(16px,6vw,30px) 12px;
      text-align:center; border-radius:22px; color:#f7efff;
      border:1px solid #997653;
      background:radial-gradient(ellipse at 50% 16%,#41286d 0%,transparent 56%),
        linear-gradient(160deg,#211438,#100b20 70%);
      box-shadow:inset 0 0 0 4px #0f091a80,0 24px 80px #030107c0,0 0 70px #5935b34d;
      animation:dl5k-enter .4s cubic-bezier(.18,.75,.25,1) both;
    }
    .dl5k-x {
      position:absolute; z-index:2; top:8px; inset-inline-end:8px; width:44px; height:44px;
      padding:0; border:0; border-radius:50%; color:#eee0fa; background:transparent;
      font:inherit; font-size:24px; cursor:pointer;
    }
    .dl5k-x:hover,.dl5k-foot button:hover { background:#e8ccff15; color:#fff; }
    .dl5k-tile:focus-visible,.dl5k-pop button:focus-visible,.dl5k-cta:focus-visible {
      outline:2px solid #ffe3a3; outline-offset:2px;
    }
    .dl5k-h:focus { outline:0; }
    .dl5k-tag {
      display:flex; justify-content:center; align-items:center; gap:9px; margin:0 26px;
      font-size:11px; line-height:16px; font-weight:800; letter-spacing:.24em; color:#ffe1a6;
    }
    .dl5k-tag::before,.dl5k-tag::after {
      content:""; flex:none; width:4px; height:4px; background:#d7a96d; transform:rotate(45deg);
    }
    .dl5k-ico {
      position:relative; isolation:isolate; display:grid; place-items:center;
      width:min(100%,280px); height:143px; margin:5px auto 0;
    }
    .dl5k-ico::before,.dl5k-ico::after {
      content:""; position:absolute; z-index:-1; inset:21px 3% 18px; border-radius:50%;
      border:1px solid #e6b47085; transform:rotate(-19deg);
    }
    .dl5k-ico::after { inset:32px 8% 25px; border-color:#c090ff59; transform:rotate(16deg); }
    .dl5k-ico img {
      display:block; box-sizing:border-box; width:94px; height:94px; object-fit:cover;
      border-radius:21px; border:1px solid #ffe1a5; outline:1px solid #d3a86f69;
      outline-offset:5px; box-shadow:0 0 34px #a984ff80;
    }
    .dl5k-star {
      position:absolute; inset:0; pointer-events:none;
      background:radial-gradient(circle at 14% 69%,#ffe2a8 0 2px,transparent 3px),
        radial-gradient(circle at 85% 28%,#ffe2a8 0 2px,transparent 3px),
        radial-gradient(circle at 26% 23%,#ddc5ff 0 1px,transparent 2px),
        radial-gradient(circle at 76% 74%,#ddc5ff 0 1px,transparent 2px);
      animation:dl5k-stars .8s .14s ease-out both;
    }
    .dl5k-num {
      font-size:clamp(51px,12vw,76px); line-height:.95; letter-spacing:-.055em;
      background:linear-gradient(#fff3ce 12%,#edb569 85%);
      background-clip:text; color:transparent; filter:drop-shadow(0 4px 12px #efae4940);
    }
    .dl5k-h { margin:7px 0 0; font-size:clamp(17px,5vw,22px); line-height:1.24; font-weight:800; }
    .dl5k-p {
      margin:15px auto 0; font-size:14px; line-height:1.62; color:#e0d5ed;
      white-space:pre-line; word-break:keep-all; overflow-wrap:anywhere;
    }
    .dl5k-pop[dir=rtl] .dl5k-p { font-size:15px; line-height:1.65; letter-spacing:0; }
    .dl5k-cta {
      display:flex; align-items:center; justify-content:center; gap:8px; min-height:48px;
      box-sizing:border-box; margin-top:19px; padding:8px 14px; border-radius:10px;
      border:1px solid #ffe6b3; text-decoration:none; font-size:15px; font-weight:800; color:#21132c;
      background:linear-gradient(180deg,#ffe2a7,#edb365);
      box-shadow:inset 0 -2px 0 #a6734070,0 4px 16px #da9c4326;
    }
    .dl5k-cta:hover { filter:brightness(1.08); }
    .dl5k-cta svg { width:17px; height:17px; flex:none; }
    .dl5k-foot {
      display:flex; justify-content:space-between; align-items:center; gap:8px;
      margin-top:10px; padding-top:4px; border-top:1px solid #d8ad772b;
    }
    .dl5k-foot button {
      min-width:44px; min-height:44px; padding:4px 6px; border:0; border-radius:8px;
      background:transparent; color:#d1c4e0; font:inherit; font-size:13px; line-height:1.4; cursor:pointer;
    }
    @keyframes dl5k-fade { from { opacity:0; } }
    @keyframes dl5k-enter { from { opacity:0; transform:translateY(8px) scale(.98); } }
    @keyframes dl5k-stars { from { opacity:0; transform:scale(.91); } }
    @media (max-width:720px) {
      .dl5k-tile { width:88px; height:88px; gap:2px; }
      .dl5k-tile img { width:32px; height:32px; border-radius:8px; }
      .dl5k-tile b { font-size:20px; }
      .dl5k-tile::before { inset:9px 8px auto; height:31px; }
    }
    @media (max-height:600px) {
      .dl5k-pop { padding-top:22px; }
      .dl5k-ico { height:110px; }
      .dl5k-ico img { width:74px; height:74px; border-radius:17px; }
      .dl5k-num { font-size:clamp(46px,11vw,60px); }
      .dl5k-cta { margin-top:13px; }
    }
    @media (prefers-reduced-motion:reduce) {
      .dl5k-tile { transition:none; }
      .dl5k-veil,.dl5k-pop,.dl5k-star { animation:none; }
    }
  `;
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var mk = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var img = function () { var i = new Image(); i.src = ICON; i.alt = ''; i.decoding = 'async'; return i; };

  // ── 상시 버튼 — 검색창 바로 아래 고정 자리(검색 결과가 열려도 그대로 보인다) ──
  var SEEN = 'dl5kSeen', seen = false;
  try { seen = !!localStorage.getItem(SEEN); } catch (e) {}
  var tile = mk('button', 'dl5k-tile' + (seen ? '' : ' new')); tile.type = 'button';
  tile.setAttribute('aria-haspopup', 'dialog');
  tile.setAttribute('aria-label', fill(t[2]));
  tile.setAttribute('lang', LANG);
  if (RTL) tile.setAttribute('dir', 'rtl');
  tile.appendChild(mk('i')); tile.appendChild(img()); tile.appendChild(mk('b', '', N)); tile.appendChild(mk('span', '', t[0]));
  var host = document.querySelector('.panel'), form = document.getElementById('form');
  if (host && form && form.parentNode === host) host.insertBefore(tile, form.nextSibling);
  else { tile.style.cssText = 'position:fixed;left:20px;top:130px;z-index:5'; document.body.appendChild(tile); }

  // ── 팝업 ──────────────────────────────────────────────────────────
  var veil = mk('div', 'dl5k-veil'); veil.hidden = true;
  var pop = mk('div', 'dl5k-pop'); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.setAttribute('lang', LANG);
  pop.setAttribute('aria-label', fill(t[2]));   // 읽어 주는 이름에는 숫자까지(화면 제목은 큰 숫자 아래라 숫자를 뺀다)
  if (RTL) pop.setAttribute('dir', 'rtl');
  var x = mk('button', 'dl5k-x', '×'); x.type = 'button'; x.setAttribute('aria-label', t[6]);
  var ico = mk('div', 'dl5k-ico'); ico.appendChild(img());
  var stars = mk('span', 'dl5k-star'); stars.setAttribute('aria-hidden', 'true'); ico.appendChild(stars);
  var h = mk('div', 'dl5k-h', t[2].replace(/\s*\{n\}\s*/, ' ').replace(/\s+!/, '!').replace(/¡\s+/, '¡').trim()); h.tabIndex = -1;
  var cta = mk('a', 'dl5k-cta'); cta.href = STORE; cta.target = '_blank'; cta.rel = 'noopener';
  cta.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1a1030" d="M4 2.5v19l10.2-9.5L4 2.5zm11.6 10.8 2.7 2.5-11 6.3 8.3-8.8zm0-2.6L7.3 1.9l11 6.3-2.7 2.5zm3.9 3.9 2.9-1.7c.8-.5.8-1.6 0-2l-2.9-1.7-3 2.7 3 2.7z"/></svg>';
  var ctaText = mk('bdi', '', t[4]); cta.appendChild(ctaText);
  var foot = mk('div', 'dl5k-foot');
  var today = mk('button', '', t[5]); today.type = 'button';
  var close = mk('button', '', t[6]); close.type = 'button';
  foot.appendChild(today); foot.appendChild(close);
  var num = mk('div', 'dl5k-num'); num.appendChild(mk('bdi', '', N)); num.firstChild.setAttribute('dir', 'ltr');
  [x, mk('div', 'dl5k-tag', t[1]), ico, num, h, mk('p', 'dl5k-p', fill(t[3])), cta, foot].forEach(function (e) { pop.appendChild(e); });
  veil.appendChild(pop); document.body.appendChild(veil);

  var day = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  var last = null;
  function open() {
    last = document.activeElement; veil.hidden = false; pop.scrollTop = 0;
    h.focus({ preventScroll: true });
    if (!seen) { seen = true; tile.classList.remove('new'); try { localStorage.setItem(SEEN, '1'); } catch (e) {} }
  }
  function shut() { veil.hidden = true; if (last && last.focus && last !== document.body) last.focus({ preventScroll: true }); }
  tile.addEventListener('click', open);
  x.addEventListener('click', shut);
  close.addEventListener('click', shut);
  today.addEventListener('click', function () { try { localStorage.setItem(KEY, day()); } catch (e) {} shut(); });
  veil.addEventListener('click', function (e) { if (e.target === veil) shut(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !veil.hidden) shut(); });

  // 처음 들어올 때 — 오늘 숨김을 고르지 않았고, 주소로 헌터를 바로 찾아 들어온 경우(?q=)가 아니면 띄운다
  var hidden = ''; try { hidden = localStorage.getItem(KEY) || ''; } catch (e) {}
  var direct = new URLSearchParams(location.search).get('q');
  if (hidden !== day() && !direct) setTimeout(open, 700);
})();
