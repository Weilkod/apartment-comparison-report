// 서울 후보 단지 데이터 갱신. GitHub Actions(.github/workflows/update-data.yml)에서 매일 실행한다.
// 환경변수: DATA_GO_KR_KEY(공공데이터포털 일반 인증키 Decoding), KAKAO_REST_KEY(카카오 REST API 키)
// 오프라인 점검: OFFLINE_TRADES=<거래 JSON 경로> 로 실행하면 API를 부르지 않고 캐시만으로 계산한다.
// 키 값은 어떤 로그·파일에도 남기지 않는다(safe()로 가림).
// 가격 범위(v5): 면적대 중위가가 config priceFloorManwon~priceCeilingManwon 안이고 거래 minTradesPerSize건 이상인 면적대가 있는 단지만 담는다.
// 담긴 단지의 면적대는 전부 남기고(화면 표시용) 각 면적대에 inRange(중위가가 범위 안인지)를 붙인다. 점수는 inRange 면적대만 씁다(seoul_score.mjs sdPickSize).
// v6-5: ① 용적률·주차 조사값 병합(data/seoul/manual_bld.json, manual_bld.mjs): 대장 우선, 빈칸·주차 이상값만 조사값, 근거 vlRatRef·pkRef
//       ② 가장 가까운 어린이집·유치원 ps3Near {n,m}(ps3_near.mjs, cache_geo 보강 단계) ③ 통근: 실측은 화면이 data/seoul/commute_naver.json을 직접 읽고, 후보에는 직선거리 추정(estMin)만 넣는다
import { readFile, writeFile } from 'node:fs/promises';
import { sdScore, sdPass, SD_DEFAULTS } from './seoul_score.mjs';
import { runMarketStats } from './market_stats.mjs';
import { runTrend } from './trend.mjs'; // v6: 시세 추세(2023-12~, 분기) → data/seoul/trend.json
import { mergeBld } from './manual_bld.mjs'; // v6-5 R4
import { fetchSeoulTitle, resolveFar, monthlyNeeded, retainFar, legacyFar } from './floor_area.mjs';
import { backfillPs3Near, PS3_NEAR_DEFAULTS } from './ps3_near.mjs'; // v6-5 R6

const DIR = 'data/seoul';
const CFG = JSON.parse(await readFile(`${DIR}/config.json`, 'utf8'));
const KEY = (process.env.DATA_GO_KR_KEY || '').trim();
const KAKAO = (process.env.KAKAO_REST_KEY || '').trim();
const OFFLINE = process.env.OFFLINE_TRADES || '';
const PRICE_FLOOR = +CFG.priceFloorManwon || 0;
const PRICE_CEILING = +CFG.priceCeilingManwon || Infinity;
const inPriceRange = med => med >= PRICE_FLOOR && med <= PRICE_CEILING;
const NOW = process.env.NOW_KST ? new Date(process.env.NOW_KST + 'T12:00:00Z') : new Date(Date.now() + 9 * 3600e3);

const safe = s => { let t = String(s ?? ''); for (const k of [KEY, encodeURIComponent(KEY), KAKAO]) if (k) t = t.split(k).join('***'); return t; };
const log = (...a) => console.log(...a.map(x => safe(typeof x === 'string' ? x : JSON.stringify(x))));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJson = async (p, d) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return d; } };
const writeJson = (p, v, pretty) => writeFile(p, JSON.stringify(v, null, pretty ? 1 : 0) + '\n');
const iso = d => d.toISOString().slice(0, 10);

// 기간: 오늘(KST)부터 windowMonths개월 전까지 계약된 거래
const today = iso(NOW);
const cutD = new Date(NOW); cutD.setUTCMonth(cutD.getUTCMonth() - CFG.windowMonths);
const cutoff = iso(cutD);
const months = [];
for (let d = new Date(Date.UTC(cutD.getUTCFullYear(), cutD.getUTCMonth(), 1)); iso(d).slice(0, 7) <= today.slice(0, 7); d.setUTCMonth(d.getUTCMonth() + 1)) months.push(iso(d).slice(0, 7).replace('-', ''));

