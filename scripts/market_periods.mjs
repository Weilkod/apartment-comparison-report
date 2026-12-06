// 서울 아파트 매매 실거래 기간별 변동 집계 (가격: 만원, 계약일: KST, 해제 거래 제외).
// 저장소 루트에서 node scripts/market_periods.mjs. DATA_GO_KR_KEY는 디코딩 인증키.
// - 일별 캐시: data/seoul/market-daily/YYYY-MM.json (구 × 면적대 × 일자별 [건수, 합계]) + index.json(구·월 조회일)
// - 공개 결과: data/seoul/market-periods.json (기준일까지 가격 창, 신고 기한 30일을 뺀 거래량 창)
import { readFile, writeFile, rename, rm, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { normalizeMarketTrades } from './market_stats.mjs';
import { createTradeFetcher, kstDate } from './market_history.mjs';
import { monthList, ymAdd } from './trend.mjs';

const DAY = 86_400_000;
export const BANDS = ['all', '59', '84'];
export const REPORT_LAG_DAYS = 30;
const SOURCE = '국토교통부 아파트 매매 실거래 상세 API (계약일 기준, 해제 거래 제외)';
const BAND_LABELS = { all: '전체 전용면적', '59': '59㎡급 (55㎡ 이상, 63㎡ 미만)', '84': '84㎡급 (80㎡ 이상, 90㎡ 이하)' };
export const PERIODS = [
  { key: '30d', label: '최근 30일', days: 30, yoy: true },
  { key: '90d', label: '최근 90일', days: 90, yoy: true },
  { key: '180d', label: '최근 180일', days: 180, yoy: true },
  { key: '1y', label: '최근 1년', years: 1, yoy: false },
  { key: '2y', label: '최근 2년', years: 2, yoy: false },
  { key: '3y', label: '최근 3년', years: 3, yoy: false },
  { key: '4y', label: '최근 4년', years: 4, yoy: false },
  { key: '5y', label: '최근 5년', years: 5, yoy: false },
];
const band = a => a >= 55 && a < 63 ? '59' : a >= 80 && a <= 90 ? '84' : null;
const day = s => Date.parse(s + 'T00:00:00Z');
const iso = t => new Date(t).toISOString().slice(0, 10);
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(day(s)) && iso(day(s)) === s;
const keyMonth = s => s.slice(0, 7).replace('-', '');
const label = m => m.slice(0, 4) + '-' + m.slice(4);
const keyOf = (code, month) => `${code}_${month}`;
export const daysIn = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(4), 0)).getUTCDate();
export const addDays = (s, k) => iso(day(s) + k * DAY);
// N년 이동. 2월 29일은 평년에서 2월 28일로 맞춘다.
export function addYears(s, k) {
  const y = +s.slice(0, 4) + k, m = s.slice(5, 7), d = +s.slice(8, 10);
  const last = daysIn(`${y}${m}`);
  return `${y}-${m}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

// 기간 창: days는 to-(days-1)..to, years는 N년 전 다음 날..to. prev는 바로 앞의 같은 길이, yoy는 1년 전 같은 기간.
export function periodRange(p, to) {
  const span = t => p.days ? { from: addDays(t, -(p.days - 1)), to: t } : { from: addDays(addYears(t, -p.years), 1), to: t };
  const cur = span(to);
  const prev = span(addDays(cur.from, -1));
  const yoy = p.yoy ? { from: addYears(cur.from, -1), to: addYears(cur.to, -1) } : null;
  return { cur, prev, yoy };
}

export function periodWindows(asOf, lag = REPORT_LAG_DAYS) {
  if (!isDate(asOf)) throw new Error('기준일이 잘못되었습니다.');
  const countTo = addDays(asOf, -lag);
  return Object.fromEntries(PERIODS.map(p => [p.key, { price: periodRange(p, asOf), count: periodRange(p, countTo) }]));
}

const rangesOf = w => [w.price.cur, w.price.prev, w.price.yoy, w.count.cur, w.count.prev, w.count.yoy].filter(Boolean);
const monthsOfRange = r => monthList(keyMonth(r.from), keyMonth(r.to));
export function monthsForPeriod(w) { return [...new Set(rangesOf(w).flatMap(monthsOfRange))].sort(); }
export function neededMonths(asOf) {
  const ws = periodWindows(asOf);
  return [...new Set(Object.values(ws).flatMap(monthsForPeriod))].sort();
}

// 정규화된 실거래 행 → 한 구·월의 일별 [건수 배열, 합계 배열] (면적대별)
export function summarizeDaily(month, rows) {
  const n = daysIn(month);
  const out = Object.fromEntries(BANDS.map(b => [b, [Array(n).fill(0), Array(n).fill(0)]]));
  for (const r of rows) {
    const area = r[3], price = r[4], date = r[5];
    if (keyMonth(date) !== month) continue;
    const i = +date.slice(8, 10) - 1;
    const put = b => { out[b][0][i]++; out[b][1][i] += price; };
    put('all');
    const b = band(area);
    if (b) put(b);
  }
  for (const b of BANDS) if (!out[b][1].every(Number.isSafeInteger)) throw new Error('실거래 합계가 올바르지 않습니다.');
  return out;
}

function validDaily(month, cell) {
  const n = daysIn(month);
  return cell && BANDS.every(b => Array.isArray(cell[b]) && cell[b].length === 2 && cell[b].every(a => Array.isArray(a) && a.length === n && a.every(v => Number.isSafeInteger(v) && v >= 0)));
}

// 구·월 일별 캐시(cells: Map key→daily)로 범위 합계. 하나라도 없으면 null.
export function sumRange(cells, codes, b, r) {
  let n = 0, sum = 0;
  for (const m of monthsOfRange(r)) {
    const nd = daysIn(m);
    const lo = keyMonth(r.from) === m ? +r.from.slice(8, 10) : 1;
    const hi = keyMonth(r.to) === m ? +r.to.slice(8, 10) : nd;
    for (const code of codes) {
      const c = cells.get(keyOf(code, m));
      if (!c) return null;
      for (let d = lo; d <= hi; d++) { n += c[b][0][d - 1]; sum += c[b][1][d - 1]; }
    }
  }
  return { n, sum };
}

const round2 = v => Math.round(v * 100) / 100;
const priceTuple = s => s ? [s.n, s.n ? round2(s.sum / s.n) : null] : null;

function metrics(cells, codes, w) {
  return Object.fromEntries(BANDS.map(b => {
    const s = r => r ? sumRange(cells, codes, b, r) : null;
    const pc = s(w.price.cur), pp = s(w.price.prev), py = s(w.price.yoy);
    const cc = s(w.count.cur), cp = s(w.count.prev), cy = s(w.count.yoy);
    return [b, {
      price: { cur: priceTuple(pc), prev: priceTuple(pp), yoy: w.price.yoy ? priceTuple(py) : null },
      count: { cur: cc ? cc.n : null, prev: cp ? cp.n : null, yoy: w.count.yoy && cy ? cy.n : null },
    }];
  }));
}

export function buildMarketPeriods({ gu, asOf, cells }) {
  const codes = Object.keys(gu);
  const windows = periodWindows(asOf);
  const need = neededMonths(asOf);
  const missingCells = [];
  for (const m of need) for (const code of codes) if (!cells.has(keyOf(code, m))) missingCells.push(keyOf(code, m));
  const ready = Object.fromEntries(PERIODS.map(p => [p.key, monthsForPeriod(windows[p.key]).every(m => codes.every(code => cells.has(keyOf(code, m))))]));
  const city = {}, districts = {};
  for (const code of codes) districts[gu[code]] = {};
  for (const p of PERIODS) {
    if (!ready[p.key]) continue;
    city[p.key] = metrics(cells, codes, windows[p.key]);
    for (const code of codes) districts[gu[code]][p.key] = metrics(cells, [code], windows[p.key]);
  }
  return {
    version: 1, asOf, reportLagDays: REPORT_LAG_DAYS, source: SOURCE, bands: BAND_LABELS,
    periods: PERIODS.map(p => ({ key: p.key, label: p.label, yoy: p.yoy, ready: ready[p.key] })),
    windows, city, districts,
    coverage: { fromMonth: label(need[0]), toMonth: label(need[need.length - 1]), missingCells: missingCells.length, complete: missingCells.length === 0 },
  };
}

// 수집 계획: 미성숙(월말+31일 이전 조회) 셀 재수집 → 빠진 셀(최근 월부터) → 하루 한 달 순환 재확인
export function planPeriodJobs({ codes, asOf, index, have, maxJobs = Infinity }) {
  const need = neededMonths(asOf);
  const jobs = new Map();
  const add = (code, month) => jobs.set(keyOf(code, month), { code, month, key: keyOf(code, month) });
  const mature = (month, fetchedOn) => fetchedOn && day(fetchedOn) - day(label(month) + '-' + String(daysIn(month)).padStart(2, '0')) >= 31 * DAY;
  for (const m of [...need].reverse()) for (const code of codes) {
    const k = keyOf(code, m);
    if (have.has(k) && !mature(m, index[k])) add(code, m);
  }
  for (const m of [...need].reverse()) for (const code of codes) if (!have.has(keyOf(code, m))) add(code, m);
  const older = need.filter(m => mature(m, asOf));
  if (older.length) {
    const rot = older[Math.floor(day(asOf) / DAY) % older.length];
    for (const code of codes) if (have.has(keyOf(code, rot))) add(code, rot);
  }
  return [...jobs.values()].slice(0, maxJobs);
}

const dailyDir = dir => join(dir, 'market-daily');
async function readJson(file) {
  try { return JSON.parse(await readFile(file, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return undefined; throw new Error('기간 집계 캐시를 읽을 수 없습니다.'); }
}
async function writeAtomic(file, text) {
  const temp = `${file}.${randomUUID()}.tmp`;
  try { await writeFile(temp, text, { flag: 'wx' }); await rename(temp, file); }
  catch { await rm(temp, { force: true }).catch(() => {}); throw new Error('기간 집계 파일을 저장할 수 없습니다.'); }
}

export async function loadDaily(dir, codes) {
  const idx = (await readJson(join(dailyDir(dir), 'index.json'))) ?? { version: 1, cells: {} };
  if (idx.version !== 1 || typeof idx.cells !== 'object') throw new Error('기간 집계 색인 형식 오류');
  const cells = new Map(), index = {};
  const months = [...new Set(Object.keys(idx.cells).map(k => k.split('_')[1]))];
  for (const m of months) {
    const f = await readJson(join(dailyDir(dir), label(m) + '.json'));
    if (!f || f.version !== 1 || f.month !== label(m)) continue;
    for (const code of codes) {
      const k = keyOf(code, m);
      if (idx.cells[k] && isDate(idx.cells[k]) && validDaily(m, f.gu?.[code])) { cells.set(k, f.gu[code]); index[k] = idx.cells[k]; }
    }
  }
  return { cells, index };
}

async function saveDaily(dir, codes, cells, index, touched) {
  await mkdir(dailyDir(dir), { recursive: true });
  for (const m of [...touched].sort()) {
    const gu = {};
    for (const code of codes) { const c = cells.get(keyOf(code, m)); if (c) gu[code] = c; }
    const file = join(dailyDir(dir), label(m) + '.json');
    const text = JSON.stringify({ version: 1, month: label(m), gu }) + '\n';
    const old = await readFile(file, 'utf8').catch(() => null);
    if (old !== text) await writeAtomic(file, text);
  }
  const sorted = Object.fromEntries(Object.keys(index).sort().map(k => [k, index[k]]));
  await writeAtomic(join(dailyDir(dir), 'index.json'), JSON.stringify({ version: 1, cells: sorted }) + '\n');
}

export async function runMarketPeriods({ gu, asOf, fetchTrades, dir = 'data/seoul', maxJobs = 4000, concurrency = 4, log = () => {} }) {
  const codes = Object.keys(gu);
  if (codes.length !== 25) throw new Error('서울 자치구 설정에 25개 코드가 필요합니다.');
  const { cells, index } = await loadDaily(dir, codes);
  const jobs = planPeriodJobs({ codes, asOf, index, have: new Set(cells.keys()), maxJobs });
  const touched = new Set();
  const failed = new Map();
  let cursor = 0, stopped = null, done = 0;
  const work = async () => {
    while (!stopped && cursor < jobs.length) {
      const { code, month, key } = jobs[cursor++];
      try {
        const rows = normalizeMarketTrades(code, month, await fetchTrades(code, month));
        cells.set(key, summarizeDaily(month, rows));
        index[key] = asOf;
        touched.add(month);
      } catch (e) {
        failed.set(key, e?.code || 'collect-failed');
        if (e?.halt) stopped = e.code;
      }
      if (++done % 200 === 0) log(`기간 집계 수집: ${done}/${jobs.length} 구·월, 실패 ${failed.size}.`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, work));
  if (touched.size) await saveDaily(dir, codes, cells, index, touched);
  const output = buildMarketPeriods({ gu, asOf, cells });
  const anyReady = output.periods.some(p => p.ready);
  if (anyReady || output.coverage.complete) await writeAtomic(join(dir, 'market-periods.json'), JSON.stringify(output) + '\n');
  const reasons = [...new Set(failed.values())].sort().join(',');
  log(`기간 집계: 계획 ${jobs.length}, 처리 ${done}, 실패 ${failed.size}${reasons ? ' (' + reasons + ')' : ''}${stopped ? ', 중단 ' + stopped : ''}. 필요 ${output.coverage.fromMonth}~${output.coverage.toMonth}, 미수집 ${output.coverage.missingCells}, 준비 ${output.periods.filter(p => p.ready).map(p => p.key).join(',') || '없음'}.`);
  return { output, failed, stopped, planned: jobs.length };
}

async function cli() {
  const { DATA_GO_KR_KEY: key, NOW_KST, MARKET_PERIODS_MAX_JOBS: limit, MARKET_PERIODS_BUDGET: budget } = process.env;
  try {
    if (!key?.trim()) { console.error('DATA_GO_KR_KEY가 없습니다.'); return 1; }
    const { gu } = JSON.parse(await readFile('data/seoul/config.json', 'utf8'));
    const fetchTrades = createTradeFetcher({ key, requestBudget: budget ? Number(budget) : 6000 });
    const { output, stopped } = await runMarketPeriods({ gu, asOf: NOW_KST || kstDate(), fetchTrades,
      maxJobs: limit ? Number(limit) : 4000, log: console.log });
    // 할당량 소진 등으로 일부만 모아도 다음 실행에서 이어 받는다. 인증 거부만 실패로 본다.
    return stopped === 'access-denied' || !output ? 1 : 0;
  } catch {
    console.error('기간 집계 실행 실패. 기준일, 환경변수, 설정 및 캐시 파일을 확인하세요.');
    return 1;
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) process.exitCode = await cli();
