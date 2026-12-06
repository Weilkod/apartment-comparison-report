// 서울 아파트 매매 실거래 장기 월별 집계 (가격: 만원, 계약일: KST).
// 저장소 루트에서 node scripts/market_history.mjs. DATA_GO_KR_KEY는 디코딩 인증키.
import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { normalizeMarketTrades } from './market_stats.mjs';
import { monthList, ymAdd } from './trend.mjs';

const DAY = 86_400_000;
const BANDS = ['all', '59', '84'];
const SOURCE = '국토교통부 아파트 매매 실거래 상세 API (계약일 기준 자체 집계)';
const SEOUL = '11110 11140 11170 11200 11215 11230 11260 11290 11305 11320 11350 11380 11410 11440 11470 11500 11530 11545 11560 11590 11620 11650 11680 11710 11740'.split(' ');
const ENDPOINT = 'https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev';
const keyOf = (code, month) => `${code}_${month}`;
const day = s => Date.parse(s + 'T00:00:00Z');
const iso = t => new Date(t).toISOString().slice(0, 10);
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(day(s)) && iso(day(s)) === s;
const keyMonth = s => s.slice(0, 7).replace('-', '');
const label = m => m.slice(0, 4) + '-' + m.slice(4);
// Keep chart categories aligned with the live short-period data, including exactly 90㎡.
const band = a => a >= 55 && a < 63 ? '59' : a >= 80 && a <= 90 ? '84' : null;
const delay = ms => new Promise(resolveDelay => setTimeout(resolveDelay, ms));
const bandsOf = fn => Object.fromEntries(BANDS.map(b => [b, fn(b)]));

export const kstDate = (time = Date.now()) => iso(Number(time) + 9 * 3_600_000);

export function historyPlan(asOf) {
  if (!isDate(asOf) || Number(asOf.slice(0, 4)) < 1005) throw new Error('KST 기준일이 잘못되었습니다.');
  const end = ymAdd(keyMonth(asOf), -1);
  const monthKeys = monthList(ymAdd(end, -59), end);
  const mature = day(asOf) - 31 * DAY;
  const older = monthKeys.slice(0, -3);
  const slot = Math.floor(day(asOf) / DAY) % older.length;
  return {
    monthKeys,
    months: monthKeys.map(m => ({ month: label(m), provisional: day(label(ymAdd(m, 1)) + '-01') - DAY > mature })),
    recent: monthKeys.slice(-3).reverse(),
    rotation: older[(slot + older.length) % older.length],
  };
}

// Recent first; on a resumed backfill, advance missing coverage before the old correction pass.
export function planHistoryJobs({ codes, plan, cells, maxJobs = 1500 }) {
  const jobs = new Map();
  const add = (code, month) => jobs.set(keyOf(code, month), { code, month, key: keyOf(code, month) });
  for (const month of plan.recent) for (const code of codes) add(code, month);
  for (const month of [...plan.monthKeys].reverse()) for (const code of codes) {
    if (!cells.has(keyOf(code, month))) add(code, month);
  }
  for (const code of codes) add(code, plan.rotation);
  return [...jobs.values()].slice(0, maxJobs);
}

export function summarizeHistoryRows(rows) {
  const sums = bandsOf(() => [0, 0]);
  for (const [, , , area, price] of rows) {
    sums.all[0]++;
    sums.all[1] += price;
    const b = band(area);
    if (b) {
      sums[b][0]++;
      sums[b][1] += price;
    }
  }
  return bandsOf(b => {
    const [n, sum] = sums[b];
    if (!Number.isFinite(sum)) throw new Error('실거래 합계가 올바르지 않습니다.');
    return [n, n ? sum / n : null]; // Do not round: later runs may use this cell to recompute the city.
  });
}

export function buildMarketHistory({ gu, asOf, cells, stale = new Set() }) {
  const { monthKeys, months } = historyPlan(asOf);
  const codes = Object.keys(gu);
  const missing = [];
  const retainedStale = [];
  const city = bandsOf(() => []);
  const districts = codes.map(code => ({ code, name: gu[code], series: bandsOf(() => []) }));
  for (const month of monthKeys) {
    let complete = true;
    const sums = bandsOf(() => [0, 0]);
    for (const district of districts) {
      const key = keyOf(district.code, month);
      const cell = cells.get(key);
      if (!cell) {
        complete = false;
        missing.push(key);
      } else if (stale.has(key)) {
        retainedStale.push(key);
      }
      for (const b of BANDS) {
        const tuple = cell ? cell[b] : [null, null];
        district.series[b].push(tuple);
        if (tuple[0]) {
          sums[b][0] += tuple[0];
          sums[b][1] += tuple[0] * tuple[1];
        }
      }
    }
    for (const b of BANDS) {
      const [n, sum] = sums[b];
      city[b].push(complete ? [n, n ? sum / n : null] : [null, null]);
    }
  }
  return { version: 1, asOf, source: SOURCE, months, city, districts,
    coverage: { expected: codes.length * monthKeys.length, missing, ...(retainedStale.length && { stale: retainedStale }) } };
}