const tag = (s, n) => { const m = s.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`)); return m ? m[1].trim() : ''; };
async function getText(url, opts = {}, tries = 4) {
  let last = '';
  for (let a = 0; a < tries; a++) {
    try {
      const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(30000) });
      const t = await r.text();
      if (/PER_SECOND_EXCEEDS|<returnReasonCode>23</.test(t) || r.status === 429) { last = 'rate limit'; await sleep(1500 * (a + 1)); continue; }
      return { status: r.status, text: t };
    } catch (e) { last = e.message; await sleep(1000 * (a + 1)); }
  }
  return { status: 0, text: '', error: last };
}

// 1) 국토부 아파트 매매 실거래(상세)
async function fetchTrades(lawd, ymd) {
  const out = []; let page = 1, total = 0, perPage = 1000;
  do {
    const u = `https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev?serviceKey=${encodeURIComponent(KEY)}&LAWD_CD=${lawd}&DEAL_YMD=${ymd}&pageNo=${page}&numOfRows=1000`;
    const { text, error, status } = await getText(u);
    if (!/<resultCode>0+<\/resultCode>/.test(text)) throw new Error(`${lawd}-${ymd}: ${error || tag(text, 'returnAuthMsg') || tag(text, 'errMsg') || tag(text, 'resultMsg') || 'HTTP ' + status}`);
    const count = tag(text, 'totalCount');
    if (!/^\d+$/.test(count)) throw new Error(`${lawd}-${ymd}: 실거래 전체 건수 누락`);
    total = +count;
    const size = +tag(text, 'numOfRows');
    if (page === 1 && Number.isInteger(size) && size > 0) perPage = size;
    const items = text.match(/<item>[\s\S]*?<\/item>/g) || [];
    if (items.length !== Math.max(0, Math.min(perPage, total - out.length))) throw new Error(`${lawd}-${ymd}: 실거래 페이지 건수 불일치`);
    for (const it of items) out.push({
      aptNm: tag(it, 'aptNm'), aptSeq: tag(it, 'aptSeq'), sggCd: tag(it, 'sggCd'), umdCd: tag(it, 'umdCd'), umdNm: tag(it, 'umdNm'),
      bonbun: tag(it, 'bonbun'), bubun: tag(it, 'bubun'), jibun: tag(it, 'jibun'), buildYear: +tag(it, 'buildYear'),
      area: +tag(it, 'excluUseAr'), amt: +tag(it, 'dealAmount').replace(/,/g, ''), floor: +tag(it, 'floor'),
      ymd: `${tag(it, 'dealYear')}-${tag(it, 'dealMonth').padStart(2, '0')}-${tag(it, 'dealDay').padStart(2, '0')}`,
      cdeal: tag(it, 'cdealType'), cancelDate: tag(it, 'cdealDay'), roadNm: tag(it, 'roadNm'), aptDong: tag(it, 'aptDong'), dealingGbn: tag(it, 'dealingGbn')
    });
    page++;
    await sleep(CFG.delayMs);
  } while (out.length < total);
  return out;
}

// 2) 건축물대장(총괄표제부 → 없으면 표제부 합산): 세대수·용적률·대지면적·주차
async function bldLookup(t) {
  const q = `sigunguCd=${t.sggCd}&bjdongCd=${t.umdCd}&bun=${String(t.bonbun).padStart(4, '0')}&ji=${String(t.bubun || '0').padStart(4, '0')}&_type=json&numOfRows=100&pageNo=1`;
  const get = async op => {
    const { text } = await getText(`https://apis.data.go.kr/1613000/BldRgstHubService/${op}?serviceKey=${encodeURIComponent(KEY)}&${q}`);
    try { const j = JSON.parse(text); if (j.response?.header?.resultCode === '00') return j.response.body; } catch { }
    return null;
  };
  const arr = x => Array.isArray(x) ? x : x ? [x] : [];
  const rb = await get('getBrRecapTitleInfo'); await sleep(CFG.delayMs);
  if (rb && +rb.totalCount > 0) {
    const x = arr(rb.items?.item).sort((a, b) => (+b.hhldCnt || 0) - (+a.hhldCnt || 0))[0];
    return { src: 'recap', hhld: +x.hhldCnt || 0, vlRat: +x.vlRat || null, platArea: +x.platArea || null, pk: +x.totPkngCnt || null, bldNm: x.bldNm };
  }
  const tb = await get('getBrTitleInfo'); await sleep(CFG.delayMs);
  if (tb && +tb.totalCount > 0) {
    const its = arr(tb.items?.item); const apts = its.filter(x => /공동주택|아파트/.test(`${x.mainPurpsCdNm}${x.etcPurps}`));
    const x = apts[0] || its[0];
    return { src: 'title', hhld: apts.reduce((a, y) => a + (+y.hhldCnt || 0), 0), vlRat: +x.vlRat || null, platArea: +x.platArea || null, pk: null, bldNm: x.bldNm, nb: apts.length };
  }
  return rb || tb ? { src: 'none', hhld: null } : null; // null = 호출 실패(다음 실행에서 다시 시도)
}

