/* 현장조사 지도 — 사업별 공통 화면.
   사업 폴더(예: 001/)의 index.html이 window.FIELD_PROJECT = {id} 를 정하고 이 파일을 부른다.
   자료는 ① 같은 폴더의 data.json ② 없으면 휴대폰에 불러온 자료 파일(기기에만 저장) 순으로 읽는다.
   현장에서 지정한 위치·추가한 지점·찍은 사진은 이 기기 안에만 저장된다(서버로 보내지 않음). */
(function () {
  "use strict";
  var PID = (window.FIELD_PROJECT || {}).id || "000";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var EK = "field:" + PID + ":edits";
  /* 휴대폰이 「데스크톱 사이트」처럼 넓은 화면(가로 900칸 이상)으로 그릴 때는 글자·버튼이 깨알만 해진다. 그 배율만큼 화면 요소를 키운다 */
  var UI = (function () {
    var w = window.innerWidth, sw = Math.min(screen.width || w, screen.height || w);
    if (!(navigator.maxTouchPoints > 0)) return 1;
    if (sw < w * 0.8) return Math.min(3.2, w / Math.max(sw, 360));
    if (w >= 900 && window.innerHeight > w && (window.devicePixelRatio || 1) <= 1.3) return w / 400;
    return 1;
  })();
  document.documentElement.style.setProperty("--ui", UI);
  if (UI > 1.15) document.documentElement.classList.add("big"); else UI = 1;

  /* ---------- 기기 저장소(IndexedDB) ---------- */
  var dbp = new Promise(function (res, rej) {
    var q = indexedDB.open("field-survey", 1);
    q.onupgradeneeded = function () {
      var d = q.result;
      d.createObjectStore("pkg");
      var s = d.createObjectStore("photos", { keyPath: "key", autoIncrement: true });
      s.createIndex("spot", "spot");
    };
    q.onsuccess = function () { res(q.result); };
    q.onerror = function () { rej(q.error); };
  });
  function idb(store, mode, fn) {
    return dbp.then(function (d) {
      return new Promise(function (res, rej) {
        var tx = d.transaction(store, mode), out = fn(tx.objectStore(store));
        tx.oncomplete = function () { res(out instanceof IDBRequest ? out.result : out); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }
  var photosOf = function (sid) { return idb("photos", "readonly", function (s) { return s.index("spot").getAll(PID + "/" + sid); }); };
  var photoCounts = function () {
    return idb("photos", "readonly", function (s) { return s.getAll(); }).then(function (all) {
      var m = {};
      (all || []).forEach(function (p) { if (p.spot.indexOf(PID + "/") === 0) { var k = p.spot.slice(PID.length + 1); m[k] = (m[k] || 0) + 1; } });
      return m;
    });
  };

  /* ---------- 화면 뼈대 ---------- */
  $("#app").innerHTML =
    '<div id="bar"><div class="t"><b id="pname">현장조사</b><small id="pnote"></small></div>' +
    '<button id="bOv">도면</button><button id="bList">목록</button><button id="bMenu">자료</button></div>' +
    '<div id="chips"></div>' +
    '<div id="mapwrap"><div id="map"></div><div id="hint"></div><div id="legend"></div><div id="gps">위치 확인 전</div>' +
    '<div id="fabs"><button id="fEdit" class="edit">위치<br>지정</button><button id="fBase">항공<br>사진</button>' +
    '<button id="fSite">사업지</button><button id="fMe">내<br>위치</button></div>' +
    '<div id="sheet" class="sheet"></div>' +
    '<div id="load"><b>이 기기에 사업 자료가 없습니다</b><p>받은 자료 파일(.json)을 불러오면 이 휴대폰에만 저장되고, 다음부터는 바로 열립니다.</p>' +
    '<button class="btn p" id="bImport">자료 파일 불러오기</button></div></div>' +
    '<div id="viewer"><div class="top"><span id="vcap"></span><button id="vcmp">비교</button><button id="vzoom">확대</button><button id="vdel" style="display:none">삭제</button><button id="vclose">닫기</button></div>' +
    '<div class="img" id="vimg"><img alt=""></div><div class="nav"><button id="vprev">‹ 이전</button><button id="vnext">다음 ›</button></div></div>' +
    '<input type="file" id="fPkg" accept=".json,application/json" hidden>' +
    '<input type="file" id="fPhoto" accept="image/*" multiple hidden>';

  /* ---------- 앱 안 화면(카카오톡 등) 확인: 파일 저장이 막히므로 QField 받기 때만 바깥 브라우저로 넘긴다 ---------- */
  var inapp = (function () {
    var ua = navigator.userAgent, kakao = /KAKAOTALK/i.test(ua), other = /NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|; wv\)/i.test(ua);
    if (!kakao && !other) return null;
    var url = location.href.split("#")[0], android = /Android/i.test(ua);
    return { name: android ? "크롬" : "사파리", ext: kakao ? "kakaotalk://web/openExternal?url=" + encodeURIComponent(url)
      : android ? "intent://" + url.replace(/^https?:\/\//, "") + "#Intent;scheme=https;package=com.android.chrome;end" : "" };
  })();
  /* ---------- 지도 ---------- */
  var map = L.map("map", { zoomControl: false, attributionControl: true }).setView([36.5, 127.8], 7);
  if (!("ontouchstart" in window)) L.control.zoom({ position: "topleft" }).addTo(map);
  L.control.scale({ imperial: false, position: "topright" }).addTo(map);
  var TS = UI >= 1.6 ? { tileSize: 512, zoomOffset: -1 } : {};
  var baseStreet = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", Object.assign({ maxZoom: 21, maxNativeZoom: 19, attribution: "© OpenStreetMap" }, TS));
  var baseAir = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", Object.assign({ maxZoom: 21, maxNativeZoom: 18, attribution: "© Esri" }, TS));
  baseAir.addTo(map);
  var air = true; $("#fBase").classList.add("on");
  $("#fBase").onclick = function () {
    air = !air;
    map.removeLayer(air ? baseStreet : baseAir); (air ? baseAir : baseStreet).addTo(map);
    this.classList.toggle("on", air);
  };

  var areaAt = 0;
  var D = null, edits = { pos: {}, added: [] }, markers = {}, hidden = {}, counts = {}, bounds = null, boundaryLayer = null;
  try { edits = JSON.parse(localStorage.getItem(EK)) || edits; } catch (e) { }
  edits.pos = edits.pos || {}; edits.added = edits.added || []; edits.track = edits.track || []; edits.visits = edits.visits || {};
  var trackLine = L.polyline(edits.track.map(function (p) { return [p[0], p[1]]; }), { color: "#1a73e8", weight: 3, opacity: 0.55, dashArray: "2 7", interactive: false }).addTo(map);
  var hm = function (t) { var d = new Date(t); return (d.getMonth() + 1) + "/" + d.getDate() + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); };
  var saveEdits = function () { localStorage.setItem(EK, JSON.stringify(edits)); };

  function allSpots() {
    return D.spots.concat(edits.added || []).map(function (s) {
      var p = edits.pos[s.id];
      return p ? Object.assign({}, s, { lat: p[0], lng: p[1], moved: true }) : s;
    });
  }
  var spotById = function (id) { return allSpots().filter(function (s) { return s.id === id; })[0]; };
  var catOf = function (s) { return D.categories[s.cat] || { label: s.cat, color: "#555" }; };

  var dirFans = [];
  function icon(s) {
    var c = catOf(s), sq = s.cat === "quiet" ? " sq" : "", has = (counts[s.id] ? " has" : "") + (edits.visits[s.id] ? " vis" : "");
    return L.divIcon({ className: "", iconSize: [38 * UI, 38 * UI], iconAnchor: s.cat === "quiet" ? [19 * UI, 19 * UI] : [19 * UI, 38 * UI],
      html: '<div class="pin' + sq + has + '" style="background:' + c.color + '"><span>' + esc(s.label || "") + "</span></div>" });
  }

  function draw() {
    Object.keys(markers).forEach(function (k) { map.removeLayer(markers[k]); });
    markers = {};
    dirFans.forEach(function (f) { map.removeLayer(f); }); dirFans = [];
    allSpots().forEach(function (s) {
      if (s.lat == null || hidden[s.cat]) return;
      if (s.dir != null) {   /* 촬영 방향 부채꼴(70m, 좌우 25도) */
        var fan = [[s.lat, s.lng]], kk = Math.cos(s.lat * Math.PI / 180);
        for (var a = s.dir - 25; a <= s.dir + 25; a += 5) fan.push([s.lat + 70 * Math.cos(a * Math.PI / 180) / 111320, s.lng + 70 * Math.sin(a * Math.PI / 180) / (111320 * kk)]);
        dirFans.push(L.polygon(fan, { color: catOf(s).color, weight: 2 * UI, fillColor: catOf(s).color, fillOpacity: 0.35, interactive: false }).addTo(map));
      }
      var m = L.marker([s.lat, s.lng], { icon: icon(s), draggable: false }).addTo(map);
      m.bindTooltip(s.name, { direction: "top", offset: [0, (s.cat === "quiet" ? -19 : -38) * UI], className: "lbl" });
      m.on("click", function () { openSpot(s.id); });
      markers[s.id] = m;
    });
    chips();
  }

  function chips() {
    var n = {}; allSpots().forEach(function (s) { n[s.cat] = (n[s.cat] || 0) + 1; });
    $("#chips").innerHTML = Object.keys(D.categories).map(function (k) {
      var c = D.categories[k];
      return '<button data-c="' + k + '" class="' + (hidden[k] ? "" : "on") + '"><i style="background:' + c.color + '"></i>' + esc(c.label) + " " + (n[k] || 0) + "</button>";
    }).join("") + ((D.refs || []).length ? '<button data-ref="1" class="on">참고도면 ' + D.refs.length + "</button>" : "");
  }
  $("#chips").onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.ref) {
      var rl = (D.refs || []).map(function (r) { return { src: r.src, cap: r.title }; });
      openId = null;
      sheet.innerHTML = '<div class="hd"><h2>참고도면</h2><button class="x" data-a="close">×</button></div><div class="bd refs">' + rl.map(function (r, i) {
        return '<div class="rf" data-i="' + i + '"><img loading="lazy" src="' + esc(r.src) + '" alt=""><span>' + esc(r.cap) + "</span></div>";
      }).join("") + "</div>";
      sheet.classList.add("on");
      sheet.onclick = function (ev) {
        if (ev.target.closest("[data-a=close]")) return closeSheet();
        var rf = ev.target.closest(".rf"); if (rf) view(rl, +rf.dataset.i);
      };
      return;
    }
    hidden[b.dataset.c] = !hidden[b.dataset.c]; draw();
  };

  function start(data) {
    D = data;
    $("#load").className = "";
    $("#pname").textContent = D.name; $("#pnote").textContent = (D.note || "") + " · " + D.id;
    document.title = "현장조사 " + D.id + " " + D.name;
    if (boundaryLayer) map.removeLayer(boundaryLayer);
    if (D.boundary && D.boundary.length) {
      boundaryLayer = L.polygon(D.boundary, { color: "#ff0000", weight: 3 * UI, fillColor: "#ff0000", fillOpacity: 0.06, interactive: false }).addTo(map);
      bounds = boundaryLayer.getBounds();
    }
    Object.keys(D.categories).forEach(function (k) { if (hidden[k] == null) hidden[k] = !!D.categories[k].off; });
    ovReset(); ovApply();
    toSite();
    photoCounts().then(function (m) { counts = m; draw(); });
    draw();
  }
  /* ---------- 도면 층(기초도면·특이사항): 켜고 끄기 ---------- */
  var OVK = "field:" + PID + ":ov3", ovOn = {}, ovLayers = {}, cv = L.canvas({ padding: 0.3 });
  try { ovOn = JSON.parse(localStorage.getItem(OVK)) || {}; } catch (e) { }
  var ovIsOn = function (o) { return ovOn[o.id] == null ? !!o.on : !!ovOn[o.id]; };
  function ovBuild(o) {
    var shapes = L.layerGroup(), labels = L.layerGroup();
    o.feats.forEach(function (f) {
      if (f.t === "p") {
        var pg = L.polygon(f.c, { renderer: cv, color: f.stroke, weight: (f.w || 1) * UI, fillColor: f.fill, fillOpacity: o.opacity || 0.5, interactive: !!f.name });
        if (f.name) pg.on("click", function (e) { if (!pickFor && !addMode) openArea(o, f, e.latlng); });
        shapes.addLayer(pg);
      } else if (f.t === "l") shapes.addLayer(L.polyline(f.c, { renderer: cv, color: f.stroke, weight: (f.w || 1) * UI, interactive: false }));
      else labels.addLayer(L.marker(f.c, { interactive: false, keyboard: false, icon: L.divIcon({ className: "", iconSize: [0, 0], html: '<span class="olbl" style="color:' + f.stroke + '">' + esc(f.name) + "</span>" }) }));
    });
    return { shapes: shapes, labels: labels, minZ: o.group === "특이사항" ? 14 : 17 };
  }
  function ovReset() { Object.keys(ovLayers).forEach(function (k) { map.removeLayer(ovLayers[k].shapes); map.removeLayer(ovLayers[k].labels); }); ovLayers = {}; }
  function ovApply() {
    /* 목록의 위쪽 층이 지도에서도 위에 오도록, 아래 층부터 다시 얹는다 */
    ((D && D.overlays) || []).slice().reverse().forEach(function (o) {
      var on = ovIsOn(o), g = ovLayers[o.id];
      if (on && !g) g = ovLayers[o.id] = ovBuild(o);
      if (!g) return;
      if (on) { map.removeLayer(g.shapes); g.shapes.addTo(map); if (map.getZoom() >= g.minZ) g.labels.addTo(map); else map.removeLayer(g.labels); }
      else { map.removeLayer(g.shapes); map.removeLayer(g.labels); }
    });
    legend();
  }
  /* 켜 둔 도면의 범례를 지도 왼쪽 위에 바로 보여 준다(제목을 누르면 접힘) */
  var lgFold = false;
  function legend() {
    var el = $("#legend"), on = ((D && D.overlays) || []).filter(function (o) { return o.legend && ovIsOn(o); });
    if (!on.length) { el.style.display = "none"; return; }
    el.style.display = "block"; el.className = lgFold ? "fold" : "";
    el.innerHTML = '<div class="lt">범례<span>' + (lgFold ? "펴기" : "접기") + "</span></div>" + (lgFold ? "" : on.map(function (o) {
      return "<h4>" + esc(o.name) + '</h4><div class="li">' + o.legend.map(function (l) { return '<span><b class="' + (l[2] || "") + '" style="background:' + l[1] + '"></b>' + esc(l[0]) + "</span>"; }).join("") + "</div>";
    }).join(""));
  }
  $("#legend").onclick = function (e) { if (e.target.closest(".lt")) { lgFold = !lgFold; legend(); } };
  map.on("zoomend", ovApply);
  function openArea(o, f, at) {
    areaAt = Date.now(); openId = null;
    sheet.innerHTML = '<div class="hd"><h2><em style="background:' + f.stroke + '">' + esc(o.name) + "</em>" + esc(f.name) + '</h2><button class="x" data-a="close">×</button></div><div class="bd">' +
      (me ? '<div class="dist">누른 곳까지 <b>' + fmtDist(dist(me, at)) + "</b> · " + bearing(me, at) + "</div>" : "") +
      '<dl class="kv">' + (f.info || []).map(function (kv) { return "<dt>" + esc(kv[0]) + "</dt><dd>" + esc(kv[1]) + "</dd>"; }).join("") + "</dl></div>";
    sheet.classList.add("on");
    sheet.onclick = function (e) { if (e.target.closest("[data-a=close]")) closeSheet(); };
  }
  $("#bOv").onclick = function () {
    if (!D) return;
    openId = null;
    var ovs = D.overlays || [], h = '<div class="hd"><h2>도면 켜고 끄기</h2><button class="x" data-a="close">×</button></div><div class="bd ovp">';
    if (!ovs.length) h += '<p class="empty">이 사업에는 넣어 둔 도면이 없습니다.</p>';
    ["특이사항", "기초도면", "참고"].forEach(function (grp) {
      var gs = ovs.filter(function (o) { return o.group === grp; }); if (!gs.length) return;
      h += "<h3>" + grp + "</h3>" + gs.map(function (o) {
        return '<label class="sw"><input type="checkbox" data-ov="' + o.id + '"' + (ovIsOn(o) ? " checked" : "") + "><i></i><span>" + esc(o.name) +
          (o.legend ? '<small>' + o.legend.map(function (l) { return '<b style="background:' + l[1] + '"></b>' + esc(l[0]); }).join(" ") + "</small>" : "") + "</span></label>";
      }).join("");
    });
    sheet.innerHTML = h + '<p class="empty">면을 누르면 이름과 면적이 뜹니다. 글자는 지도를 확대하면 나옵니다.</p></div>'; sheet.classList.add("on");
    sheet.onclick = function (e) { if (e.target.closest("[data-a=close]")) closeSheet(); };
    sheet.onchange = function (e) {
      var id = e.target.dataset && e.target.dataset.ov; if (!id) return;
      ovOn[id] = e.target.checked; localStorage.setItem(OVK, JSON.stringify(ovOn)); ovApply();
    };
  };
  function toSite() {
    if (!D) return;
    follow(false);
    if (bounds) map.fitBounds(bounds.pad(0.08)); else map.setView(D.center, 16);
  }
  $("#fSite").onclick = toSite;

  /* ---------- 자료 읽기 ---------- */
  fetch("data.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(start)
    .catch(function () {
      idb("pkg", "readonly", function (s) { return s.get(PID); }).then(function (p) { if (p) start(p); tryLocked(!!p); });
    });
  /* 암호로 잠긴 자료(data.enc): 암호를 한 번 넣으면 풀어서 이 기기에 저장한다. 형식은 작업도구\encrypt_field_data.ps1 참고 */
  function unlockRaw(buf, pw) {
    var u = new Uint8Array(buf), n = u.length, C = crypto.subtle;
    return C.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"])
      .then(function (k) { return C.deriveBits({ name: "PBKDF2", salt: u.slice(0, 16), iterations: 310000, hash: "SHA-256" }, k, 512); })
      .then(function (bits) {
        var b = new Uint8Array(bits);
        return Promise.all([C.importKey("raw", b.slice(0, 32), "AES-CBC", false, ["decrypt"]), C.importKey("raw", b.slice(32), { name: "HMAC", hash: "SHA-256" }, false, ["verify"])]);
      })
      .then(function (ks) {
        return C.verify("HMAC", ks[1], u.slice(n - 32), u.slice(0, n - 32)).then(function (ok) {
          if (!ok) throw new Error("암호가 맞지 않습니다");
          return C.decrypt({ name: "AES-CBC", iv: u.slice(16, 32) }, ks[0], u.slice(32, n - 32));
        });
      });
  }
  function unlock(buf, pw) { return unlockRaw(buf, pw).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); }); }
  /* 잠긴 자료가 서버에서 바뀌면(ETag) 저장해 둔 암호로 다시 풀어 새 자료로 바꾼다 */
  var MK = "field:" + PID + ":enc";
  function tryLocked(have) {
    var L = $("#load"), meta = {}, tag = "";
    try { meta = JSON.parse(localStorage.getItem(MK)) || {}; } catch (e) { }
    var save = function (p, pw) {
      localStorage.setItem(MK, JSON.stringify({ tag: tag, pw: pw }));
      return idb("pkg", "readwrite", function (s) { s.put(p, PID); }).then(function () { start(p); });
    };
    fetch("data.enc", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw 0;
      tag = r.headers.get("ETag") || r.headers.get("Last-Modified") || r.headers.get("Content-Length") || "";
      if (have && meta.tag && meta.tag === tag) return null;
      return r.arrayBuffer();
    }).then(function (buf) {
      if (!buf) return;
      if (meta.pw) return unlock(buf, meta.pw).then(function (p) { return save(p, meta.pw); }).catch(function () { if (!have) { meta.pw = ""; ask(buf); } });
      if (!have || !meta.tag) ask(buf);
    }).catch(function () { if (!have) L.classList.add("on"); });
    /* 잠금 화면: 숫자판(앱처럼). 문자 암호는 아래 「문자 암호 입력」으로 */
    function ask(buf) {
      var pin = "", busy = false, keys = "123456789".split("");
      L.className = "on lock";
      L.innerHTML = '<div class="lk"><div class="ic"><i></i></div><h1>현장조사</h1><p class="sub">사업 ' + esc(PID) + '</p>' +
        '<p id="pwMsg">암호를 입력하세요</p><div id="dots"></div>' +
        '<input id="pwTxt" type="password" autocomplete="off" autocapitalize="off" placeholder="암호" hidden>' +
        '<div class="pad">' + keys.map(function (k) { return '<button data-k="' + k + '">' + k + "</button>"; }).join("") +
        '<button data-k="del" class="fn">지움</button><button data-k="0">0</button><button data-k="ok" class="fn ok">확인</button></div>' +
        '<button class="alt" id="pwAlt">문자 암호 입력</button></div>';
      var msg = $("#pwMsg"), dots = $("#dots"), txt = $("#pwTxt");
      var paint = function () {
        var n = Math.max(4, pin.length), h = "";
        for (var d = 0; d < n; d++) h += "<i" + (d < pin.length ? ' class="f"' : "") + "></i>";
        dots.innerHTML = h;
      };
      var go = function (pw) {
        if (!pw || busy) return;
        busy = true; msg.textContent = "확인 중…"; msg.className = "";
        unlock(buf, pw).then(function (p) { return save(p, pw); }).catch(function (e) {
          busy = false; pin = ""; txt.value = ""; paint();
          msg.textContent = (e && e.message) || "열지 못했습니다"; msg.className = "bad";
          $(".lk", L).classList.remove("shake"); void L.offsetWidth; $(".lk", L).classList.add("shake");
          if (navigator.vibrate) navigator.vibrate(180);
        });
      };
      var key = function (k) {
        if (busy) return;
        if (k === "del") pin = pin.slice(0, -1);
        else if (k === "ok") return go(txt.hidden ? pin : txt.value);
        else if (pin.length < 12) pin += k;
        if (msg.className === "bad") { msg.textContent = "암호를 입력하세요"; msg.className = ""; }
        paint();
      };
      $(".pad", L).onclick = function (e) { var b = e.target.closest("button"); if (b) key(b.dataset.k); };
      $("#pwAlt").onclick = function () {
        txt.hidden = !txt.hidden; dots.style.display = txt.hidden ? "" : "none";
        L.classList.toggle("txt", !txt.hidden); this.textContent = txt.hidden ? "문자 암호 입력" : "숫자판으로";
        if (!txt.hidden) txt.focus();
      };
      txt.onkeydown = function (e) { if (e.key === "Enter") go(txt.value); };
      document.addEventListener("keydown", function (e) {
        if (!L.classList.contains("on") || !txt.hidden) return;
        if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === "Backspace") key("del"); else if (e.key === "Enter") key("ok");
      });
      paint();
      var m = /[#&]pw=([^&]+)/.exec(location.hash);
      if (m) { history.replaceState(null, "", location.pathname); go(decodeURIComponent(m[1])); }
    }
  }
  $("#load").addEventListener("click", function (e) { if (e.target.id === "bImport") $("#fPkg").click(); });
  $("#fPkg").onchange = function () {
    var f = this.files[0]; if (!f) return;
    f.text().then(function (t) {
      var p = JSON.parse(t);
      if (!p.spots || !p.center) throw new Error("현장조사 자료 파일이 아닙니다");
      if (p.id !== PID && !confirm("자료의 사업 번호(" + p.id + ")가 이 주소(" + PID + ")와 다릅니다. 그래도 불러올까요?")) return;
      return idb("pkg", "readwrite", function (s) { s.put(p, PID); }).then(function () { start(p); });
    }).catch(function (e) { alert("불러오지 못했습니다: " + e.message); });
    this.value = "";
  };

  /* ---------- 내 위치 ---------- */
  var me = null, meMarker = null, meCircle = null, following = false, firstFix = true, watchId = null;
  function follow(on) { following = on; $("#fMe").classList.toggle("on", on); }
  function gps(msg, err) { var g = $("#gps"); g.textContent = msg; g.classList.toggle("err", !!err); }
  function startGps() {
    if (!window.isSecureContext) { gps("위치 기능은 https 주소에서만 됩니다", true); return; }
    if (!navigator.geolocation) { gps("이 브라우저는 위치 기능이 없습니다", true); return; }
    gps("위치 찾는 중… (허용을 눌러 주세요)");
    if (watchId != null) navigator.geolocation.clearWatch(watchId);
    watchId = navigator.geolocation.watchPosition(function (p) {
      me = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, t: p.timestamp };
      var ll = [me.lat, me.lng];
      if (!meMarker) {
        meCircle = L.circle(ll, { radius: me.acc, color: "#1a73e8", weight: 1, fillOpacity: 0.12, interactive: false }).addTo(map);
        meMarker = L.marker(ll, { icon: L.divIcon({ className: "", html: '<div class="medot"></div>', iconSize: [22 * UI, 22 * UI], iconAnchor: [11 * UI, 11 * UI] }), zIndexOffset: 1000, interactive: false }).addTo(map);
      } else { meMarker.setLatLng(ll); meCircle.setLatLng(ll); meCircle.setRadius(me.acc); }
      var txt = "내 위치 오차 ±" + Math.round(me.acc) + "m";
      if (D && D.center) txt += " · 사업지 중심까지 " + fmtDist(dist(me, { lat: D.center[0], lng: D.center[1] }));
      gps(txt, false);
      if (following) map.setView(ll, Math.max(map.getZoom(), 17));
      firstFix = false;
      logPos();
      var de = openId && $(".dist", sheet), os = de && spotById(openId);
      if (os) de.innerHTML = distHtml(os);
    }, function (e) {
      if (me && e.code !== 1) return;
      gps(e.code === 1 ? "위치 권한이 꺼져 있습니다. 휴대폰·브라우저 설정에서 위치를 허용한 뒤 여기를 누르세요. (카카오톡 등 앱 안 화면이면 크롬·사파리로 여세요)" : e.code === 2 ? "위치를 잡지 못했습니다(GPS 신호 약함). 눌러서 다시 시도" : "위치 응답이 늦습니다. 눌러서 다시 시도", true);
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  }
  $("#fMe").onclick = function () {
    if (!me) { startGps(); return; }
    follow(!following);
    if (following) map.setView([me.lat, me.lng], Math.max(map.getZoom(), 17));
  };
  map.on("dragstart", function () { follow(false); });
  $("#gps").onclick = function () { if (!me || this.classList.contains("err")) startGps(); };
  /* 위치 수집: 이동 경로(15m마다)와 지점 방문(30m 안에 들어온 시각)을 이 기기에 기록한다 */
  function logPos() {
    if (me.acc > 50) return;
    var tr = edits.track, last = tr[tr.length - 1], ch = false;
    if (!last || dist(me, { lat: last[0], lng: last[1] }) >= 15) {
      tr.push([+me.lat.toFixed(6), +me.lng.toFixed(6), Math.round(me.t / 1000), Math.round(me.acc)]);
      if (tr.length > 6000) tr.shift();
      trackLine.addLatLng([me.lat, me.lng]); ch = true;
    }
    if (D && me.acc <= 30) allSpots().forEach(function (s) {
      if (s.lat != null && !edits.visits[s.id] && dist(me, s) <= 30) { visit(s.id); ch = false; }
    });
    if (ch) saveEdits();
  }
  function visit(id) {
    edits.visits[id] = { t: Date.now(), lat: +me.lat.toFixed(6), lng: +me.lng.toFixed(6), acc: Math.round(me.acc) };
    saveEdits(); draw();
  }
  function distHtml(s) {
    var v = edits.visits[s.id], a = [];
    if (s.lat != null && me) a.push("내 위치에서 <b>" + fmtDist(dist(me, s)) + "</b> · " + bearing(me, s));
    if (s.moved) a.push("현장 지정 위치");
    if (v) a.push('<span class="ok">방문 ' + hm(v.t) + "</span>");
    return a.join(" · ") || "위치 확인 전";
  }
  startGps();

  function dist(a, b) {
    var R = 6371008.8, r = Math.PI / 180, dy = (b.lat - a.lat) * r, dx = (b.lng - a.lng) * r;
    var h = Math.sin(dy / 2) * Math.sin(dy / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dx / 2) * Math.sin(dx / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function bearing(a, b) {
    var r = Math.PI / 180, y = Math.sin((b.lng - a.lng) * r) * Math.cos(b.lat * r);
    var x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lng - a.lng) * r);
    var d = (Math.atan2(y, x) / r + 360) % 360;
    return ["북", "북동", "동", "남동", "남", "남서", "서", "북서"][Math.round(d / 45) % 8] + "쪽 " + Math.round(d) + "°";
  }
  var fmtDist = function (m) { return m >= 1000 ? (m / 1000).toFixed(2) + "km" : Math.round(m) + "m"; };

  /* ---------- 지점 창 ---------- */
  var openId = null, sheet = $("#sheet");
  function closeSheet() { sheet.classList.remove("on"); openId = null; }
  function openSpot(id) {
    openId = id; renderSpot(id, false, true);
  }
  function renderSpot(id, keepScroll, pan) {
    var s = spotById(id); if (!s) return closeSheet();
    var c = catOf(s), top = keepScroll && $(".bd", sheet) ? $(".bd", sheet).scrollTop : 0;
    photosOf(id).then(function (mine) {
      if (openId !== id) return;
      var imgs = (s.images || []).map(function (im) { return typeof im === "string" ? { src: im, cap: "" } : im; })
        .concat((mine || []).map(function (p) { return { src: URL.createObjectURL(p.blob), cap: p.cap, key: p.key }; }));
      var h = '<div class="hd"><h2><em style="background:' + c.color + '">' + esc(c.label) + "</em>" + esc(s.name) + '</h2><button class="x" data-a="close">×</button></div><div class="bd">';
      h += '<div class="strip">' + imgs.map(function (im, i) { return '<div class="ph" data-i="' + i + '"><img src="' + esc(im.src) + '" alt="">' + (im.cap ? "<small>" + esc(im.cap) + "</small>" : "") + "</div>"; }).join("") +
        '<button class="add" data-a="photo"><b>＋</b>사진 추가</button></div>';
      h += '<div class="dist">' + distHtml(s) + "</div>";
      if (s.lat == null) h += '<div class="warn">좌표가 없어 아직 지도에 표시되지 않았습니다. 현장에 서서 「내 위치로 지정」을 누르세요.</div>';
      if (s.approx && !s.moved) h += '<div class="warn">위치도 그림에서 읽은 대략 위치(' + (s.cat === "gview" ? "오차 수 m, 방향 부채꼴도 대략" : "오차 수십 m") + '). 실제 촬영 지점에서 「내 위치로 지정」을 누르면 바로잡힙니다.</div>';
      h += '<dl class="kv">' + (s.info || []).map(function (kv) { return "<dt>" + esc(kv[0]) + "</dt><dd>" + esc(kv[1]) + "</dd>"; }).join("") +
        (s.lat != null ? "<dt>경위도</dt><dd>" + s.lat.toFixed(6) + ", " + s.lng.toFixed(6) + "</dd>" : "") + "</dl>";
      h += '<div class="btns"><button class="btn" data-a="here">내 위치로 지정</button><button class="btn" data-a="pick">지도에서 지정</button>' +
        (s.moved ? '<button class="btn d" data-a="reset">지정 취소</button>' : "") + (s.added ? '<button class="btn d" data-a="del">지점 삭제</button>' : "") + "</div>";
      sheet.innerHTML = h + "</div>"; sheet.classList.add("on"); $(".bd", sheet).scrollTop = top;
      if (pan && s.lat != null) {
        var sz = map.getSize(), pt = map.latLngToContainerPoint([s.lat, s.lng]);
        map.panBy([pt.x - sz.x / 2, pt.y - Math.max(60, (sz.y - sheet.offsetHeight * UI) / 2)]);
      }
      sheet.onclick = function (e) {
        var ph = e.target.closest(".ph"); if (ph) return view(imgs, +ph.dataset.i, id);
        var a = (e.target.closest("[data-a]") || {}).dataset; if (!a) return;
        if (a.a === "close") closeSheet();
        else if (a.a === "go") { closeSheet(); map.setView([s.lat, s.lng], 18); }
        else if (a.a === "photo") { photoFor = id; $("#fPhoto").click(); }
        else if (a.a === "here") { if (!me) return alert("아직 내 위치를 잡지 못했습니다."); if (me.acc > 30 && !confirm("현재 위치 오차가 ±" + Math.round(me.acc) + "m입니다. 그래도 지정할까요?")) return; visit(id); setPos(id, me.lat, me.lng); }
        else if (a.a === "pick") { pickFor = id; closeSheet(); hint("지도를 눌러 「" + s.name + "」 위치를 지정하세요"); }
        else if (a.a === "reset") { delete edits.pos[id]; saveEdits(); draw(); renderSpot(id); }
        else if (a.a === "del" && confirm("이 지점을 삭제할까요? 붙인 사진은 기기에 남습니다.")) { edits.added = edits.added.filter(function (x) { return x.id !== id; }); delete edits.pos[id]; saveEdits(); closeSheet(); draw(); }
      };
    });
  }
  function setPos(id, lat, lng) { edits.pos[id] = [+lat.toFixed(7), +lng.toFixed(7)]; saveEdits(); draw(); openSpot(id); }

  /* ---------- 위치 지정·지점 추가 ---------- */
  var pickFor = null, addMode = false;
  function hint(t) { var h = $("#hint"); h.textContent = t || ""; h.style.display = t ? "block" : "none"; }
  $("#fEdit").onclick = function () {
    addMode = !addMode; pickFor = null; this.classList.toggle("on", addMode);
    hint(addMode ? "지도를 눌러 새 지점을 추가하세요 (다시 누르면 끝)" : "");
  };
  map.on("click", function (e) {
    if (pickFor) { var id = pickFor; pickFor = null; hint(""); setPos(id, e.latlng.lat, e.latlng.lng); return; }
    if (!addMode) { if (Date.now() - areaAt > 350 && sheet.classList.contains("on")) closeSheet(); return; }
    var keys = Object.keys(D.categories), msg = "종류 번호를 고르세요\n" + keys.map(function (k, i) { return (i + 1) + ". " + D.categories[k].label; }).join("\n");
    var n = +prompt(msg, "3"); if (!n || !keys[n - 1]) return;
    var name = prompt("지점 이름", D.categories[keys[n - 1]].label + " " + ((edits.added || []).length + 1)); if (!name) return;
    var s = { id: "a" + Date.now(), cat: keys[n - 1], label: "+", name: name, lat: +e.latlng.lat.toFixed(7), lng: +e.latlng.lng.toFixed(7), info: [["비고", "현장에서 추가"]], images: [], added: true };
    edits.added = (edits.added || []).concat([s]); saveEdits(); draw(); openSpot(s.id);
  });

  /* ---------- 사진 ---------- */
  var photoFor = null;
  function shrink(file) {
    return new Promise(function (res) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 2400 / Math.max(im.width, im.height)), cv = document.createElement("canvas");
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(u);
        cv.toBlob(function (b) { res(b || file); }, "image/jpeg", 0.88);
      };
      im.onerror = function () { URL.revokeObjectURL(u); res(file); };
      im.src = u;
    });
  }
  $("#fPhoto").onchange = function () {
    var files = [].slice.call(this.files), id = photoFor; this.value = "";
    if (!files.length || !id) return;
    Promise.all(files.map(function (f) {
      return shrink(f).then(function (b) {
        var d = new Date(), cap = (d.getMonth() + 1) + "/" + d.getDate() + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
        return idb("photos", "readwrite", function (s) { s.add({ spot: PID + "/" + id, blob: b, cap: cap, name: f.name, t: Date.now(), at: me ? [me.lat, me.lng, Math.round(me.acc)] : null }); });
      });
    })).then(function () { return photoCounts(); }).then(function (m) { counts = m; draw(); if (openId === id) renderSpot(id); })
      .catch(function (e) { alert("사진을 저장하지 못했습니다: " + (e && e.message || e)); });
  };

  var V = { list: [], i: 0, spot: null };
  /* 비교 보기: 위 = 보고서 사진(눌러서 바꿈), 아래 = 지금 고른 사진(이전·다음으로 바꿈) */
  function view(list, i, spot) {
    var mine = list[i] && list[i].key, rep = list.some(function (x) { return !x.key; });
    V = { list: list, i: i, spot: spot, a: 0, cmp: !!(spot && mine && rep) };
    $("#viewer").classList.add("on"); show();
  }
  function show() {
    var im = V.list[V.i]; if (!im) return $("#viewer").classList.remove("on");
    var box = $("#vimg"), many = V.list.length > 1, cmp = V.cmp && many;
    if (cmp) {
      if (V.a === V.i) V.a = (V.i + 1) % V.list.length;
      var top = V.list[V.a], pane = function (x, who, tip) { return '<div class="pn" data-p="' + who + '"><img src="' + esc(x.src) + '" alt=""><small>' + esc((x.cap || "사진") + tip) + "</small></div>"; };
      box.className = "img c"; box.innerHTML = pane(top, "a", many && V.list.length > 2 ? " · 눌러서 바꾸기" : "") + pane(im, "b", "");
    } else { box.className = "img"; box.innerHTML = '<img alt="">'; $("img", box).src = im.src; }
    $("#vzoom").textContent = "확대"; $("#vzoom").style.display = cmp ? "none" : "";
    $("#vcmp").style.display = many ? "" : "none"; $("#vcmp").classList.toggle("on", cmp);
    $("#vcap").textContent = (V.i + 1) + " / " + V.list.length + (im.cap ? "  " + im.cap : "");
    $("#vdel").style.display = im.key ? "" : "none";
  }
  $("#vclose").onclick = function () { $("#viewer").classList.remove("on"); };
  var tx = null;
  $("#vimg").addEventListener("touchstart", function (e) { tx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  $("#vimg").addEventListener("touchend", function (e) {
    if (tx == null || this.classList.contains("z")) return;
    var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) $(dx < 0 ? "#vnext" : "#vprev").click();
  });
  $("#vprev").onclick = function () { V.i = (V.i - 1 + V.list.length) % V.list.length; show(); };
  $("#vnext").onclick = function () { V.i = (V.i + 1) % V.list.length; show(); };
  $("#vcmp").onclick = function () { V.cmp = !V.cmp; show(); };
  $("#vimg").addEventListener("click", function (e) {
    var p = e.target.closest(".pn"); if (!p || p.dataset.p !== "a") return;
    do { V.a = (V.a + 1) % V.list.length; } while (V.a === V.i && V.list.length > 1);
    show();
  });
  $("#vzoom").onclick = function () { var z = $("#vimg").classList.toggle("z"); this.textContent = z ? "맞춤" : "확대"; };
  $("#vdel").onclick = function () {
    var im = V.list[V.i]; if (!im || !im.key || !confirm("이 사진을 삭제할까요?")) return;
    idb("photos", "readwrite", function (s) { s.delete(im.key); }).then(photoCounts).then(function (m) {
      counts = m; draw(); $("#viewer").classList.remove("on"); if (V.spot) renderSpot(V.spot);
    });
  };

  /* ---------- 목록·자료 ---------- */
  $("#bList").onclick = function () {
    if (!D) return;
    openId = null;
    var h = '<div class="hd"><h2>지점 목록</h2><button class="x" data-a="close">×</button></div><div class="bd list">';
    Object.keys(D.categories).forEach(function (k) {
      var ss = allSpots().filter(function (s) { return s.cat === k; }); if (!ss.length) return;
      h += "<h3>" + esc(D.categories[k].label) + " " + ss.length + "</h3>" + ss.map(function (s) {
        var n = (counts[s.id] || 0) + (s.images || []).length;
        return '<div class="row" data-id="' + s.id + '"><i style="background:' + D.categories[k].color + '">' + esc(s.label || "") + "</i><span>" + esc(s.name) + "</span>" +
          (s.lat == null ? '<small class="no">위치 미지정</small>' : "<small>" + (me ? fmtDist(dist(me, s)) + " · " : "") + "사진 " + n + (edits.visits[s.id] ? " · 방문 " + hm(edits.visits[s.id].t).split(" ")[1] : "") + "</small>") + "</div>";
      }).join("");
    });
    sheet.innerHTML = h + "</div>"; sheet.classList.add("on");
    sheet.onclick = function (e) {
      if (e.target.closest("[data-a=close]")) return closeSheet();
      var r = e.target.closest(".row"); if (r) openSpot(r.dataset.id);
    };
  };
  $("#bMenu").onclick = function () {
    openId = null;
    sheet.innerHTML = '<div class="hd"><h2>자료</h2><button class="x" data-a="close">×</button></div><div class="bd">' +
      '<div class="btns"><button class="btn" data-a="imp">자료 파일 불러오기</button><button class="btn" data-a="exp">현장 기록 내보내기</button>' + (D && D.qfield ? '<button class="btn" data-a="qf">QField 파일 받기(.zip)</button>' : "") + '</div>' +
      '<p class="empty">현장에서 지정한 위치, 추가한 지점, 찍은 사진, 이동 경로(점선)와 지점 방문 시각은 이 휴대폰 안에만 저장됩니다. 「현장 기록 내보내기」는 이 기록(사진 제외)을 파일로 저장합니다. 이동 경로 ' + edits.track.length + '점, 방문 ' + Object.keys(edits.visits).length + '곳.' +
      (D && D.source ? "<br><br>자료 출처: " + esc(D.source) : "") + "</p></div>";
    sheet.classList.add("on");
    sheet.onclick = function (e) {
      var a = (e.target.closest("[data-a]") || {}).dataset; if (!a) return;
      if (a.a === "close") closeSheet();
      else if (a.a === "imp") $("#fPkg").click();
      else if (a.a === "qf") {
        var pw = "", btn = e.target.closest("[data-a]"); try { pw = (JSON.parse(localStorage.getItem(MK)) || {}).pw || ""; } catch (x) { }
        if (!pw) return alert("암호로 연 뒤에 받을 수 있습니다.");
        if (inapp) {
          var ib = document.createElement("div"); ib.className = "dl";
          ib.innerHTML = "<b>이 화면(앱 안 화면)에서는 파일 저장이 막혀 있습니다</b>" + (inapp.ext ? '<a class="btn p" href="' + inapp.ext + '">' + inapp.name + "으로 열어서 받기</a>" : "") +
            "<small>" + inapp.name + "에서 암호를 한 번 입력한 뒤 「자료 → QField 파일 받기」를 누르세요." + (inapp.ext ? "" : " 화면 메뉴의 「다른 브라우저로 열기」를 쓰세요.") + "</small>";
          btn.parentNode.insertBefore(ib, btn.nextSibling); btn.style.display = "none"; return;
        }
        btn.textContent = "받는 중…";
        fetch(D.qfield, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("파일이 아직 올라와 있지 않습니다"); return r.arrayBuffer(); })
          .then(function (b) { return unlockRaw(b, pw); })
          .then(function (pt) {
            /* 자동 내려받기는 막는 브라우저가 많아, 준비된 파일을 사용자가 직접 누르는 링크와 공유 버튼으로 내놓는다 */
            var name = "fieldsurvey_" + PID + "_qfield.zip", file = null, box = document.createElement("div");
            try { file = new File([pt], name, { type: "application/zip" }); } catch (x) { }
            box.className = "dl";
            box.innerHTML = "<b>QField 파일 준비됨 (" + (pt.byteLength / 1048576).toFixed(1) + 'MB)</b><a class="btn p" download="' + name + '">휴대폰에 저장</a>' +
              (file && navigator.canShare && navigator.canShare({ files: [file] }) ? '<button class="btn" data-a="qfs">공유 · QField로 보내기</button>' : "") +
              "<small>저장이 안 되면 크롬(안드로이드)·사파리(아이폰)로 이 주소를 열어 다시 해 보세요. 카카오톡 안 화면에서는 파일 저장이 막힙니다.</small>";
            $("a", box).href = URL.createObjectURL(new Blob([pt], { type: "application/octet-stream" }));
            var sb = $("[data-a=qfs]", box);
            if (sb) sb.onclick = function (ev) { ev.stopPropagation(); navigator.share({ files: [file], title: name }).catch(function () { }); };
            btn.parentNode.insertBefore(box, btn.nextSibling); btn.style.display = "none";
          }).catch(function (x) { btn.textContent = "QField 파일 받기(.zip)"; alert("받지 못했습니다: " + (x && x.message || x)); });
      }
      else if (a.a === "exp") {
        var out = { project: PID, name: D && D.name, exported: new Date().toISOString(), positions: edits.pos, added: edits.added, visits: edits.visits, track: edits.track, spots: D ? allSpots().map(function (s) { return { id: s.id, name: s.name, cat: s.cat, lat: s.lat, lng: s.lng, photos: counts[s.id] || 0 }; }) : [] };
        var a2 = document.createElement("a");
        a2.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
        a2.download = "현장기록_" + PID + "_" + new Date().toISOString().slice(0, 10) + ".json"; a2.click();
      }
    };
  };
})();