function readPrior(prior, codes, asOf) {
  const cells = new Map(), stale = new Set();
  if (prior === undefined) return { cells, stale };
  const invalid = () => { throw new Error('기존 시장 장기이력의 자료 형식이 올바르지 않습니다.'); };
  if (prior?.version !== 1 || !isDate(prior.asOf) || prior.asOf > asOf) invalid();
  const { monthKeys, months } = historyPlan(prior.asOf);
  if (prior.months?.length !== months.length || !months.every((m, i) => m.month === prior.months[i]?.month && m.provisional === prior.months[i]?.provisional) ||
    !Array.isArray(prior.districts) || prior.districts.length !== codes.length || prior.coverage?.expected !== codes.length * months.length ||
    !Array.isArray(prior.coverage?.missing)) invalid();
  const missing = new Set(prior.coverage.missing);
  if (missing.size !== prior.coverage.missing.length) invalid();
  const districtSet = new Set();
  for (const district of prior.districts) {
    if (!codes.includes(district?.code) || districtSet.has(district.code) || !BANDS.every(b => Array.isArray(district.series?.[b]) && district.series[b].length === months.length)) invalid();
    districtSet.add(district.code);
    for (const [i, month] of monthKeys.entries()) {
      const key = keyOf(district.code, month);
      const cell = bandsOf(b => district.series[b][i]);
      const absent = missing.delete(key);
      for (const b of BANDS) {
        const tuple = cell[b];
        if (!Array.isArray(tuple) || tuple.length !== 2) invalid();
        const [n, avg] = tuple;
        if (absent ? n !== null || avg !== null : !Number.isSafeInteger(n) || n < 0 || (n === 0 ? avg !== null : !Number.isFinite(avg) || avg <= 0)) invalid();
      }
      if (absent) continue;
      if (cell['59'][0] + cell['84'][0] > cell.all[0]) invalid();
      cells.set(key, cell);
    }
  }
  if (missing.size) invalid();
  const oldStale = prior.coverage.stale ?? [];
  if (!Array.isArray(oldStale)) invalid();
  for (const key of oldStale) {
    if (!cells.has(key) || stale.has(key)) invalid();
    stale.add(key);
  }
  return { cells, stale };
}

async function reuseCache({ cacheDir, codes, plan, asOf, cells }) {
  if (!cacheDir) return;
  for (const month of plan.monthKeys.slice(0, -3)) for (const code of codes) {
    const key = keyOf(code, month);
    if (cells.has(key)) continue;
    try {
      const cache = JSON.parse(await readFile(join(cacheDir, key + '.json'), 'utf8'));
      if (cache?.version !== 1 || cache.code !== code || cache.month !== month || !isDate(cache.fetchedOn) || cache.fetchedOn > asOf ||
        !Array.isArray(cache.rows) || !cache.rows.every(r => Array.isArray(r) && r.length === 6 &&
          (r[3] === null || Number.isFinite(r[3]) && r[3] > 0) && Number.isFinite(r[4]) && r[4] > 0 &&
          isDate(r[5]) && keyMonth(r[5]) === month && r[5] <= cache.fetchedOn)) continue;
      // Only use caches taken at/after the end of the 31-day provisional period.
      const monthEnd = day(label(ymAdd(month, 1)) + '-01') - DAY;
      if (day(cache.fetchedOn) - monthEnd >= 31 * DAY) cells.set(key, summarizeHistoryRows(cache.rows));
    } catch { /* Optional cache: any unreadable or malformed record is collected from the API. */ }
  }
}