// 3) 카카오 로컬: 좌표, 가까운 역·초등학교·대형마트, 500m 안 어린이집·유치원 수(가장 가까운 곳 ps3Near는 아래 보강 단계)
const hav = (x1, y1, x2, y2) => { const R = 6371000, r = d => d * Math.PI / 180; const a = Math.sin(r(y2 - y1) / 2) ** 2 + Math.cos(r(y1)) * Math.cos(r(y2)) * Math.sin(r(x2 - x1) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(a)); };
async function kget(u) {
  const { text, status } = await getText(u, { headers: { Authorization: 'KakaoAK ' + KAKAO } });
  if (status === 401 || status === 403) throw new Error('카카오 인증 실패 ' + status);
  try { return JSON.parse(text); } catch { return null; }
}
async function geoLookup(g) {
  const a = await kget(`https://dapi.kakao.com/v2/local/search/address.json?query=${encodeURIComponent(`서울특별시 ${CFG.gu[g.sggCd]} ${g.umdNm} ${g.jibun}`)}`);
  const d = a?.documents?.[0];
  if (!a) return null;
  if (!d) return { nogeo: true };
  const x = +d.x, y = +d.y, K = 'https://dapi.kakao.com/v2/local/search/';
  const [sw, sc, ps, mt] = await Promise.all([
    kget(`${K}category.json?category_group_code=SW8&x=${x}&y=${y}&radius=2000&sort=distance&size=3`),
    kget(`${K}keyword.json?query=${encodeURIComponent('초등학교')}&category_group_code=SC4&x=${x}&y=${y}&radius=2000&sort=distance&size=5`),
    kget(`${K}category.json?category_group_code=PS3&x=${x}&y=${y}&radius=500&size=1`),
    kget(`${K}category.json?category_group_code=MT1&x=${x}&y=${y}&radius=2000&sort=distance&size=1`)
  ]);
  const es = (sc?.documents || []).find(p => /초등학교$/.test(p.place_name.trim()) && !/분교/.test(p.place_name));
  const p0 = l => l?.documents?.[0] ? { n: l.documents[0].place_name, m: +l.documents[0].distance } : null;
  return { x, y, road: d.road_address?.address_name || '', station: p0(sw), school: es ? { n: es.place_name, m: +es.distance } : null, ps3: ps?.meta?.total_count ?? null, mart: p0(mt), at: today };
}

// ---------- 실행 ----------
const status = { generatedAt: new Date().toISOString(), generatedAtKST: iso(NOW) + ' ' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16), window: { from: cutoff, to: today, months }, errors: [] };
let trades = [];
const WIN = new Map(); // v6 추세용: "<LAWD>_<YYYYMM>" → 이번에 받기 성공한 구·월 거래(추가 호출 없이 재사용)
if (OFFLINE) {
  trades = JSON.parse(await readFile(OFFLINE, 'utf8'));
  status.offline = true;
  for (const t of trades) { const k = `${t.sggCd}_${t.ymd.slice(0, 7).replace('-', '')}`; if (!WIN.has(k)) WIN.set(k, []); WIN.get(k).push(t); }
} else {
  if (!KEY) { log('DATA_GO_KR_KEY가 없습니다. 저장소 Settings > Secrets에 DATA_GO_KR_SERVICE_KEY_DECODING을 등록하세요.'); process.exit(1); }
  const jobs = Object.keys(CFG.gu).flatMap(g => months.map(m => [g, m]));
  for (const [g, m] of jobs) {
    try { const r = await fetchTrades(g, m); trades.push(...r); WIN.set(`${g}_${m}`, r); } catch (e) { status.errors.push(safe(e.message)); }
  }
  log(`실거래 ${trades.length}건 (${jobs.length}회 중 실패 ${status.errors.length})`);
  if (status.errors.length > jobs.length * 0.2) {
    log('실패가 많아 기존 데이터를 그대로 둡니다. 예:', status.errors.slice(0, 5));
    process.exit(1);
  }
}

