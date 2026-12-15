/* 10,000 다운로드 감사 팝업 — dl5k.js(5,000 판)와 같은 틀. 기본 꺼짐.
   켜는 법: 아래 DL10K_ON 을 true 로 바꾸고 index.html 의 <script src="dl10k.js?v=N"> 의 v 숫자를 올린다. 이 한 줄이면 된다 —
   켜지면 5,000 판(dl5k.js)은 스스로 물러난다(window.DL10K_ON 을 본다. index.html 에서 이 파일이 dl5k.js 보다 먼저 실린다).
   - 문구 = 게임 언어팩 logingift.t10_caption · logingift.t10_body 의 17개 언어 값 그대로(Google Play 버튼·오늘 하루 보지 않기·닫기는 5,000 판과 같은 글, App Store 버튼은 같은 틀로 추가).
   - 보상 수량·'보상' 글자는 적지 않는다(게임 안 10,000 보상은 서버 스위치 꺼짐·미확정).
   - 언어: 지구본과 같은 규칙(?hl= → localStorage globeLang → 브라우저 언어 → 영어).
   - 끌 때는 DL10K_ON = false. */
(function () {
  'use strict';
  var DL10K_ON = false;
  var ICON = window.DL10K_ICON || '../assets/icon.jpg';
  var STORE = 'https://play.google.com/store/apps/details?id=com.utobit.playerfinalraid';
  var STORE_IOS = 'https://apps.apple.com/app/id6829789163';
  var KEY = 'dl10kHide';   // localStorage: 숨김을 고른 날(YYYY-MM-DD)
  if (!DL10K_ON) return;
  window.DL10K_ON = true;   // dl5k.js 가 이 값을 보고 물러난다

  // ── 문구: [달성 문구(버튼 둘째 줄·팝업 제목), 머리표, 본문, Google Play 버튼, 오늘 하루 보지 않기, 닫기, App Store 버튼] ──
  //  큰 숫자(10,000)는 언어별 표기로 따로 찍는다. 본문 안 숫자는 언어팩 값 그대로.
  var S = {
    ko: ["다운로드 달성", 'THANK YOU', "누적 10,000 다운로드를 달성했습니다.\n함께해 주신 헌터 여러분께 감사드립니다.", "Google Play에서 보기", "오늘 하루 보지 않기", "닫기", "App Store에서 보기"],
    en: ["Downloads Reached", 'THANK YOU', "We have reached 10,000 downloads.\nThank you, Hunters, for playing with us.", "View on Google Play", "Don't show again today", "Close", "View on the App Store"],
    ja: ["ダウンロード達成", 'THANK YOU', "累計10,000ダウンロードを達成しました。\nハンターの皆さま、ありがとうございます。", "Google Playで見る", "今日は表示しない", "閉じる", "App Storeで見る"],
    'zh-Hans': ["下载量达成", 'THANK YOU', "累计下载量突破10,000次。\n感谢各位猎人的陪伴。", "在 Google Play 查看", "今天不再显示", "关闭", "在 App Store 查看"],
    'zh-Hant': ["下載數達成", 'THANK YOU', "累計下載量突破10,000次。\n感謝各位獵人的陪伴。", "在 Google Play 查看", "今天不再顯示", "關閉", "在 App Store 查看"],
    de: ["Downloads erreicht", 'THANK YOU', "Wir haben 10.000 Downloads erreicht.\nVielen Dank an alle Jäger, die dabei sind.", "Bei Google Play ansehen", "Heute nicht mehr anzeigen", "Schließen", "Im App Store ansehen"],
    fr: ["téléchargements atteints", 'THANK YOU', "Nous avons atteint 10 000 téléchargements.\nMerci à tous les chasseurs qui jouent avec nous.", "Voir sur Google Play", "Ne plus afficher aujourd’hui", "Fermer", "Voir sur l’App Store"],
    es: ["descargas alcanzadas", 'THANK YOU', "Hemos alcanzado las 10.000 descargas.\nGracias, cazadores, por acompañarnos.", "Ver en Google Play", "No mostrar más hoy", "Cerrar", "Ver en el App Store"],
    it: ["download raggiunti", 'THANK YOU', "Abbiamo raggiunto 10.000 download.\nGrazie a tutti i cacciatori che giocano con noi.", "Vedi su Google Play", "Non mostrare più oggi", "Chiudi", "Vedi su App Store"],
    pt: ["downloads alcançados", 'THANK YOU', "Chegamos a 10.000 downloads.\nObrigado, caçadores, por jogarem conosco.", "Ver no Google Play", "Não mostrar mais hoje", "Fechar", "Ver na App Store"],
    pl: ["pobrań osiągnięto", 'THANK YOU', "Osiągnęliśmy 10 000 pobrań.\nDziękujemy wszystkim łowcom, którzy są z nami.", "Zobacz w Google Play", "Nie pokazuj dziś więcej", "Zamknij", "Zobacz w App Store"],
    ru: ["загрузок достигнуто", 'THANK YOU', "Мы достигли 10 000 загрузок.\nСпасибо всем охотникам, которые с нами.", "Открыть в Google Play", "Не показывать сегодня", "Закрыть", "Открыть в App Store"],
    tr: ["indirmeye ulaşıldı", 'THANK YOU', "10.000 indirmeye ulaştık.\nBizimle olan tüm Avcılara teşekkür ederiz.", "Google Play'de gör", "Bugün bir daha gösterme", "Kapat", "App Store'da gör"],
    vi: ["lượt tải đã đạt", 'THANK YOU', "Chúng tôi đã đạt 10.000 lượt tải.\nCảm ơn các Thợ săn đã đồng hành.", "Xem trên Google Play", "Không hiện lại hôm nay", "Đóng", "Xem trên App Store"],
    id: ["unduhan tercapai", 'THANK YOU', "Kami telah mencapai 10.000 unduhan.\nTerima kasih, para Hunter, telah bermain bersama kami.", "Lihat di Google Play", "Jangan tampilkan lagi hari ini", "Tutup", "Lihat di App Store"],
    th: ["บรรลุยอดดาวน์โหลด", 'THANK YOU', "ยอดดาวน์โหลดสะสมครบ 10,000 ครั้งแล้ว\nขอบคุณฮันเตอร์ทุกท่านที่ร่วมเดินทางไปด้วยกัน", "ดูใน Google Play", "ไม่ต้องแสดงอีกวันนี้", "ปิด", "ดูใน App Store"],
    ar: ["تم بلوغ عدد التنزيلات", 'THANK YOU', "لقد وصلنا إلى 10,000 تنزيل.\nشكرًا لكم أيها الصيادون على مرافقتنا.", "عرض على Google Play", "لا تُظهر مرة أخرى اليوم", "إغلاق", "عرض على App Store"]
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
  var N = (10000).toLocaleString(LANG === 'ar' ? 'ar-u-nu-latn' : LANG);   // 10,000 / 10.000 / 10 000 — 언어별 자릿점
  var NAME = N + ' ' + t[0];   // 읽어 주는 이름

  // ── 스타일 ─────────────────────────────────────────────────────────
  var css = `
    .dl10k-tile {
      position:relative; box-sizing:border-box; isolation:isolate; width:104px; height:104px;
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      gap:3px; padding:7px 5px; overflow:hidden; cursor:pointer; font:inherit;
      border:1px solid #947253; border-radius:12px; color:#fff0d0;
      background:radial-gradient(ellipse at 50% 18%,#3c2864,transparent 76%),#120b24;
      box-shadow:inset 0 0 0 3px #130d22,0 6px 18px #05020c80;
      transition:border-color .2s,box-shadow .2s;
    }
    .dl10k-tile::before {
      content:""; position:absolute; z-index:-1; inset:13px 9px auto; height:37px;
      border:1px solid #d2a96866; border-radius:50%; transform:rotate(-21deg);
    }
    .dl10k-tile:hover {
      border-color:#f4cc89; box-shadow:inset 0 0 0 3px #130d22,0 0 18px #e5ae6538;
    }
    .dl10k-tile img {
      width:39px; height:39px; box-sizing:border-box; object-fit:cover; border-radius:10px;
      border:1px solid #e3bc7a; box-shadow:0 0 10px #9181ff66;
    }
    .dl10k-tile b,.dl10k-num {
      font-family:Georgia,"Times New Roman",serif; font-weight:700; font-variant-numeric:lining-nums;
      color:#ffd38c;
    }
    .dl10k-tile b { font-size:20px; line-height:1; }
    .dl10k-tile span {
      font-size:10px; font-weight:700; line-height:1.12; max-width:100%;
      text-align:center; overflow-wrap:anywhere;
    }
    .dl10k-tile i {
      display:none; position:absolute; top:10px; inset-inline-end:10px; width:6px; height:6px;
      transform:rotate(45deg); background:#ffdf9b; box-shadow:0 0 9px #ffbc67;
    }
    .dl10k-tile.new i { display:block; }

    .dl10k-veil {
      position:fixed; inset:0; z-index:50; display:grid; place-items:center;
      padding:16px; background:#070414ad; backdrop-filter:blur(4px); animation:dl10k-fade .24s ease-out;
    }
    .dl10k-veil[hidden] { display:none; }
    .dl10k-pop {
      position:relative; isolation:isolate; box-sizing:border-box; width:min(404px,100%);
      max-height:calc(100vh - 32px); max-height:calc(100dvh - 32px);
      overflow:hidden auto; padding:28px clamp(16px,6vw,30px) 12px;
      text-align:center; border-radius:22px; color:#f7efff;
      border:1px solid #997653;
      background:radial-gradient(ellipse at 50% 16%,#41286d 0%,transparent 56%),
        linear-gradient(160deg,#211438,#100b20 70%);
      box-shadow:inset 0 0 0 4px #0f091a80,0 24px 80px #030107c0,0 0 70px #5935b34d;
      animation:dl10k-enter .4s cubic-bezier(.18,.75,.25,1) both;
    }
    .dl10k-x {
      position:absolute; z-index:2; top:8px; inset-inline-end:8px; width:44px; height:44px;
      padding:0; border:0; border-radius:50%; color:#eee0fa; background:transparent;
      font:inherit; font-size:24px; cursor:pointer;
    }
    .dl10k-x:hover,.dl10k-foot button:hover { background:#e8ccff15; color:#fff; }
    .dl10k-tile:focus-visible,.dl10k-pop button:focus-visible,.dl10k-cta:focus-visible {
      outline:2px solid #ffe3a3; outline-offset:2px;
    }
    .dl10k-h:focus { outline:0; }
    .dl10k-tag {
      display:flex; justify-content:center; align-items:center; gap:9px; margin:0 26px;
      font-size:11px; line-height:16px; font-weight:800; letter-spacing:.24em; color:#ffe1a6;
    }
    .dl10k-tag::before,.dl10k-tag::after {
      content:""; flex:none; width:4px; height:4px; background:#d7a96d; transform:rotate(45deg);
    }
    .dl10k-ico {
      position:relative; isolation:isolate; display:grid; place-items:center;
      width:min(100%,280px); height:143px; margin:5px auto 0;
    }
    .dl10k-ico::before,.dl10k-ico::after {
      content:""; position:absolute; z-index:-1; inset:21px 3% 18px; border-radius:50%;
      border:1px solid #e6b47085; transform:rotate(-19deg);
    }
    .dl10k-ico::after { inset:32px 8% 25px; border-color:#c090ff59; transform:rotate(16deg); }
    .dl10k-ico img {
      display:block; box-sizing:border-box; width:94px; height:94px; object-fit:cover;
      border-radius:21px; border:1px solid #ffe1a5; outline:1px solid #d3a86f69;
      outline-offset:5px; box-shadow:0 0 34px #a984ff80;
    }
    .dl10k-star {
      position:absolute; inset:0; pointer-events:none;
      background:radial-gradient(circle at 14% 69%,#ffe2a8 0 2px,transparent 3px),
        radial-gradient(circle at 85% 28%,#ffe2a8 0 2px,transparent 3px),
        radial-gradient(circle at 26% 23%,#ddc5ff 0 1px,transparent 2px),
        radial-gradient(circle at 76% 74%,#ddc5ff 0 1px,transparent 2px);
      animation:dl10k-stars .8s .14s ease-out both;
    }
    .dl10k-num {
      font-size:clamp(51px,12vw,76px); line-height:.95; letter-spacing:-.055em;
      background:linear-gradient(#fff3ce 12%,#edb569 85%);
      background-clip:text; color:transparent; filter:drop-shadow(0 4px 12px #efae4940);
    }
    .dl10k-h { margin:7px 0 0; font-size:clamp(17px,5vw,22px); line-height:1.24; font-weight:800; }
    .dl10k-p {
      margin:15px auto 0; font-size:14px; line-height:1.62; color:#e0d5ed;
      white-space:pre-line; word-break:keep-all; overflow-wrap:anywhere;
    }
    .dl10k-pop[dir=rtl] .dl10k-p { font-size:15px; line-height:1.65; letter-spacing:0; }
    .dl10k-cta {
      display:flex; align-items:center; justify-content:center; gap:8px; min-height:48px;
      box-sizing:border-box; margin-top:19px; padding:8px 14px; border-radius:10px;
      border:1px solid #ffe6b3; text-decoration:none; font-size:15px; font-weight:800; color:#21132c;
      background:linear-gradient(180deg,#ffe2a7,#edb365);
      box-shadow:inset 0 -2px 0 #a6734070,0 4px 16px #da9c4326;
    }
    .dl10k-cta + .dl10k-cta { margin-top:8px; }
    .dl10k-cta:hover { filter:brightness(1.08); }
    .dl10k-cta svg { width:17px; height:17px; flex:none; }
    .dl10k-foot {
      display:flex; justify-content:space-between; align-items:center; gap:8px;
      margin-top:10px; padding-top:4px; border-top:1px solid #d8ad772b;
    }
    .dl10k-foot button {
      min-width:44px; min-height:44px; padding:4px 6px; border:0; border-radius:8px;
      background:transparent; color:#d1c4e0; font:inherit; font-size:13px; line-height:1.4; cursor:pointer;
    }
    @keyframes dl10k-fade { from { opacity:0; } }
    @keyframes dl10k-enter { from { opacity:0; transform:translateY(8px) scale(.98); } }
    @keyframes dl10k-stars { from { opacity:0; transform:scale(.91); } }
    @media (max-width:720px) {
      .dl10k-tile { width:88px; height:88px; gap:2px; }
      .dl10k-tile img { width:32px; height:32px; border-radius:8px; }
      .dl10k-tile b { font-size:17px; }
      .dl10k-tile::before { inset:9px 8px auto; height:31px; }
    }
    @media (max-height:600px) {
      .dl10k-pop { padding-top:22px; }
      .dl10k-ico { height:110px; }
      .dl10k-ico img { width:74px; height:74px; border-radius:17px; }
      .dl10k-num { font-size:clamp(46px,11vw,60px); }
      .dl10k-cta { margin-top:13px; }
    }
    @media (prefers-reduced-motion:reduce) {
      .dl10k-tile { transition:none; }
      .dl10k-veil,.dl10k-pop,.dl10k-star { animation:none; }
    }
  `;
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var mk = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var img = function () { var i = new Image(); i.src = ICON; i.alt = ''; i.decoding = 'async'; return i; };

  // ── 상시 버튼 — 검색창 바로 아래 고정 자리(검색 결과가 열려도 그대로 보인다) ──
  var SEEN = 'dl10kSeen', seen = false;
  try { seen = !!localStorage.getItem(SEEN); } catch (e) {}
  var tile = mk('button', 'dl10k-tile' + (seen ? '' : ' new')); tile.type = 'button';
  tile.setAttribute('aria-haspopup', 'dialog');
  tile.setAttribute('aria-label', NAME);
  tile.setAttribute('lang', LANG);
  if (RTL) tile.setAttribute('dir', 'rtl');
  tile.appendChild(mk('i')); tile.appendChild(img()); tile.appendChild(mk('b', '', N)); tile.appendChild(mk('span', '', t[0]));
  var host = document.querySelector('.panel'), form = document.getElementById('form');
  if (host && form && form.parentNode === host) host.insertBefore(tile, form.nextSibling);
  else { tile.style.cssText = 'position:fixed;left:20px;top:130px;z-index:5'; document.body.appendChild(tile); }

  // ── 팝업 ──────────────────────────────────────────────────────────
  var veil = mk('div', 'dl10k-veil'); veil.hidden = true;
  var pop = mk('div', 'dl10k-pop'); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.setAttribute('lang', LANG);
  pop.setAttribute('aria-label', NAME);   // 읽어 주는 이름에는 숫자까지(화면 제목은 큰 숫자 아래라 숫자를 뺀다)
  if (RTL) pop.setAttribute('dir', 'rtl');
  var x = mk('button', 'dl10k-x', '×'); x.type = 'button'; x.setAttribute('aria-label', t[5]);
  var ico = mk('div', 'dl10k-ico'); ico.appendChild(img());
  var stars = mk('span', 'dl10k-star'); stars.setAttribute('aria-hidden', 'true'); ico.appendChild(stars);
  var h = mk('div', 'dl10k-h', t[0]); h.tabIndex = -1;
  var cta = mk('a', 'dl10k-cta'); cta.href = STORE; cta.target = '_blank'; cta.rel = 'noopener';
  cta.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1a1030" d="M4 2.5v19l10.2-9.5L4 2.5zm11.6 10.8 2.7 2.5-11 6.3 8.3-8.8zm0-2.6L7.3 1.9l11 6.3-2.7 2.5zm3.9 3.9 2.9-1.7c.8-.5.8-1.6 0-2l-2.9-1.7-3 2.7 3 2.7z"/></svg>';
  var ctaText = mk('bdi', '', t[3]); cta.appendChild(ctaText);
  var cta2 = mk('a', 'dl10k-cta'); cta2.href = STORE_IOS; cta2.target = '_blank'; cta2.rel = 'noopener';
  cta2.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1a1030" d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2-1.1 2.8-2.2.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-1-2.5-3.9zM14.1 5.8c.6-.8 1.1-1.9.9-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1.1.1 2.1-.5 2.8-1.3z"/></svg>';
  cta2.appendChild(mk('bdi', '', t[6]));
  var foot = mk('div', 'dl10k-foot');
  var today = mk('button', '', t[4]); today.type = 'button';
  var close = mk('button', '', t[5]); close.type = 'button';
  foot.appendChild(today); foot.appendChild(close);
  var num = mk('div', 'dl10k-num'); num.appendChild(mk('bdi', '', N)); num.firstChild.setAttribute('dir', 'ltr');
  [x, mk('div', 'dl10k-tag', t[1]), ico, num, h, mk('p', 'dl10k-p', t[2]), cta, cta2, foot].forEach(function (e) { pop.appendChild(e); });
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
