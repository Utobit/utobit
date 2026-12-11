// 이레 업무판 — 폰 웹(utobit.net/ereai)용 저장소 함수. 사무실 PC가 꺼져 있어도 폰이 볼 수 있게 한다.
// - 사무실 PC 업무판이 켜져 있으면 현황·일정·채팅·폴더 목록을 여기에 올리고(sync/push), 폰에서 넣은 것을 가져간다(sync/pull·ack).
// - 폰은 허가된 기기(쿠키 토큰의 해시가 PC에서 허가된 목록에 있음)만 쓴다. 기기 허가는 PC 업무판에서 한다.
// - PC 동기화 키는 PC에만 있고, 여기에는 그 해시만 둔다.
import { getStore } from "@netlify/blobs";
import { createHash, createHmac, randomBytes } from "node:crypto";

const SYNC_HASH = "ad5940146e2cecdc23bcc334608bac7e976b3220a42be4b9575f245fbbc3ccc1";
const ONLINE_MS = 3 * 60 * 1000;        // PC가 3분 안에 올렸으면 '켜져 있음'
const CHUNK_MAX = 4 * 1024 * 1024 + 1024; // 파일 조각 하나 최대(4MB)
const PARTS_MAX = 25;                    // 조각 25개 = 100MB
const BAD_EXT = /\.(exe|bat|cmd|ps1|vbs|js|msi|scr|lnk)$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", ...h } });
const fail = (s, m) => J({ ok: false, error: m }, s);
const sha = t => createHash("sha256").update(t, "utf8").digest("hex");
const cookie = (req, n) => {
  for (const p of (req.headers.get("cookie") || "").split(/;\s*/)) { const i = p.indexOf("="); if (i > 0 && p.slice(0, i) === n) return decodeURIComponent(p.slice(i + 1)); }
  return "";
};
const newId = () => Date.now().toString(36).padStart(9, "0") + "-" + randomBytes(5).toString("hex");
const str = (v, n) => String(v ?? "").trim().slice(0, n);
// 일정에서 바꿀 수 있는 값만
const pick = o => { const p = {}; for (const k of ["date", "end", "text", "kind", "project", "done"]) if (o[k] !== undefined && o[k] !== "" || (k === "end" && o[k] === "")) p[k] = o[k]; return p; };
const store = () => getStore({ name: "ereai", consistency: "strong" });
async function readJson(req) { try { return await req.json(); } catch { return {}; } }
async function listKeys(st, prefix) { const { blobs } = await st.list({ prefix }); return blobs.map(b => b.key).sort(); }
async function queue(st) {
  const out = [];
  for (const k of await listKeys(st, "q/")) { const v = await st.get(k, { type: "json" }); if (v) out.push({ key: k, ...v }); }
  return out;
}
async function pcInfo(st) {
  const m = (await st.get("meta", { type: "json" })) || {};
  return { at: m.at || 0, online: !!m.at && Date.now() - m.at < ONLINE_MS };
}