// 집계: 지번 단위 단지, 면적대별 6개월 중위가(해제·직거래 제외)
const bucketOf = a => a >= 55 && a < 63 ? '59' : a >= 63 && a < 80 ? '70' : a >= 80 && a <= 90 ? '84' : a > 90 ? '90+' : null;
const jkOf = t => t.sggCd + t.umdCd + String(t.bonbun).padStart(4, '0') + String(t.bubun || '0').padStart(4, '0');
const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const seen = new Set(), G = {};
let used = 0;
for (const t of trades) {
  const k = [t.aptSeq, t.ymd, t.floor, t.area, t.amt, t.aptDong].join('|');
  if (seen.has(k)) continue; seen.add(k);
  if (t.cdeal === 'O' || !(t.amt > 0) || t.dealingGbn === '직거래' || t.ymd < cutoff || t.ymd > today) continue;
  const b = bucketOf(t.area); if (!b) continue;
  const jk = jkOf(t);
  const g = G[jk] ||= { jk, sggCd: t.sggCd, umdCd: t.umdCd, umdNm: t.umdNm, bonbun: t.bonbun, bubun: t.bubun, jibun: t.jibun, year: t.buildYear, road: t.roadNm, names: {}, b: {} };
  g.names[t.aptNm] = (g.names[t.aptNm] || 0) + 1;
  (g.b[b] ||= []).push(t); used++;
}
status.tradesUsed = used;
const groups = Object.values(G).map(g => {
  const sizes = Object.entries(g.b).map(([b, arr]) => {
    const r = arr.slice().sort((x, y) => y.ymd.localeCompare(x.ymd))[0];
    const med = median(arr.map(x => x.amt));
    return { b, med, n: arr.length, inRange: inPriceRange(med), low: +(arr.filter(x => x.floor <= 3).length / arr.length).toFixed(2), recent: { d: r.ymd, f: r.floor, a: r.amt, ar: r.area } };
  }).sort((a, b) => a.b.localeCompare(b.b));
  return { ...g, sizes };
}).filter(g => g.sizes.some(s => s.n >= CFG.minTradesPerSize && s.inRange));
status.priceFloor = PRICE_FLOOR;
status.priceCeiling = CFG.priceCeilingManwon;
status.complexesInBudgetRange = groups.length; // 가격 범위 안 면적대가 있는 지번 단지(아래 건축물대장·카카오 조회 대상)

// 캐시 보강
const BLD = await readJson(`${DIR}/cache_bld.json`, {});
const GEO = await readJson(`${DIR}/cache_geo.json`, {});
let nb = 0, ng = 0, kfail = false;
if (!OFFLINE) {
  for (const g of groups) {
    if (BLD[g.jk] || nb >= CFG.maxNewLookups) continue;
    const v = await bldLookup(g); nb++;
    if (v) BLD[g.jk] = { ...v, at: today };
  }
  if (KAKAO) {
    for (const g of groups) {
      if (GEO[g.jk] || (BLD[g.jk]?.hhld || 0) < CFG.minHouseholds || ng >= CFG.maxNewLookups) continue;
      try { const v = await geoLookup(g); ng++; if (v) GEO[g.jk] = v; } catch (e) { status.errors.push(safe(e.message)); kfail = true; break; }
      await sleep(60);
    }
    // v6-5 R6: 가장 가까운 어린이집·유치원(ps3Near) 보강. 후보가 될 단지 중 캐시에 ps3Near가 없는 곳만 1회씩(한 실행 상한 config ps3NearMaxPerRun)
    if (!kfail) {
      const keys = groups.filter(g => (BLD[g.jk]?.hhld || 0) >= CFG.minHouseholds && GEO[g.jk] && !GEO[g.jk].nogeo).map(g => g.jk);
      status.ps3Near = await backfillPs3Near({ keys, GEO, kget, max: +(CFG.ps3NearMaxPerRun ?? PS3_NEAR_DEFAULTS.maxPerRun), radius: +(CFG.ps3NearRadius || PS3_NEAR_DEFAULTS.radius), sleep, errors: status.errors, safe });
    }
  } else status.errors.push('KAKAO_REST_KEY 없음: 새 단지 위치 조회를 건너뜀');
  await writeJson(`${DIR}/cache_bld.json`, BLD);
  await writeJson(`${DIR}/cache_geo.json`, GEO);
}
status.newLookups = { building: nb, kakao: ng };

