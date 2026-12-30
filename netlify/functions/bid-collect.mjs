// 07:00~20:50(한국 시간)에 10분마다 나라장터를 조회해 utobit.net/bid 자료를 갱신하고 휴대폰 알림을 보낸다. 사무실 PC가 꺼져 있어도 돈다.
import { getStore } from "@netlify/blobs";
import { fetchNew, fetchPre, fetchBidders, merge, save, notifyAll, kst } from "../bid-lib/core.mjs";
export default async () => {
  const t0 = Date.now(), st = getStore({ name: "bid", consistency: "strong" }), hm = kst().slice(11), S = (await st.get("state", { type: "json" })) || {}, key = (process.env.DATA_GO_KR_KEY || "").trim();
  if (hm >= "06:55" && hm < "20:05") {
    S.run = kst(); S.key = !!key;
    try {
      const got = await fetchNew(key || "none"), cur = await st.get("data", { type: "json" }), hour = !S.pre || Date.now() - S.pre > 35e5; S.miss ||= {};
      if (hour) { Object.assign(got, await fetchPre(key, [...cur.N, ...got.N].map(o => o.nm))); S.pre = Date.now(); }
      const probe = { ...cur, B: { ...cur.B }, R: [...got.R, ...cur.R] }, n = await fetchBidders(key, probe, S.miss, 5, t0 + 15000).catch(e => { S.berr = String(e.message).slice(0, 120); return 0; });
      const now = (await st.get("data", { type: "json" })) || cur, m = merge(now, { ...got, B: n ? probe.B : {}, at: kst() }, false);
      if (hour || n || m.ev.length || m.data.N.length !== now.N.length || m.data.R.length !== now.R.length) await save(st, m);
      S.ok = kst(); S.err = ""; S.n = [m.data.N.length, m.data.R.length, Object.keys(m.data.B).length];
    } catch (e) { S.err = String(e.message).slice(0, 160); }
  }
  try { S.sent = await notifyAll(st); } catch (e) { S.perr = String(e.message).slice(0, 160); }
  S.ms = Date.now() - t0; await st.setJSON("state", S); return new Response("ok");
};
export const config = { schedule: "*/10 22,23,0-11 * * *" };