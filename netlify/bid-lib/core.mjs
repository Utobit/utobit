// 입찰알림시스템 서버 쪽 공통 코드: 나라장터 API 조회, 자료 합치기, 휴대폰 알림(Web Push).
// 인증키는 Netlify 환경변수 DATA_GO_KR_KEY 에만 둔다. 담는 것은 공개 자료뿐이고 담당자 이름·전화는 버린다.
import webpush from "web-push";
import { createHash } from "node:crypto";
const TERMS = ["환경영향", "기후변화영향평가"], SKIP = /LCA|정보지원시스템|보강공사/, BASE = "https://apis.data.go.kr/1230000/";
const GW = /강원|원주지방|북부지방산림청|춘천|강릉|양양|양구|화천|홍천|동해시|삼척|속초|태백|정선|영월|평창|횡성|철원|인제군|고성군 강원/;
export const sha = t => createHash("sha256").update(t, "utf8").digest();
export const kst = (back = 0) => new Date(Date.now() + 9 * 36e5 - back * 864e5).toISOString().slice(0, 16).replace("T", " ");
const PQ = /사업수행능력|P\.?Q/;
const ymd = b => kst(b).slice(0, 10).replace(/-/g, ""), int = v => Math.trunc(Number(v) || 0), sp = s => String(s ?? "").replace(/\s+/g, " ").trim();
const ent = s => String(s ?? "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#0?39;/g, "'").replace(/&quot;/g, '"');
export const norm = s => ent(s).replace(/주식회사|유한회사|\(주\)|㈜|\(유\)|\s/g, "");
const cOnly = o => /기후변화/.test(o.nm) && !/환경영향/.test(o.nm), wait = ms => new Promise(r => setTimeout(r, ms));
async function call(key, op, q) {
  const out = [];
  for (let n = 1; n <= 10; n++) {
    let t;
    for (const w of [800, 2000, 0]) {
      const r = await fetch(BASE + op + "?" + new URLSearchParams({ serviceKey: key, numOfRows: "500", pageNo: String(n), type: "json", ...q }), { signal: AbortSignal.timeout(12000) });
      if (r.status === 429 && w) { await wait(w); continue; }
      if (!r.ok) throw new Error(op.split("/")[1] + " HTTP " + r.status);
      t = await r.text(); break;
    }
    let j; try { j = JSON.parse(t).response; } catch { throw new Error(op.split("/")[1] + " 응답 형식 오류"); }
    if (j?.header?.resultCode !== "00") throw new Error(op.split("/")[1] + " 결과 오류 " + (j?.header?.resultCode || ""));
    const it = j.body.items || []; out.push(...it);
    if (!it.length || out.length >= Number(j.body.totalCount)) break;
  }
  return out;
}
const week = { inqryBgnDt: () => ymd(6) + "0000", inqryEndDt: () => ymd(0) + "2359" }, range = () => ({ inqryBgnDt: week.inqryBgnDt(), inqryEndDt: week.inqryEndDt() });
export async function fetchNew(key) {
  const N = [], R = [];
  await Promise.all(TERMS.map(async t => {
    for (const x of await call(key, "ad/BidPublicInfoService02/getBidPblancListInfoServcPPSSrch02", { inqryDiv: "1", ...range(), bidNtceNm: t })) {
      const nm = sp(x.bidNtceNm); if (!nm.includes(t) || SKIP.test(nm)) continue;
      N.push({ no: x.bidNtceNo + "-" + x.bidNtceOrd, nm, org: sp(x.dminsttNm || x.ntceInsttNm), amt: int(x.asignBdgtAmt), end: x.bidClseDt ? x.bidClseDt.slice(0, 16).replace(/-/g, "/") : "-", st: sp((x.ntceKindNm || "").replace("등록공고", "")), cond: "", kind: x.srvceDivNm || "", how: (x.sucsfbidMthdNm || "").split("-")[0].trim(), lim: x.cntrctCnclsMthdNm || "", file: x.ntceSpecDocUrl1 || "", at: x.bidNtceDt.slice(0, 16), pq: +(x.pqEvalYn === "Y" || PQ.test(nm)), ...(x.bidClseDt || !(x.pqApplDocRcptDt || x.opengDt) ? {} : { due: (x.pqApplDocRcptDt || x.opengDt).slice(0, 16).replace(/-/g, "/"), duek: x.pqApplDocRcptDt ? "서류" : "개찰" }) });
    }
    for (const x of await call(key, "as/ScsbidInfoService/getOpengResultListInfoServcPPSSrch", { inqryDiv: "2", ...range(), bidNtceNm: t })) {
      const nm = sp(x.bidNtceNm); if (!nm.includes(t) || SKIP.test(nm)) continue;
      const c = (x.opengCorpInfo || "").split("^"), ok = c.length >= 5 && x.progrsDivCdNm === "개찰완료";
      R.push({ no: x.bidNtceNo + "-" + x.bidNtceOrd, nm, org: sp(x.dminsttNm || x.ntceInsttNm), amt: ok ? int(c[3]) : 0, rate: ok ? c[4] : "", cnt: String(x.prtcptCnum || ""), st: x.progrsDivCdNm, co: ok ? norm(c[0]) : "", at: x.opengDt.slice(0, 16) });
    }
  }));
  for (const o of [...N, ...R]) o.gw = +GW.test(o.org + o.nm);
  return { N, R };
}
export async function fetchPre(key, names) {
  const P = new Map(), O = new Map(), k0 = s => String(s || "").replace(/[^\p{L}\p{N}_]|용역/gu, ""), done = new Set(names.map(k0)), ym0 = kst().slice(0, 7), J = [];
  for (let m = 0; m < 3; m++) for (const t of TERMS) {
    const r = { inqryBgnDt: ymd(30 * m + 30) + "0000", inqryEndDt: ymd(30 * m) + "2359" };
    if (m < 2) J.push(async () => { for (const x of await call(key, "ao/HrcspSsstndrdInfoService/getPublicPrcureThngInfoServcPPSSrch", { inqryDiv: "1", prdctClsfcNoNm: t, ...r })) if (!x.bidNtceNoList && x.prdctClsfcNoNm.includes(t)) P.set(x.bfSpecRgstNo, { no: x.bfSpecRgstNo, nm: sp(x.prdctClsfcNoNm), org: x.rlDminsttNm || x.orderInsttNm, amt: int(x.asignBdgtAmt), at: x.rcptDt.slice(0, 10), end: (x.opninRgstClseDt || "").slice(0, 16), file: x.specDocFileUrl1 || "" }); });
    J.push(async () => { for (const x of await call(key, "ao/OrderPlanSttusService/getOrderPlanSttusListServcPPSSrch", { bizNm: t, ...r })) { const ym = x.orderYear + "-" + String(int(x.orderMnth)).padStart(2, "0"); if (x.bizNm.includes(t) && ym >= ym0 && x.ntceNticeYn !== "Y") O.set(x.orderInsttNm + "|" + x.bizNm, { no: "", nm: sp(x.bizNm), org: x.orderInsttNm, amt: int(x.sumOrderAmt), at: x.nticeDt.slice(0, 10), ym, how: x.cntrctMthdNm || "", dept: x.deptNm || "" }); } });
  }
  while (J.length) await Promise.all(J.splice(0, 3).map(f => f()));
  const f = m => [...m.values()].filter(o => !done.has(k0(o.nm)) && !SKIP.test(o.nm)).map(o => ({ ...o, gw: +GW.test(o.org + o.nm), pq: +PQ.test(o.nm) }));
  return { P: f(P).sort((a, b) => b.at < a.at ? -1 : 1), O: f(O).sort((a, b) => a.ym < b.ym ? -1 : 1) };
}
export async function fetchBidders(key, data, miss, limit, until) {
  let n = 0; const todo = [...new Set(data.R.filter(r => r.st === "개찰완료" && /^R/.test(r.no) && !data.B[r.no]?.length && (miss[r.no] || 0) < 3).map(r => r.no))].slice(0, limit);
  for (const no of todo) {
    if (Date.now() > until) break;
    const i = no.lastIndexOf("-"), L = (await call(key, "as/ScsbidInfoService/getOpengResultListInfoOpengCompt", { bidNtceNo: no.slice(0, i), bidNtceOrd: no.slice(i + 1) })).filter(x => x.bidNtceOrd === no.slice(i + 1));
    if (L.length) { data.B[no] = L.map(y => [y.opengRank, norm(y.prcbdrNm), int(y.bidprcAmt), y.bidprcrt, y.rmrk === "정상" ? "" : y.rmrk]); n++; } else miss[no] = (miss[no] || 0) + 1;
  }
  return n;
}
// PC 자료(win)는 덮어쓰고, 서버 조회분은 빈 곳만 채운다. 새로 들어온 것은 알림 후보로 돌려준다.
export function merge(cur, inc, win) {
  const N = new Map(cur.N.map(o => [o.no, o])), rk = o => o.no + "|" + o.at + "|" + o.st, R = new Map(cur.R.map(o => [rk(o), o])), ev = [], old = kst(3), full = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v != null));
  for (const o of inc.N) { const p = N.get(o.no); if (!p && o.at >= old && !/취소/.test(o.st) && !(o.cu && o.cu !== o.no && N.has(o.cu))) ev.push({ id: o.no, k: "N", nm: (o.pq ? "[PQ] " : "") + o.nm, org: o.org, end: o.due || o.end }); N.set(o.no, p ? (win ? { ...p, ...full(o) } : { ...o, ...full(p) }) : o); }
  for (const o of inc.R) { const p = R.get(rk(o)); if (!p || win) R.set(rk(o), p ? { ...p, ...full(o) } : o); }
  const by = (a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : 0, B = { ...cur.B }; for (const k in inc.B || {}) if (inc.B[k]?.length) B[k] = inc.B[k];
  // 개찰 알림은 참가업체 명단이 처음 들어온 때 만든다. 받는 쪽 회사가 명단에 있을 때만 보낸다(plan).
  for (const o of R.values()) if (o.st === "개찰완료" && o.at >= old && B[o.no]?.length && !cur.B?.[o.no]?.length && !ev.some(e => e.id === "M" + o.no)) ev.push({ id: "M" + o.no, k: "R", nm: o.nm, org: o.org, co: o.co, rate: o.rate, who: B[o.no] });
  const d = { ...cur, N: [...N.values()].sort(by), R: [...R.values()].sort(by), B, at: [cur.at, inc.at || ""].sort().pop() }, lo = (...a) => a.filter(Boolean).sort()[0];
  d.nmin = lo(cur.nmin, inc.nmin); d.min = lo(cur.min, inc.min); d.max = [cur.max, inc.max, d.at.slice(0, 10)].filter(Boolean).sort().pop();
  if (inc.P) d.P = inc.P; if (inc.O) d.O = inc.O;
  const t = Date.now(); return { data: d, ev: ev.map(e => ({ ...e, ts: t, c: cOnly(e) })) };
}
export function brief(d) {
  const now = kst().replace(/-/g, "/"), old = kst(14).slice(0, 10), dup = new Set(d.N.filter(o => o.cu && o.cu !== o.no).map(o => o.cu)), ours = o => !dup.has(o.no) && !/취소/.test(o.st) && !cOnly(o);
  return { at: d.at, N: d.N.filter(o => ours(o) && ((o.due || o.end).length > 5 ? (o.due || o.end).padEnd(16, " 23:59") > now : o.at >= old)).sort((a, b) => (a.pq || 0) - (b.pq || 0)).map(o => ({ no: o.no, nm: (o.pq ? "[PQ] " : "") + o.nm, org: o.org, end: o.due || o.end })), R: d.R.filter(o => o.st === "개찰완료" && ours(o) && o.at >= old).map(o => ({ no: o.no, nm: o.nm })) };
}
// 업체별 최근 14일 참가 결과. PC 알림이 r=mine 으로 자기 회사 것만 받아 간다.
export function mine(d) {
  const old = kst(14).slice(0, 10), M = {}, seen = new Set();
  for (const o of d.R) if (o.st === "개찰완료" && o.at >= old && !cOnly(o) && !seen.has(o.no)) { seen.add(o.no); for (const b of d.B[o.no] || []) (M[b[1]] ??= []).push({ no: o.no, nm: o.nm, org: o.org, at: o.at, res: result(b), top: b[0] === "1" ? "" : o.co || "" }); }
  return M;
}
// 순위가 공개되지 않은 기관은 순위를 만들지 않는다
export const result = b => [b[0] ? b[0] + "위" : b[4] || "순위 자료 없음", Number(b[3]) ? "투찰률 " + b[3] + "%" : ""].filter(Boolean).join(", ");
export async function save(st, m) {
  await st.set("mine", JSON.stringify(mine(m.data)));
  await st.set("data", JSON.stringify(m.data)); await st.set("brief", JSON.stringify(brief(m.data)));
  if (m.ev.length) { const E = (await st.get("events", { type: "json" })) || [], has = new Set(E.map(e => e.id)); await st.setJSON("events", [...E.filter(e => e.ts > Date.now() - 7 * 864e5), ...m.ev.filter(e => !has.has(e.id))]); }
}
// ---- 휴대폰 알림
export async function vapid(st) { let k = await st.get("vapid", { type: "json" }); if (!k) { k = webpush.generateVAPIDKeys(); await st.setJSON("vapid", k); } return k; }
export const okEndpoint = u => { try { const x = new URL(u); return x.protocol === "https:" && !x.port && /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.samsungospi\.com)$/.test(x.hostname); } catch { return false; } };
export const subKey = u => "sub/" + sha(u).toString("hex").slice(0, 32);
export async function send(st, s, title, body) {
  const k = await vapid(st);
  try { await webpush.sendNotification(s.sub, JSON.stringify({ title, body }), { TTL: 14400, urgency: "high", timeout: 6000, vapidDetails: { subject: "https://utobit.net", publicKey: k.publicKey, privateKey: k.privateKey } }); return true; }
  catch (e) { if (e.statusCode === 404 || e.statusCode === 410) { await st.delete(subKey(s.sub.endpoint)); return null; } return false; }
}
export function plan(s, E, b, now = kst()) {  // 이 휴대폰에 지금 보낼 알림을 정한다
  const hm = now.slice(11), day = now.slice(0, 10), wd = new Date(day + "T00:00:00Z").getUTCDay(), min = x => +x.slice(0, 2) * 60 + +x.slice(3), L = E.filter(e => e.ts > (s.last || 0) && (!e.c || s.clim) && (e.k === "N" || !!s.co && !!e.who?.some(b => b[1] === s.co))), me = e => result(e.who.find(b => b[1] === s.co)), n = L.filter(e => e.k === "N"), r = L.filter(e => e.k === "R"), out = [];
  const due = s.times.find(t => min(hm) >= min(t) && min(hm) - min(t) < 60 && !(s.dig || []).includes(day + t));
  if (due) {
    const today = day.replace(/-/g, "/"), end = b.N.filter(o => o.end.startsWith(today) && o.end.slice(11) >= hm);
    out.push([`새 공고 ${n.length}건, 우리 개찰 ${r.length}건` + (end.length ? `, 오늘 마감 ${end.length}건` : ""), (r.length ? r.map(e => ({ nm: "개찰 " + me(e) + " " + e.nm })) : n.length ? n : end).slice(0, 3).map(o => o.nm).join(" / ") || "직전 알림 이후 새로 올라온 것이 없습니다."]);
    s.dig = [...(s.dig || []).filter(x => x.startsWith(day)), day + due]; s.last = Date.now(); return out;
  }
  if (!L.length || !s.live.on || wd === 0 || wd === 6 || hm < s.live.a || hm > s.live.b) return out;
  if (n.length === 1) out.push(["새 공고가 올라왔습니다", n[0].nm + "\n" + n[0].org + (n[0].end.length > 5 ? ", 마감 " + n[0].end.slice(5) : "")]); else if (n.length) out.push([`새 공고 ${n.length}건이 올라왔습니다`, n.slice(0, 3).map(o => o.nm).join(" / ")]);
  for (const e of r.slice(0, 5)) out.push(["우리 개찰결과: " + me(e), e.nm + (e.co && e.co !== s.co ? "\n1순위 " + e.co + (e.rate ? " " + e.rate + "%" : "") : "")]);
  s.last = Date.now(); return out;
}
export async function notifyAll(st) {
  const { blobs } = await st.list({ prefix: "sub/" }); if (!blobs.length) return 0;
  const E = (await st.get("events", { type: "json" })) || [], b = (await st.get("brief", { type: "json" })) || { N: [] }; let c = 0;
  await Promise.all(blobs.map(async ({ key }) => {
    const s = await st.get(key, { type: "json" }); if (!s) return; const L = plan(s, E, b); if (!L.length) return;
    let ok = true; for (const [t, x] of L) { const z = await send(st, s, t, x); if (z === null) return; ok &&= z; }
    if (ok) { await st.setJSON(key, s); c++; }  // 실패하면 저장하지 않아 다음 차례에 다시 보낸다
  }));
  return c;
}