// v6-5 R4: 용적률·주차 조사값(브라우저 조사, 근거 포함). 파일이 없으면 빈 객체 → 대장 값만(근거 필드만 추가)
const MANF = await readJson(`${DIR}/manual_bld.json`, null);
const MAN = MANF && MANF.items && typeof MANF.items === 'object' ? MANF.items : {};
const mstat = { file: !!MANF, updatedAt: MANF?.updatedAt || null, vlRat: 0, pkFill: 0, pkReplace: 0, pkHidden: 0 };
const farPath=DIR+'/cache_vlrat.json';
let farMonth=await readJson(farPath,null);
const farTargets=groups.filter(g=>(MAN[g.jk]?.hhld?.v??BLD[g.jk]?.hhld??0)>=CFG.minHouseholds);
if(farTargets.length&&monthlyNeeded(farMonth,today,OFFLINE)){
  const vals={...farMonth?.values};
  const lookup=async(g,op)=>{
    let rows=[];
    for(let p=1;p<=20;p++){
      const q=new URLSearchParams({serviceKey:KEY,sigunguCd:g.sggCd,bjdongCd:g.umdCd,platGbCd:'0',bun:String(g.bonbun).padStart(4,'0'),ji:String(g.bubun||0).padStart(4,'0'),_type:'json',numOfRows:'100',pageNo:String(p)});
      const {status:code,text}=await getText('https://apis.data.go.kr/1613000/BldRgstHubService/'+op+'?'+q,{},2);
      await sleep(CFG.delayMs);
      let r;try{r=JSON.parse(text).response;}catch{return null;}
      if(code!==200||r?.header?.resultCode!=='00'||!r.body||r.body.totalCount==null)return null;
      const userRows=r.body.items?.item;
      const pageRows=Array.isArray(userRows)?userRows:userRows?[userRows]:[];
      rows.push(...pageRows);
      if(rows.length>=+r.body.totalCount)return rows.length===+r.body.totalCount?rows:null;
      if(!pageRows.length)return null;
    }
    return null;
  };
  const groupsCsv=new Map(), csvKey=g=>g.umdNm+'|'+Number(g.bonbun)+'|'+Number(g.bubun||0);
  let csvFailed=0;
  const csv=async g=>{
    const gu=CFG.gu[g.sggCd];if(!gu)return null;
    if(!groupsCsv.has(gu)){
      try{
        const all=await fetchSeoulTitle(gu), wanted=new Set(farTargets.filter(t=>t.sggCd===g.sggCd).map(csvKey));
        groupsCsv.set(gu,new Map([...all].filter(([k])=>wanted.has(k))));
      }catch{groupsCsv.set(gu,null);csvFailed++;}
    }
    return groupsCsv.get(gu)?.get(csvKey(g))??null;
  };
  let resolved=0;
  for(const g of farTargets){
    const bl=BLD[g.jk], man=MAN[g.jk];
    const b=mergeBld(bl,man);
    const next=await resolveFar({g,homes:man?.hhld?.v||0,lookup,csv,today});
    if(next)resolved++;
    vals[g.jk]=retainFar(next,vals[g.jk],legacyFar(b.vlRat,b.vlRatRef));
  }
  farMonth={month:today.slice(0,7),checkedAt:today,values:vals};
  await writeJson(farPath,farMonth,true);
  status.floorArea={month:farMonth.month,targets:farTargets.length,resolved,csvFailed};
}
const D = CFG.destinations;
const items = [];
for (const g of groups) {
  const bl = BLD[g.jk], ge = GEO[g.jk];
  if (!bl || !((MAN[g.jk]?.hhld?.v ?? bl.hhld) >= CFG.minHouseholds) || !ge || ge.nogeo) continue;
  const name = Object.entries(g.names).sort((a, b) => b[1] - a[1])[0][0];
  const dist = D.map(d => Math.round(hav(ge.x, ge.y, d.x, d.y)));
  const maxKm = Math.max(...dist) / 1000;
  const mb = mergeBld(bl, MAN[g.jk], mstat);
  const monthlyFar=farMonth?farMonth.values?.[g.jk]:legacyFar(mb.vlRat,mb.vlRatRef);
  items.push({
    id: g.jk, nm: name, alt: Object.keys(g.names).filter(n => n !== name), gu: CFG.gu[g.sggCd], dong: g.umdNm, jibun: g.jibun, road: ge.road || g.road,
    year: g.year, hhld: mb.hhld, hhldRef: mb.hhldRef, vlRat: monthlyFar?.v??null, vlRatRef: monthlyFar?.ref??null,
    landPerHh: bl.platArea && mb.hhld ? +(bl.platArea / mb.hhld).toFixed(1) : null, pkPerHh: mb.pkPerHh, pkRef: mb.pkRef,
    x: ge.x, y: ge.y, station: ge.station, school: ge.school, ps3: ge.ps3, ps3Near: ge.ps3Near ?? null, mart: ge.mart, dist,
    estMin: Math.round(CFG.estimate.base + CFG.estimate.perKm * maxKm + (ge.station ? ge.station.m : 1500) / CFG.estimate.walkMPerMin),
    sizes: g.sizes.filter(s => s.n >= 1)
  });
}
status.candidates = items.length;
status.manualBld = mstat;
status.refs = { vlRat: items.filter(i => i.vlRat != null).length, vlRatManual: items.filter(i => i.vlRatRef && i.vlRatRef.src !== '건축물대장').length, pk: items.filter(i => i.pkPerHh != null).length, pkManual: items.filter(i => i.pkRef && i.pkRef.src !== '건축물대장').length, ps3Near: items.filter(i => i.ps3Near).length };

