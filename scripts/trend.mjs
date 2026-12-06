// 시세 추세(v6 T4-1): 2023-12 계약월부터 지금까지 후보 단지의 면적대별 분기 중위가·거래 수 → data/seoul/trend.json
// 원자료는 update_data.mjs와 같은 국토부 아파트 매매 실거래 API(fetchTrades)를 쓴다.
// - 최근 recentMonths개월(현재월 포함)은 매일 기존 6개월 조회 결과(메모리)를 그대로 쓰고 캐시에 쓰지 않는다(추가 호출 0).
// - 그보다 지난 달은 data/seoul/cache_trades/<LAWD>_<YYYYMM>.json 캐시를 쓰고, 없으면 한 번만 받아 저장한다.
// - 새로 받는 호출은 trendMaxNewCalls(페이지 수)·trendMaxMinutes 안에서만. 못 받은 달은 missing에 남기고 다음 실행에서 이어 받는다.
// 캐시 행 = [umdCd+본번4+부번4, 전용㎡, 금액(만원), 계약일, 층]. 해제·직거래·금액 0은 저장 전에 뺀다(update_data.mjs 집계 규칙과 같음).
import { readFile, writeFile, mkdir } from 'node:fs/promises';

export const TREND_DEFAULTS = { trendFrom: '2023-12', recentMonths: 3, trendMaxNewCalls: 1200, trendMaxMinutes: 25 };
export const bucketOf = a => a >= 55 && a < 63 ? '59' : a >= 63 && a < 80 ? '70' : a >= 80 && a <= 90 ? '84' : a > 90 ? '90+' : null;
export const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
export const ymAdd = (ym, k) => { let y = +ym.slice(0, 4), m = +ym.slice(4) - 1 + k; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return `${y}${String(m + 1).padStart(2, '0')}`; };
export const quarterOf = ym => `${ym.slice(0, 4)}Q${Math.ceil(+ym.slice(4) / 3)}`;
export function monthList(fromYm, toYm) { const out = []; for (let m = fromYm; m <= toYm; m = ymAdd(m, 1)) out.push(m); return out; }
export function quarterList(months) { return [...new Set(months.map(quarterOf))]; }
const pad4 = v => String(v || '0').padStart(4, '0');

// API 거래(update_data.mjs fetchTrades 형식) → 최소 행. 중복 제거 키는 update_data.mjs와 같음.
export function compactRows(trades) {
  const seen = new Set(), rows = [];
  for (const t of trades) {
    const k = [t.aptSeq, t.ymd, t.floor, t.area, t.amt, t.aptDong].join('|');
    if (seen.has(k)) continue; seen.add(k);
    if (t.cdeal === 'O' || !(t.amt > 0) || t.dealingGbn === '직거래') continue;
    rows.push([t.umdCd + pad4(t.bonbun) + pad4(t.bubun), t.area, t.amt, +t.ymd.slice(8, 10) || 0, t.floor]);
  }
  return rows;
}

// 월별 행 묶음 {"<LAWD>_<YYYYMM>": rows} → items[id][b] = [{p, med, n}] (거래 없는 분기는 생략)
export function buildTrendItems(byGM, ids) {
  const want = new Set(ids), acc = {};
  for (const [gm, rows] of Object.entries(byGM)) {
    const [lawd, ym] = gm.split('_'); const q = quarterOf(ym);
    for (const r of rows) {
      const id = lawd + r[0]; if (!want.has(id)) continue;
      const b = bucketOf(r[1]); if (!b) continue;
      ((acc[id] ||= {})[b] ||= {})[q] ||= [];
      acc[id][b][q].push(r[2]);
    }
  }
  const items = {};
  for (const id of ids) {
    if (!acc[id]) continue;
    items[id] = {};
    for (const b of Object.keys(acc[id]).sort()) {
      items[id][b] = Object.keys(acc[id][b]).sort().map(p => ({ p, med: Math.round(median(acc[id][b][p])), n: acc[id][b][p].length }));
    }
  }
  return items;
}

// 어떤 구·월을 어디서 가져올지 계획(순수 함수, 시험용)
// memKeys: 이번 실행에서 이미 성공적으로 받은 구·월(6개월 창), cacheKeys: 캐시 파일이 있는 구·월
export function planMonths({ gus, months, curYm, recentMonths, memKeys, cacheKeys }) {
  const recentFrom = ymAdd(curYm, -(recentMonths - 1));
  const plan = [];
  for (const m of [...months].reverse()) for (const g of gus) { // 최근 달부터: 첫 실행이 중간에 끊겨도 최근 분기부터 채워짐
    const k = `${g}_${m}`, recent = m >= recentFrom;
    // 지난 달은 캐시 우선(한 번 쓴 캐시는 다시 쓰지 않음 → 매일 커밋 잡음 없음), 최근 달은 늘 새 값
    const src = (!recent && cacheKeys.has(k)) ? 'cache' : memKeys.has(k) ? 'mem' : 'fetch';
    plan.push({ k, g, m, recent, src, writeCache: !recent && src !== 'cache' });
  }
  return plan;
}