async function readOutput(filename) {
  try { return JSON.parse(await readFile(filename, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return undefined; throw new Error('기존 시장 장기이력을 읽을 수 없습니다.'); }
}

async function publish(filename, output) {
  const temp = `${filename}.${randomUUID()}.tmp`;
  try {
    await writeFile(temp, JSON.stringify(output) + '\n', { flag: 'wx' });
    await rename(temp, filename);
  } catch {
    await rm(temp, { force: true }).catch(() => {});
    throw new Error('시장 장기이력 파일을 저장할 수 없습니다.');
  }
}

export async function runMarketHistory({ gu, asOf, fetchTrades, dir = 'data/seoul', cacheDir, maxJobs = 1500, concurrency = 4, allowPartial = false, log = () => {} }) {
  if (!gu || Object.keys(gu).length !== SEOUL.length || !SEOUL.every(code => typeof gu[code] === 'string' && gu[code].trim())) {
    throw new Error('서울 자치구 설정에 올바른 25개 코드가 필요합니다.');
  }
  if (!Number.isSafeInteger(maxJobs) || maxJobs < 1 || !Number.isSafeInteger(concurrency) || concurrency < 1 || concurrency > 8) {
    throw new Error('시장 장기이력 요청 한도가 올바르지 않습니다.');
  }
  const codes = Object.keys(gu), plan = historyPlan(asOf);
  const filename = join(dir, 'market-history.json');
  const { cells, stale } = readPrior(await readOutput(filename), codes, asOf);
  await reuseCache({ cacheDir, codes, plan, asOf, cells });
  const allJobs = planHistoryJobs({ codes, plan, cells, maxJobs: Infinity });
  const jobs = allJobs.slice(0, maxJobs);
  const failed = new Map();
  let cursor = 0, attempted = 0, completed = 0, stopped = null;
  const collect = async () => {
    while (!stopped && cursor < jobs.length) {
      const { code, month, key } = jobs[cursor++];
      attempted++;
      try {
        const raw = await fetchTrades(code, month);
        const cell = summarizeHistoryRows(normalizeMarketTrades(code, month, raw));
        cells.set(key, cell);
        stale.delete(key);
      } catch (e) {
        const reason = e instanceof TradeError ? e.code : 'collect-failed';
        failed.set(key, reason);
        if (cells.has(key)) stale.add(key);
        if (e instanceof TradeError && e.halt) stopped = reason;
      }
      if (++completed % 100 === 0 && completed < jobs.length) log(`시장 장기이력 수집: ${completed}/${jobs.length} 구·월 처리, 실패 ${failed.size}.`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, collect));
  // A stop or an explicit job limit may leave scheduled corrections unverified.
  for (const { key } of allJobs.slice(cursor)) if (cells.has(key)) stale.add(key);
  const output = buildMarketHistory({ gu, asOf, cells, stale });
  const { expected, missing, stale: staleKeys = [] } = output.coverage;
  const published = !missing.length || (allowPartial && missing.length < expected);
  if (published) await publish(filename, output);
  const reasons = [...new Set(failed.values())].sort().join(',');
  log(`시장 장기이력: ${expected - missing.length}/${expected} 구·월, 미수집 ${missing.length}, 기존값 유지 ${staleKeys.length}, 수집 실패 ${failed.size}${reasons ? ' (' + reasons + ')' : ''}. ${published ? '저장 완료' : '미저장(기존 파일 보존)'}.`);
  return { published, output, failed, attempted, planned: jobs.length, stopped };
}

class TradeError extends Error {
  constructor(code, { retry = false, throttled = false, retryAfter = 0, halt = false } = {}) {
    super(code); // Only fixed codes below; never retain provider text, URLs, or native error causes.
    Object.assign(this, { code, retry, throttled, retryAfter, halt });
  }
}

const xmlTag = (text, name) => text.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1].trim() ?? '';
const unsigned = s => /^\d+$/.test(s) && Number.isSafeInteger(Number(s));
const xmlRow = it => {
  const get = name => xmlTag(it, name);
  for (const name of ['dealYear', 'dealMonth', 'dealDay', 'dealAmount']) {
    if (!it.includes(`<${name}>`)) throw new TradeError('invalid-row');
  }
  return {
    aptNm: get('aptNm'), aptSeq: get('aptSeq'), sggCd: get('sggCd'), umdCd: get('umdCd'), umdNm: get('umdNm'),
    bonbun: get('bonbun'), bubun: get('bubun'), jibun: get('jibun'), buildYear: +get('buildYear'),
    area: +get('excluUseAr'), amt: +get('dealAmount').replace(/,/g, ''), floor: +get('floor'),
    ymd: `${get('dealYear')}-${get('dealMonth').padStart(2, '0')}-${get('dealDay').padStart(2, '0')}`,
    cdeal: get('cdealType'), cancelDate: get('cdealDay'), roadNm: get('roadNm'), aptDong: get('aptDong'), dealingGbn: get('dealingGbn'),
  };
};

// One shared limiter for all workers, including retries and every page. The hard request budget counts attempts.
export function createTradeFetcher({ key, fetchImpl = globalThis.fetch, minIntervalMs = 180, requestBudget = 8000, sleep = delay, now = Date.now }) {
  if (typeof key !== 'string' || !key.trim()) throw new TradeError('missing-key');
  if (!Number.isSafeInteger(minIntervalMs) || minIntervalMs < 0 || !Number.isSafeInteger(requestBudget) || requestBudget < 1) throw new TradeError('invalid-limit');
  let nextStart = 0, pausedUntil = 0, used = 0, stopped = null;
  const stop = code => {
    stopped ??= new TradeError(code, { halt: true });
    return stopped;
  };
  const acquire = async () => {
    while (true) {
      if (stopped) throw stopped;
      if (used >= requestBudget) throw stop('request-budget');
      const t = now(), wait = Math.max(nextStart, pausedUntil) - t;
      if (wait > 0) { await sleep(wait); continue; }
      nextStart = t + minIntervalMs;
      used++;
      return;
    }
  };
  const pageText = async (code, month, page) => {
    for (let attempt = 0; attempt < 4; attempt++) {
      await acquire();
      try {
        const query = new URLSearchParams({ serviceKey: key.trim(), LAWD_CD: code, DEAL_YMD: month, pageNo: String(page), numOfRows: '1000' });
        const response = await fetchImpl(`${ENDPOINT}?${query}`, { signal: AbortSignal.timeout(15_000), redirect: 'error' });
        const text = await response.text();
        const result = xmlTag(text, 'resultCode'), reason = xmlTag(text, 'returnReasonCode') || result;
        const providerMsg = `${xmlTag(text, 'returnAuthMsg')} ${xmlTag(text, 'errMsg')} ${xmlTag(text, 'resultMsg')}`;
        if (/DAILY[A-Z_ ]*LIMIT|LIMITED_NUMBER_OF_SERVICE_REQUESTS/.test(providerMsg) || /^0*22$/.test(reason)) throw stop('daily-quota');
        if (response.status === 429 || /PER_SECOND_EXCEEDS/.test(providerMsg) || /^0*23$/.test(reason)) {
          const retryAfter = response.headers?.get('retry-after');
          const after = /^\d+$/.test(retryAfter ?? '') ? +retryAfter * 1000 : Date.parse(retryAfter ?? '') - now();
          throw new TradeError('rate-limit', { retry: true, throttled: true, retryAfter: Math.max(0, Math.min(30_000, after || 0)) });
        }
        if (response.status === 401 || response.status === 403 || /^0*(20|30|31|32)$/.test(reason)) throw stop('access-denied');
        if (response.status >= 500 || response.status === 408 || /^0*(1|4|5|21)$/.test(reason)) throw new TradeError('provider-unavailable', { retry: true });
        if (!response.ok || !/^0+$/.test(result)) throw new TradeError('provider-response');
        return text;
      } catch (raw) {
        const e = raw instanceof TradeError ? raw : new TradeError('network-error', { retry: true });
        const backoff = Math.max(e.retryAfter, (e.throttled ? 1500 : 500) * (2 ** attempt));
        if (e.throttled) pausedUntil = Math.max(pausedUntil, now() + backoff);
        if (attempt === 3 || !e.retry) throw e;
        if (!e.throttled) await sleep(backoff);
      }
    }
  };
  return async (code, month) => {
    if (!SEOUL.includes(code) || !/^\d{4}(0[1-9]|1[0-2])$/.test(month)) throw new TradeError('invalid-cell');
    const out = [];
    let page = 1, pageSize = 1000, total;
    do {
      const text = await pageText(code, month, page);
      const count = xmlTag(text, 'totalCount'), size = xmlTag(text, 'numOfRows'), pageNo = xmlTag(text, 'pageNo');
      if (!unsigned(count) || (pageNo && (!unsigned(pageNo) || +pageNo !== page)) ||
        (size && (!unsigned(size) || +size < 1 || +size > 1000))) throw new TradeError('invalid-page');
      if (page === 1) {
        total = +count;
        if (size) pageSize = +size;
      } else if (+count !== total || (size && +size !== pageSize)) throw new TradeError('pagination-changed');
      const items = text.match(/<item>[\s\S]*?<\/item>/g) ?? [];
      if (items.length !== Math.min(pageSize, total - out.length)) throw new TradeError('page-count-mismatch');
      for (const item of items) out.push(xmlRow(item));
      page++;
    } while (out.length < total);
    return out;
  };
}

async function cli() {
  const { DATA_GO_KR_KEY: key, NOW_KST, MARKET_HISTORY_CACHE_DIR: cacheDir,
    MARKET_HISTORY_MAX_JOBS: limit, MARKET_HISTORY_ALLOW_PARTIAL: partial } = process.env;
  // Do not log raw exceptions here: transport/library errors may carry credentials in the URL.
  try {
    if (!key?.trim()) { console.error('DATA_GO_KR_KEY가 없습니다.'); return 1; }
    const { gu } = JSON.parse(await readFile('data/seoul/config.json', 'utf8'));
    const result = await runMarketHistory({ gu, asOf: NOW_KST || kstDate(), fetchTrades: createTradeFetcher({ key }),
      maxJobs: limit === undefined ? 1500 : Number(limit), allowPartial: partial === '1', cacheDir, log: console.log });
    return result.published ? 0 : 1;
  } catch {
    console.error('시장 장기이력 실행 실패. 집계일, 환경변수, 설정 및 기존 파일을 확인하세요.');
    return 1;
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) process.exitCode = await cli();