// 기본 조건(보유 6억 등)으로 통과하는 단지 수(meta.json 요약용). 통근 = 네이버 실측(commute_naver.json, 화면이 직접 읽는 파일) → 없으면 직선거리 추정(estMin)
const NV = await readJson(`${DIR}/commute_naver.json`, { items: {} });
const nvMax = it => { const n = NV.items?.[it.id], ok = l => l && l.min != null && !l.limited && !l.excluded; return n && ok(n.ttuk) && ok(n.bong) ? Math.max(n.ttuk.min, n.bong.min) : null; };
status.naverMeasured = items.filter(i => nvMax(i) != null).length;
const o = { ...SD_DEFAULTS.money, year: +today.slice(0, 4), commuteOf: nvMax };
const ranked = items.map(it => ({ it, r: sdScore(it, o) })).filter(x => x.r).sort((a, b) => b.r.score - a.r.score);
const passing = ranked.filter(x => sdPass(x.it, x.r, SD_DEFAULTS.filter));
status.defaultPass = { total: passing.length, g1: passing.filter(x => x.r.size.grp === 1).length, g2: passing.filter(x => x.r.size.grp === 2).length, verified: passing.filter(x => x.r.verified).length };

// v6 시세 추세: 실패해도 기존 결과(후보·meta)는 그대로 저장한다.
try {
  status.trend = await runTrend({ cfg: CFG, ids: items.map(i => i.id), windowTrades: WIN, io: { fetchTrades: (g, m) => fetchTrades(g, m), log, dir: DIR, now: NOW, offline: !!OFFLINE } });
  if (status.trend.errors) status.trend.errors = status.trend.errors.map(safe);
} catch (e) { status.trend = { error: safe(e.message).slice(0, 300) }; log('추세 계산 실패(기존 데이터는 저장):', status.trend.error); }

await writeJson(`${DIR}/candidates.json`, { generatedAt: status.generatedAt, window: status.window, priceFloor: PRICE_FLOOR, priceCeiling: CFG.priceCeilingManwon, destinations: D.map(d => d.n), items });
// 서울 시장은 후보 파일 저장 후 실행. 샘플 입력(OFFLINE_TRADES)이 운영용 통계를 덮지 않게 차단.
if (!OFFLINE && process.env.MARKET_CACHE_DIR) {
  try {
    status.market = await runMarketStats({ gu: CFG.gu, windowTrades: WIN, fetchTrades, asOf: today, dir: DIR, cacheDir: process.env.MARKET_CACHE_DIR, log });
  } catch (e) { status.market = { published: false }; log('시장 통계 집계를 건너뜀(후보 파일 유지):', safe(e.message)); }
}
await writeJson(`${DIR}/meta.json`, status, true);
log(`가격 범위 ${PRICE_FLOOR / 10000}~${CFG.priceCeilingManwon / 10000}억 단지 ${groups.length}개 · 후보 ${items.length}개 · 기본 조건 통과 ${status.defaultPass.total}개(①${status.defaultPass.g1} ②${status.defaultPass.g2}) · 네이버 실측 ${status.naverMeasured}개 · 조사값 용적률 ${mstat.vlRat} 주차 ${mstat.pkFill + mstat.pkReplace}(이상값 교체 ${mstat.pkReplace}, 숨김 ${mstat.pkHidden}) · 어린이집 최단 ${status.refs.ps3Near}개(이번 보강 ${status.ps3Near?.filled ?? 0}) · 새 조회 건축물대장 ${nb} 카카오 ${ng}`);