// 실행. io = { fetchTrades(lawd, ym), log, dir, now(Date, KST 기준 시각), offline }
export async function runTrend({ cfg, ids, windowTrades, io }) {
  const C = { ...TREND_DEFAULTS, ...cfg };
  const envMax = +(process.env.TREND_MAX_NEW_CALLS || '');
  const maxCalls = Number.isFinite(envMax) && process.env.TREND_MAX_NEW_CALLS ? envMax : +C.trendMaxNewCalls;
  const dir = io.dir || 'data/seoul', cdir = `${dir}/cache_trades`;
  await mkdir(cdir, { recursive: true });
  const curYm = io.now.toISOString().slice(0, 7).replace('-', '');
  const months = monthList(C.trendFrom.replace('-', ''), curYm);
  const gus = Object.keys(C.gu);
  const mem = windowTrades || new Map(); // Map "<LAWD>_<YYYYMM>" → API 거래 배열(받기 성공한 것만)
  const cacheKeys = new Set();
  const byGM = {};
  for (const g of gus) for (const m of months) {
    try { const j = JSON.parse(await readFile(`${cdir}/${g}_${m}.json`, 'utf8')); if (Array.isArray(j.rows)) { cacheKeys.add(`${g}_${m}`); byGM[`${g}_${m}`] = j.rows; } } catch { }
  }
  const plan = planMonths({ gus, months, curYm, recentMonths: C.recentMonths, memKeys: new Set(mem.keys()), cacheKeys });
  const t0 = Date.now(); let calls = 0, written = 0; const missing = [], errors = [];
  for (const p of plan) {
    let rows = null;
    if (p.src === 'cache') continue;
    if (p.src === 'mem') rows = compactRows(mem.get(p.k));
    else if (io.offline) { missing.push(p.k); continue; }
    else if (calls >= maxCalls || Date.now() - t0 > C.trendMaxMinutes * 60e3) { missing.push(p.k); continue; }
    else {
      try { const tr = await io.fetchTrades(p.g, p.m); calls += Math.max(1, Math.ceil(tr.length / 1000)); rows = compactRows(tr); }
      catch (e) { calls++; missing.push(p.k); errors.push(String(e.message).slice(0, 200)); continue; }
    }
    byGM[p.k] = rows;
    // 오프라인 점검(일부 거래 파일)으로는 캐시를 쓰지 않음
    if (p.writeCache && !io.offline) { await writeFile(`${cdir}/${p.k}.json`, JSON.stringify({ lawd: p.g, ym: p.m, n: rows.length, rows }) + '\n'); written++; }
  }
  const items = buildTrendItems(byGM, ids);
  const kst = io.now.toISOString();
  const out = {
    generatedAt: new Date().toISOString(), generatedAtKST: `${kst.slice(0, 10)} ${new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)}`,
    from: `${months[0].slice(0, 4)}-${months[0].slice(4)}`, to: `${curYm.slice(0, 4)}-${curYm.slice(4)}`, unit: 'quarter',
    periods: quarterList(months),
    note: `med=면적대 분기 중위 거래가(만원), n=거래 수. 해제·직거래 제외. ${quarterOf(months[0])}은 ${months[0].slice(0, 4)}-${months[0].slice(4)} 한 달만, 최근 분기는 신고 기한(계약 후 30일) 때문에 덜 찬 값.`,
    buckets: { '59': '55~63㎡', '70': '63~80㎡', '84': '80~90㎡', '90+': '90㎡ 초과' },
    coverage: { months: months.length, gus: gus.length, have: plan.length - missing.length, missing: missing.length },
    missing, items
  };
  await writeFile(`${dir}/trend.json`, JSON.stringify(out) + '\n');
  const summary = { newCalls: calls, cacheWritten: written, cacheHit: cacheKeys.size, missing: missing.length, items: Object.keys(items).length, errors: errors.slice(0, 5) };
  io.log?.(`추세: 후보 ${summary.items}개 단지 · 신규 호출 ${calls} · 캐시 새로 씀 ${written} · 캐시 사용 ${cacheKeys.size} · 못 받은 구·월 ${missing.length}`);
  return summary;
}
