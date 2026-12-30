// 입찰알림시스템(utobit.net/bid) 자료 저장소. 화면은 bid/ 폴더에 한 번만 배포하고, 자료는 여기(Netlify Blobs)만 바뀐다.
// 조회는 bid-collect.mjs(서버)가 맡고, 사무실 PC는 API에 없는 공고(LH·민간)를 보태 올린다. 올리는 키는 PC에만 있고 여기에는 해시만 둔다.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual } from "node:crypto";
import { sha, norm, merge, save, vapid, okEndpoint, subKey, send } from "../bid-lib/core.mjs";
const SYNC_HASH = "9a7516c2c3864e624641c8cef451611c0e174fff4c7230727acd80d61dd29ebb";
const J = (b, s = 200, h = {}) => new Response(typeof b === "string" ? b : JSON.stringify(b), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-cache", "x-robots-tag": "noindex", ...h } });
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
export default async (req) => {
  const r = new URL(req.url).searchParams.get("r") || "", st = getStore({ name: "bid", consistency: "strong" });
  if (r === "push" && req.method === "POST") {
    if (!timingSafeEqual(sha(req.headers.get("x-bid-sync") || ""), Buffer.from(SYNC_HASH, "hex"))) return J({ ok: false }, 401);
    const t = await req.text(); let o;
    try { o = JSON.parse(t); } catch { return J({ ok: false }, 400); }
    if (t.length > 5e6 || !Array.isArray(o?.data?.N) || !Array.isArray(o?.data?.R)) return J({ ok: false }, 400);
    const cur = await st.get("data", { type: "json" }), m = cur ? merge(cur, o.data, true) : { data: o.data, ev: [] };
    await save(st, m); return J({ ok: true, n: m.ev.length });
  }
  if (r === "sub" && req.method === "POST") {  // 휴대폰 알림 켜기·바꾸기·끄기
    const t = await req.text(); let o;
    try { o = JSON.parse(t); } catch { return J({ ok: false }, 400); }
    const e = o?.sub?.endpoint;
    if (t.length > 4000 || !okEndpoint(e) || typeof o.sub.keys?.p256dh !== "string" || typeof o.sub.keys?.auth !== "string") return J({ ok: false }, 400);
    const k = subKey(e), p = await st.get(k, { type: "json" });
    if (o.off) { await st.delete(k); return J({ ok: true }); }
    if (!p && (await st.list({ prefix: "sub/" })).blobs.length >= 100) return J({ ok: false }, 429);
    const L = o.live || {}, s = { sub: { endpoint: e, keys: { p256dh: o.sub.keys.p256dh, auth: o.sub.keys.auth } }, live: { on: !!L.on, a: HM.test(L.a) ? L.a : "09:00", b: HM.test(L.b) ? L.b : "18:00" }, times: (Array.isArray(o.times) ? o.times : []).filter(x => HM.test(x)).slice(0, 12), clim: !!o.clim, co: norm(String(o.co || "").slice(0, 60)), last: p?.last || Date.now(), dig: p?.dig || [] };
    await st.setJSON(k, s);
    return J({ ok: true, sent: o.test ? await send(st, s, "입찰알림시스템", o.test === "on" ? "이 휴대폰으로 알림을 보냅니다." : "시험 알림입니다. 잘 도착했습니다.") : undefined });
  }
  if (req.method !== "GET") return J({ ok: false }, 404);
  if (r === "vapid") return J({ key: (await vapid(st)).publicKey });
  if (r === "health") { const s = (await st.get("state", { type: "json" })) || {}; return J({ run: s.run, ok: s.ok, key: s.key, err: s.err, berr: s.berr, perr: s.perr, n: s.n, ms: s.ms, phones: (await st.list({ prefix: "sub/" })).blobs.length }); }
  if (r === "mine") { const M = await st.get("mine", { type: "json" }), co = norm((new URL(req.url).searchParams.get("co") || "").slice(0, 60)); return M ? J({ R: Object.hasOwn(M, co) ? M[co] : [] }) : J({ ok: false }, 404); }
  if (r !== "data" && r !== "brief") return J({ ok: false }, 404);
  const b = await st.get(r); if (!b) return J({ ok: false }, 404);
  const tag = '"' + sha(b).toString("hex").slice(0, 24) + '"';
  return req.headers.get("if-none-match") === tag ? new Response(null, { status: 304, headers: { etag: tag, "cache-control": "no-cache" } }) : J(b, 200, { etag: tag });
};