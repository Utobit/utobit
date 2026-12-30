// 입찰알림시스템 AI 전략자료. 화면은 요청만 남기고(ask·get), 사무실 PC의 ipchal_report.py 가 가져가 써서 돌려준다(job·done).
// 화면 쪽은 허용한 PC(브라우저 표식)만, 하루 10건. 허용은 사무실 PC의 bid_allow.py 로만 한다.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual, createHash, randomUUID } from "node:crypto";
import { DAY_MAX, SYSTEM, pack, hex, okTok, code, today } from "../bid-lib/report.mjs";
const SYNC_HASH = "9a7516c2c3864e624641c8cef451611c0e174fff4c7230727acd80d61dd29ebb";
const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const NO = /^[\w-]{4,40}$/, RUN_MAX = 12 * 6e4, num = (v, a, b) => typeof v === "number" && v > a && v < b ? v : null;
export default async (req) => {
  if (req.method !== "POST") return J({ ok: false }, 404);
  const sync = timingSafeEqual(createHash("sha256").update(req.headers.get("x-bid-sync") || "").digest(), Buffer.from(SYNC_HASH, "hex"));
  const t = await req.text(); let o; if (t.length > (sync ? 6e4 : 3000)) return J({ ok: false }, 400);
  try { o = JSON.parse(t); } catch { return J({ ok: false }, 400); }
  const st = getStore({ name: "bid-report", consistency: "strong" }), get = k => st.get(k, { type: "json" }), used = async () => (await st.list({ prefix: `day/${today()}/` })).blobs.length;
  if (["allow", "job", "done"].includes(o.r) && !sync) return J({ ok: false }, 401);
  if (o.r === "allow") {
    const L = await Promise.all((await st.list({ prefix: "pc/" })).blobs.map(async b => ({ k: b.key, ...(await get(b.key)) })));
    if (o.code) { const x = L.find(x => x.code === String(o.code).toUpperCase()); if (!x) return J({ ok: false, err: "그 코드의 PC가 없습니다" }); const { k, ...v } = x; if (o.off) await st.delete(k); else await st.setJSON(k, { ...v, ok: true, name: String(o.name || v.name || "").slice(0, 30) }); return J({ ok: true, code: v.code }); }
    return J({ ok: true, seen: (await get("seen"))?.t || 0, today: await used(), L: L.map(({ k, ...v }) => v) });
  }
  if (o.r === "job") {  // 가장 먼저 들어온 요청 하나를 내준다
    const s = await get("seen"); if (!s || Date.now() - s.t > 4 * 6e4) await st.setJSON("seen", { t: Date.now() });
    const Q = []; for (const b of (await st.list({ prefix: "q/" })).blobs) { const no = b.key.slice(2), x = await get("rep/" + no); if (x?.s === "wait" || x?.s === "run" && Date.now() - x.t > RUN_MAX) Q.push({ no, x }); else if (x?.s !== "run") await st.delete(b.key); }
    if (o.peek || !Q.length) return J({ ok: true, n: Q.length });
    const { no, x } = Q.sort((a, b) => a.x.t - b.x.t)[0], D = await getStore({ name: "bid", consistency: "strong" }).get("data", { type: "json" }), p = D && pack(D, no, x.my, x.d);
    if (!p) { await st.setJSON("rep/" + no, { s: "fail", t: Date.now(), err: "공고 자료를 찾지 못했습니다" }); await st.delete("q/" + no); if (x.slot) await st.delete(x.slot); return J({ ok: true, n: Q.length - 1 }); }
    const id = randomUUID(); await st.setJSON("rep/" + no, { ...x, s: "run", t: Date.now(), id, at: D.at });
    return J({ ok: true, n: Q.length, job: { no, id, nm: p.nm, org: p.org, system: SYSTEM, text: p.text } });
  }
  if (!["ask", "get", "done"].includes(o.r) || !NO.test(o.no || "")) return J({ ok: false }, 400);
  const rk = "rep/" + o.no;
  if (o.r === "done") {
    const x = await get(rk); if (x?.id !== o.id || x.s !== "run") return J({ ok: false, err: "이미 끝났거나 다시 요청된 건" }, 409);
    if (o.md) await st.setJSON(rk, { s: "done", t: Date.now(), at: x.at, md: String(o.md) });
    else { await st.setJSON(rk, { s: "fail", t: Date.now(), err: String(o.err || "작성 중 오류가 났습니다").slice(0, 200) }); if (x.slot) await st.delete(x.slot); }  // 실패한 건은 하루 건수에서 뺀다
    await st.delete("q/" + o.no); return J({ ok: true });
  }
  if (!okTok(o.tok)) return J({ ok: false }, 400);
  const pk = "pc/" + hex(o.tok), pc = await get(pk);
  if (!pc?.ok) {
    if (!pc) { if ((await st.list({ prefix: "pc/" })).blobs.length >= 60) return J({ ok: false, err: "허용 요청이 너무 많습니다. 담당자에게 알려 주세요." }, 429); await st.setJSON(pk, { code: code(o.tok), ok: false, at: new Date().toISOString() }); }
    return J({ ok: false, need: "allow", code: code(o.tok) }, 403);
  }
  const cur = await get(rk), out = async r => J({ ok: true, rep: r && { s: r.s, t: r.t, at: r.at, md: r.md, err: r.err }, left: Math.max(0, DAY_MAX - await used()), on: Date.now() - ((await get("seen"))?.t || 0) < 20 * 6e4 });
  if (o.r === "get" || cur && (cur.s === "done" && !o.again || cur.s === "wait" || cur.s === "run" && Date.now() - cur.t < RUN_MAX)) return out(cur);
  const slot = `day/${today()}/${randomUUID()}`; await st.setJSON(slot, { no: o.no, t: Date.now() });
  if (await used() > DAY_MAX) { await st.delete(slot); return J({ ok: false, err: `오늘 ${DAY_MAX}건을 모두 썼습니다. 내일 다시 요청해 주세요.` }, 429); }
  const d = o.d || {}, b = num(d.b, 0, 1e13), l = num(d.l, 0, 100), e = num(d.e, 50, 150), rr = num(d.r, 0, 150);
  const job = { s: "wait", t: Date.now(), slot, my: String(o.my || "").replace(/[^가-힣A-Za-z0-9().&]/g, "").slice(0, 30), d: b && l && e && rr ? { b, l, e, r: rr } : null };
  await st.setJSON(rk, job); await st.setJSON("q/" + o.no, { t: job.t }); return out(job);
};
