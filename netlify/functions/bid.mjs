// 입찰알림시스템(utobit.net/bid) 자료 저장소. 화면은 bid/ 폴더에 한 번만 배포하고, 자료는 여기(Netlify Blobs)만 바뀐다.
// 올리는 키는 조회 PC에만 있고 여기에는 해시만 둔다. 담는 것은 나라장터 공개 자료뿐이다.
import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";
const SYNC_HASH = "9a7516c2c3864e624641c8cef451611c0e174fff4c7230727acd80d61dd29ebb";
const J = (b, s = 200, h = {}) => new Response(typeof b === "string" ? b : JSON.stringify(b), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-cache", "x-robots-tag": "noindex", ...h } });
const sha = t => createHash("sha256").update(t, "utf8").digest();
export default async (req) => {
  const r = new URL(req.url).searchParams.get("r") || "", st = getStore({ name: "bid", consistency: "strong" });
  if (r === "push" && req.method === "POST") {
    if (!timingSafeEqual(sha(req.headers.get("x-bid-sync") || ""), Buffer.from(SYNC_HASH, "hex"))) return J({ ok: false }, 401);
    const t = await req.text(); let o;
    try { o = JSON.parse(t); } catch { return J({ ok: false }, 400); }
    if (t.length > 5e6 || !Array.isArray(o?.data?.N) || !Array.isArray(o?.data?.R) || !Array.isArray(o?.brief?.N)) return J({ ok: false }, 400);
    await st.set("data", JSON.stringify(o.data)); await st.set("brief", JSON.stringify(o.brief));
    return J({ ok: true });
  }
  if (req.method !== "GET" || (r !== "data" && r !== "brief")) return J({ ok: false }, 404);
  const b = await st.get(r); if (!b) return J({ ok: false }, 404);
  const tag = '"' + sha(b).toString("hex").slice(0, 24) + '"';
  return req.headers.get("if-none-match") === tag ? new Response(null, { status: 304, headers: { etag: tag, "cache-control": "no-cache" } }) : J(b, 200, { etag: tag });
};