export default async (req) => {
  const url = new URL(req.url), r = url.searchParams.get("r") || "", m = req.method;
  if (m === "POST" && req.headers.get("x-eray") !== "1") return fail(403, "잘못된 요청");
  const st = store();

  // ---------------- 사무실 PC ----------------
  if (r.startsWith("sync/")) {
    if (sha(req.headers.get("x-eray-sync") || "") !== SYNC_HASH) return fail(401, "동기화 키가 틀립니다");
    if (r === "sync/push" && m === "POST") {
      const o = await readJson(req);
      for (const k of ["status", "schedules", "folders", "chat"]) if (o[k]) await st.setJSON("snap/" + k, o[k]);
      if (Array.isArray(o.devices)) {
        const list = o.devices.map(d => ({ id: str(d.id, 20), name: str(d.name, 30), hash: str(d.hash, 64), status: str(d.status, 10) })).filter(d => d.hash);
        await st.setJSON("devices", list);
        const known = new Set(list.map(d => d.hash));
        for (const k of await listKeys(st, "req/")) if (known.has(k.slice(4))) await st.delete(k);
      }
      if (o.ticketSecret) await st.set("ticketsecret", String(o.ticketSecret).slice(0, 200));
      await st.setJSON("meta", { at: Date.now(), pc: str(o.pc, 40), live: /^https:\/\/[\w.-]+$/.test(o.live || "") ? o.live : "" });
      return J({ ok: true });
    }
    if (r === "sync/pull") {
      const pending = [];
      for (const k of await listKeys(st, "req/")) { const v = await st.get(k, { type: "json" }); if (v) pending.push(v); }
      return J({ ok: true, queue: await queue(st), pending });
    }
    if (r === "sync/file") {
      const k = url.searchParams.get("key") || "";
      if (!k.startsWith("f/")) return fail(400, "잘못된 키");
      const b = await st.get(k, { type: "arrayBuffer" });
      if (!b) return fail(404, "없음");
      return new Response(b, { headers: { "content-type": "application/octet-stream", "cache-control": "no-store" } });
    }
    if (r === "sync/ack" && m === "POST") {
      const o = await readJson(req);
      for (const e of (Array.isArray(o.items) ? o.items : (o.keys || []))) {
        const k = typeof e === "string" ? e : e && e.key, rev = e && typeof e === "object" ? e.rev : "";
        if (typeof k !== "string" || !k.startsWith("q/")) continue;
        const v = await st.get(k, { type: "json" });
        if (v && rev && v.rev && v.rev !== rev) continue;   // PC가 가져간 뒤 폰에서 또 고침 → 남겨 두고 다음에 다시
        if (v && v.type === "upload") for (const fk of await listKeys(st, "f/" + v.id + "/")) await st.delete(fk);
        await st.delete(k);
      }
      return J({ ok: true });
    }
    return fail(404, "없는 주소");
  }

  // ---------------- 폰 ----------------
  const tok = cookie(req, "eray_dev"), h = tok ? sha(tok) : "";
  let dev = null;
  if (h) {
    dev = ((await st.get("devices", { type: "json" })) || []).find(d => d.hash === h) || null;
    if (!dev) dev = await st.get("req/" + h, { type: "json" });
  }
  if (r === "me") {
    const pc = await pcInfo(st);
    return J(dev ? { ok: true, status: dev.status, name: dev.name, pc } : { ok: true, status: "none", pc });
  }
  if (r === "request") {
    if (m !== "POST") return fail(405, "POST만");
    const o = await readJson(req), name = str(o.name, 30);
    if (!name) return fail(400, "기기 이름을 적으세요");
    if ((await listKeys(st, "req/")).length >= 20) return fail(429, "허가 대기가 너무 많습니다. PC에서 먼저 정리하세요.");
    const t = randomBytes(32).toString("base64url"), th = sha(t);
    await st.setJSON("req/" + th, { id: randomBytes(5).toString("hex"), name, ua: str(req.headers.get("user-agent"), 160), hash: th, status: "pending", created: new Date().toISOString() });
    return J({ ok: true, status: "pending" }, 200, { "set-cookie": `eray_dev=${t}; Max-Age=31536000; Path=/; HttpOnly; Secure; SameSite=Strict` });
  }
  if (!dev) return fail(401, "허가되지 않은 기기입니다");
  if (dev.status !== "active") return fail(403, dev.status === "pending" ? "PC에서 허가를 기다리는 중입니다" : "이 기기는 차단되었습니다");

  const snap = async k => {
    const v = await st.get("snap/" + k, { type: "json" });
    if (!v) throw Object.assign(new Error("아직 사무실 PC에서 올린 자료가 없습니다. PC 업무판이 켜지면 보입니다."), { code: 503 });
    return v;
  };
  try {
    if (r === "status") return J({ ...(await snap("status")), ok: true, pc: await pcInfo(st) });
    if (r === "folders") return J({ ...(await snap("folders")), ok: true, pc: await pcInfo(st) });
    if (r === "schedules") {
      const s = await snap("schedules"), q = await queue(st);
      const items = (s.items || []).map(x => ({ ...x }));
      // 원본 두 곳(PC·utobit): 내 일정은 여기서 바로 확정해 보여 주고, PC가 켜지면 PC 원본에 들어감(나중에 바꾼 쪽 우선)
      const own = it => (s.owners || []).find(o => o.key === (it.owner || "")) || { who: "나" };
      for (const it of q) {
        const x = it.id ? items.find(y => y.id === it.id && (y.owner || "") === (it.owner || "")) : null;
        if (it.type === "set" && x) {
          if (it.deleted) x.deleted = true;
          else Object.assign(x, pick(it.f || {}));
        }
        // 팀원 달력 요청(그 사람 PC가 반영)
        if (it.type === "done" && x) { x.done = !x.done; x.waiting = true; }
        if (it.type === "delete" && x) { x.deleted = true; }
        if (it.type === "edit" && x) Object.assign(x, { date: it.date, end: it.end, text: it.text, kind: it.kind, waiting: true });
        if (it.type === "schedule") {
          const mine = !it.owner;
          items.push({ id: mine ? it.nid || "" : "", owner: it.owner || "", date: it.date, end: it.end, project: it.owner ? own(it).who + "·" + it.project : it.project, rawProject: it.project, text: it.text, kind: it.kind, done: !!it.done, basis: mine ? "폰에서 넣음" : "폰에서 넣음(그 사람 PC가 켜지면 반영)", mine, waiting: !mine });
        }
      }
      return J({ ...s, ok: true, items: items.filter(x => !x.deleted), pc: await pcInfo(st) });
    }
    if (r === "schedule" || r === "schedule/edit" || r === "schedule/done" || r === "schedule/delete") {
      if (m !== "POST") return fail(405, "POST만");
      const o = await readJson(req), owner = str(o.owner, 80), id = str(o.id, 20), at = new Date().toISOString();
      const isSet = r === "schedule" || r === "schedule/edit";
      let date = "", end = "", text = "";
      if (isSet) {
        date = str(o.date, 10); end = str(o.end, 10); text = str(o.text, 200);
        if (!DATE.test(date)) return fail(400, "날짜는 yyyy-MM-dd 형식이어야 합니다");
        if (end && (!DATE.test(end) || end <= date)) return fail(400, "끝 날짜가 잘못되었습니다");
        if (!text) return fail(400, "일정 내용이 비었습니다");
      }
      if (r !== "schedule" && !id) return fail(400, "id가 없습니다");
      const fields = { date, end, text, kind: str(o.kind, 20) }; if (str(o.project, 60)) fields.project = str(o.project, 60);
      // 팀원 달력: 예전처럼 요청을 남김(그 사람 PC가 켜지면 반영)
      if (owner) {
        const type = r === "schedule" ? "schedule" : r.slice(9);
        await st.setJSON("q/" + newId(), { type, id, owner, ...fields, dev: dev.name, at, rev: newId() });
        return J({ ok: true, queued: true });
      }
      // 내 일정 — 새로 넣기
      if (r === "schedule") {
        await st.setJSON("q/" + newId(), { type: "schedule", nid: "n" + randomBytes(6).toString("hex"), owner: "", ...fields, done: false, dev: dev.name, at, rev: newId() });
        return J({ ok: true });
      }
      const q = await queue(st);
      // 폰에서 넣고 PC에 아직 안 들어간 일정: 그 넣기 요청 자체를 고침
      if (id.startsWith("n")) {
        const a = q.find(x => x.type === "schedule" && x.nid === id);
        if (!a) return fail(409, "그 일정이 이미 PC에 들어갔습니다. 새로고침하세요.");
        const { key, ...v } = a;
        if (r === "schedule/delete") { await st.delete(key); return J({ ok: true }); }
        if (r === "schedule/done") v.done = !v.done; else Object.assign(v, fields);
        await st.setJSON(key, { ...v, dev: dev.name, at, rev: newId() });
        return J({ ok: true });
      }
      // PC 원본에 있는 일정: 그 일정의 바뀐 값 하나로 모아 둠(여러 번 고쳐도 마지막 값)
      const s = (await st.get("snap/schedules", { type: "json" })) || {};
      const base = (s.items || []).find(y => y.id === id && !y.owner);
      if (!base) return fail(409, "그 일정을 찾지 못했습니다(그사이 PC에서 바뀜). 새로고침하세요.");
      const prev = q.find(x => x.type === "set" && x.id === id);
      const key = prev ? prev.key : "q/" + newId();
      const f = { ...(prev ? prev.f : {}) };
      const cur = { ...pick(base), ...f };
      if (r === "schedule/edit") Object.assign(f, fields);
      if (r === "schedule/done") f.done = !cur.done;
      await st.setJSON(key, { type: "set", id, base: pick(base), f, deleted: r === "schedule/delete", dev: dev.name, at, rev: newId() });
      return J({ ok: true });
    }
    if (r === "chat") {
      if (m === "POST") {
        const o = await readJson(req), text = str(o.text, 2000);
        if (!text) return fail(400, "내용이 비었습니다");
        await st.setJSON("q/" + newId(), { type: "chat", project: str(o.project, 60), text, dev: dev.name, at: new Date().toISOString() });
        return J({ ok: true });
      }
      const pr = url.searchParams.get("project") || "";
      const c = (await st.get("snap/chat", { type: "json" })) || { sent: [], replies: [] };
      const sent = (c.sent || []).filter(x => !pr || x.project === pr);
      for (const it of await queue(st)) if (it.type === "chat" && (!pr || it.project === pr)) sent.push({ time: it.at.replace("T", " ").slice(0, 19) + " (PC 켜지면 전달)", project: it.project, text: it.text });
      const replies = (c.replies || []).filter(x => !pr || x.project === pr);
      return J({ ok: true, sent: sent.slice(-40), replies: replies.slice(-40), pc: await pcInfo(st) });
    }
    if (r === "ticket") {
      // 큰 파일은 사무실 PC로 바로(→ 나스). PC가 켜져 있을 때만 6시간짜리 표를 준다
      const meta = (await st.get("meta", { type: "json" })) || {}, sec = await st.get("ticketsecret");
      if (!meta.at || Date.now() - meta.at > ONLINE_MS || !meta.live || !sec) return J({ ok: true, url: "" });
      const exp = Date.now() + 6 * 3600 * 1000, body = h + "." + exp;
      return J({ ok: true, url: meta.live, ticket: body + "." + createHmac("sha256", sec).update(body, "utf8").digest("hex") });
    }
    if (r === "upload") {
      if (m !== "POST") return fail(405, "POST만");
      const p = url.searchParams, name = str(p.get("name"), 120), id = str(p.get("id"), 40);
      const part = parseInt(p.get("part") || "0", 10), total = parseInt(p.get("total") || "1", 10), size = parseInt(p.get("size") || "0", 10);
      if (!name || !/^[\w-]{8,40}$/.test(id)) return fail(400, "잘못된 요청");
      if (BAD_EXT.test(name)) return fail(400, "실행 파일은 올릴 수 없습니다");
      if (!(total >= 1 && total <= PARTS_MAX && part >= 0 && part < total)) return fail(413, "너무 큽니다(최대 100MB)");
      const b = await req.arrayBuffer();
      if (b.byteLength > CHUNK_MAX) return fail(413, "조각이 너무 큽니다");
      await st.set(`f/${id}/${String(part).padStart(3, "0")}`, b);
      if (part === total - 1) await st.setJSON("q/" + newId(), { type: "upload", id, project: str(p.get("project"), 60), name, total, size, dev: dev.name, at: new Date().toISOString() });
      return J({ ok: true, size, part, total });
    }
  } catch (e) { return fail(e.code || 500, e.message); }
  return fail(404, "없는 주소");
};
