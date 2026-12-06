import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeMarketTrades } from './market_stats.mjs';
import { buildMarketHistory, createTradeFetcher, historyPlan, kstDate, planHistoryJobs, runMarketHistory, summarizeHistoryRows } from './market_history.mjs';

const { gu } = JSON.parse(await readFile(new URL('../data/seoul/config.json', import.meta.url), 'utf8'));
const codes = Object.keys(gu), gu1 = codes[0], gu2 = codes[1];
const asOf = '2026-12-06';
const ym = (m, d = '15') => `${m.slice(0, 4)}-${m.slice(4)}-${d}`;
const trade = (code, month, overrides = {}) => ({ sggCd: code, ymd: ym(month), aptSeq: 'A', aptNm: '가', umdNm: '나', jibun: '1', area: 59, amt: 100, floor: 1, ...overrides });
const loggers = () => { const logs = []; return { logs, log: message => logs.push(message) }; };
const cell = (...rows) => summarizeHistoryRows(rows.map(([area, amt]) => [null, '', '', area, amt]));
const file = dir => join(dir, 'market-history.json');
const freshDir = async t => {
  const dir = await mkdtemp(join(tmpdir(), 'market-history-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
};
const request = (code, month) => [trade(code, month)];

const xmlTrade = (overrides = {}) => '<item>' + Object.entries({
  dealYear: '2026', dealMonth: '11', dealDay: '7', sggCd: gu1, dealAmount: '100,001',
  excluUseAr: '84.90', dealingGbn: '직거래', aptSeq: '1', ...overrides,
}).map(([tag, value]) => `<${tag}>${value}</${tag}>`).join('') + '</item>';
const page = ({ total = 0, size = 1000, pageNo = 1, contents = '' } = {}) =>
  `<response><header><resultCode>00</resultCode></header><body><items>${contents}</items><numOfRows>${size}</numOfRows><pageNo>${pageNo}</pageNo><totalCount>${total}</totalCount></body></response>`;
const respond = (text, status = 200, headers = {}) => new Response(text, { status, headers });

test('KST uses 60 fully ended months; provisional ends after 31 days including leap day', () => {
  assert.equal(kstDate(Date.parse('2026-11-30T14:59:59Z')), '2026-11-30');
  assert.equal(kstDate(Date.parse('2026-11-30T15:00:00Z')), '2026-12-01');
  const plan = historyPlan(asOf);
  assert.equal(plan.monthKeys.length, 60);
  assert.equal(plan.monthKeys[0], '202112');
  assert.equal(plan.monthKeys.at(-1), '202611');
  assert.deepEqual(plan.recent, ['202611', '202610', '202609']);
  assert.deepEqual(plan.months.slice(-2), [{ month: '2026-10', provisional: false }, { month: '2026-11', provisional: true }]);
  assert.equal(historyPlan('2024-03-30').months.at(-1).provisional, true);
  assert.equal(historyPlan('2024-03-31').months.at(-1).provisional, false);
  assert.deepEqual(historyPlan('2026-01-01').months.slice(-2), [{ month: '2025-11', provisional: false }, { month: '2025-12', provisional: true }]);
  assert.throws(() => historyPlan('2026-02-29'));
});

test('normalization keeps direct trades and valid total-only trades, skips duplicates, cancellations, and invalid prices', () => {
  const m = '202611';
  const raw = [
    trade(gu1, m, { aptSeq: 'direct', dealingGbn: '직거래', area: 55, amt: 100 }),
    trade(gu1, m, { aptSeq: 'direct', dealingGbn: '직거래', area: 55, amt: 100 }),
    trade(gu1, m, { aptSeq: 'one', area: 62.999, amt: 200 }),
    trade(gu1, m, { aptSeq: 'two', area: 63, amt: 300 }),
    trade(gu1, m, { aptSeq: 'three', area: 80, amt: 400 }),
    trade(gu1, m, { aptSeq: 'four', area: 89.999, amt: 500 }),
    trade(gu1, m, { aptSeq: 'five', area: 90, amt: 600 }),
    trade(gu1, m, { aptSeq: 'above84', area: 90.001, amt: 900 }),
    trade(gu1, m, { aptSeq: 'six', area: 54.999, amt: 700 }),
    trade(gu1, m, { aptSeq: 'seven', area: null, amt: 800 }),
    trade(gu1, m, { aptSeq: 'cancel', cdeal: 'O' }),
    trade(gu1, m, { aptSeq: 'cancel2', cancelDate: '20261201' }),
    trade(gu1, m, { aptSeq: 'invalid', amt: 0 }),
    trade(gu1, m, { aptSeq: 'invalid2', amt: -1 }),
    trade(gu1, m, { aptSeq: 'invalid3', amt: 'NaN' }),
    trade(gu1, '202610'), trade(gu2, m),
  ];
  assert.deepEqual(summarizeHistoryRows(normalizeMarketTrades(gu1, m, raw)), { all: [9, 500], '59': [2, 150], '84': [3, 500] });
});

test('city uses transaction counts as weights, and missing is distinct from known zero', () => {
  const cells = new Map([[`${gu1}_202611`, cell([59, 1], [59, 2], [84, 7])], [`${gu2}_202611`, cell([59, 7])], [`${gu1}_202610`, cell()]]);
  const out = buildMarketHistory({ gu: { [gu1]: gu[gu1], [gu2]: gu[gu2] }, asOf, cells });
  assert.deepEqual(out.city.all.at(-1), [4, 17 / 4]);
  assert.deepEqual(out.city['59'].at(-1), [3, 10 / 3]);
  assert.deepEqual(out.city['84'].at(-1), [1, 7]);
  assert.deepEqual(out.city.all.at(-2), [null, null]);
  assert.deepEqual(out.districts[0].series.all.at(-2), [0, null]);
  assert.deepEqual(out.districts[1].series.all.at(-2), [null, null]);
  assert.deepEqual(out.districts[1].series['84'].at(-1), [0, null]);
  assert.ok(out.coverage.missing.includes(`${gu2}_202610`));
  const frac = cell([59, 10], [59, 10], [59, 11]);
  assert.equal(frac['59'][1], 31 / 3);
});

test('bootstrap has exactly 1500 jobs and a complete daily run schedules 75 recent + 25 older', () => {
  const plan = historyPlan(asOf), cells = new Map();
  const initial = planHistoryJobs({ codes, plan, cells });
  assert.equal(initial.length, 1500);
  assert.equal(new Set(initial.map(j => j.key)).size, 1500);
  assert.deepEqual(initial.slice(0, 25).map(j => j.key), codes.map(code => `${code}_202611`));
  for (const { key } of initial) cells.set(key, cell());
  const daily = planHistoryJobs({ codes, plan, cells });
  assert.equal(daily.length, 100);
  assert.deepEqual([...new Set(daily.map(j => j.month))], [...plan.recent, plan.rotation]);
  assert.notEqual(plan.rotation, historyPlan('2026-12-07').rotation);
  const missing = initial.find(j => !daily.some(refresh => refresh.key === j.key));
  cells.delete(missing.key);
  const resumed = planHistoryJobs({ codes, plan, cells });
  assert.equal(resumed.length, 101);
  assert.deepEqual(resumed[75], missing);
  assert.deepEqual(planHistoryJobs({ codes, plan, cells, maxJobs: 1 }), daily.slice(0, 1));
});

test('writes atomically, reuses historical cells and refreshes same-day/monthly corrections', async t => {
  const dir = await freshDir(t);
  const { logs, log } = loggers();
  const boot = await runMarketHistory({ gu, asOf, dir, fetchTrades: request, log });
  assert.equal(boot.published, true);
  assert.equal(boot.attempted, 1500);
  assert.ok(logs[0].includes('100/1500'));
  assert.equal(boot.output.coverage.expected, 1500);
  assert.deepEqual(boot.output.coverage.missing, []);
  assert.deepEqual(boot.output.city.all.at(-1), [25, 100]);
  const next = await runMarketHistory({ gu, asOf, dir, fetchTrades: (code, month) => [trade(code, month, { amt: 200 })] });
  assert.equal(next.attempted, 100);
  assert.deepEqual(next.output.city.all.at(-1), [25, 200]);
  assert.deepEqual(next.output.city.all.at(historyPlan(asOf).monthKeys.indexOf(historyPlan(asOf).rotation)), [25, 200]);
  assert.deepEqual(next.output.city.all.at(-4), [25, 100]);
  assert.deepEqual(JSON.parse(await readFile(file(dir), 'utf8')), next.output);
  assert.deepEqual(await readdir(dir), ['market-history.json']);
});

test('retains data on refresh failure, reports stale without logging thrown keys, and clears stale on recovery', async t => {
  const dir = await freshDir(t);
  await runMarketHistory({ gu, asOf, dir, fetchTrades: request });
  const { log, logs } = loggers();
  const result = await runMarketHistory({ gu, asOf, dir, log, fetchTrades: (code, month) => {
    if (code === gu1 && month === '202611') throw new Error('private-key+%2B https://example.invalid/token');
    if (code === gu2 && month === '202611') return [];
    return request(code, month);
  } });
  assert.equal(result.published, true);
  assert.deepEqual(result.output.coverage.stale, [`${gu1}_202611`]);
  assert.deepEqual(result.output.coverage.missing, []);
  assert.deepEqual(result.output.districts[0].series.all.at(-1), [1, 100]);
  assert.deepEqual(result.output.districts[1].series.all.at(-1), [0, null]);
  assert.deepEqual(result.output.city.all.at(-1), [24, 100]);
  assert.equal(result.failed.get(`${gu1}_202611`), 'collect-failed');
  assert.doesNotMatch(logs.join('\n'), /private-key|https?:|%2B/);
  const recovered = await runMarketHistory({ gu, asOf, dir, fetchTrades: request });
  assert.equal(recovered.output.coverage.stale, undefined);
});

test('incomplete runs preserve prior artifact by default; explicit partial publishes only verified values', async t => {
  const dir = await freshDir(t);
  const missingMonth = '202612';
  const first = await runMarketHistory({ gu, asOf, dir, maxJobs: 1, fetchTrades: request });
  assert.equal(first.published, false);
  assert.deepEqual(await readdir(dir), []);
  await runMarketHistory({ gu, asOf, dir, fetchTrades: request });
  const saved = await readFile(file(dir), 'utf8');
  const fetchTrades = (code, month) => month === missingMonth && code === gu1 ? null : request(code, month);
  const next = await runMarketHistory({ gu, asOf: '2027-01-01', dir, fetchTrades });
  assert.equal(next.published, false);
  assert.equal(await readFile(file(dir), 'utf8'), saved);
  assert.deepEqual(next.output.coverage.missing, [`${gu1}_${missingMonth}`]);
  const partial = await runMarketHistory({ gu, asOf: '2027-01-01', dir, fetchTrades, allowPartial: true });
  assert.equal(partial.published, true);
  assert.deepEqual(partial.output.districts[0].series.all.at(-1), [null, null]);
  assert.deepEqual(partial.output.districts[0].series.all.at(-2), [1, 100]);
  assert.deepEqual(partial.output.city.all.at(-1), [null, null]);
  const resumed = await runMarketHistory({ gu, asOf: '2027-01-02', dir, fetchTrades: request });
  assert.deepEqual(resumed.output.city.all.at(-1), [25, 100]);
  assert.deepEqual(resumed.output.coverage.missing, []);
});

test('optional mature normalized cache seeds only absent older cells; corrupted prior cannot be overwritten', async t => {
  const dir = await freshDir(t), cacheDir = join(dir, 'cache');
  await mkdir(cacheDir);
  const plan = historyPlan(asOf);
  const [older, newer] = plan.monthKeys.filter(m => m !== plan.rotation);
  const writeCache = (month, fetchedOn) => writeFile(join(cacheDir, `${gu1}_${month}.json`), JSON.stringify({
    version: 1, code: gu1, month, fetchedOn, rows: [[null, '', '', 90, 123, ym(month)]],
  }));
  await writeCache(older, asOf);
  await writeCache(newer, ym(newer, '31'));
  const run = await runMarketHistory({ gu, asOf, dir, cacheDir, maxJobs: 1, allowPartial: true, fetchTrades: request });
  assert.deepEqual(run.output.districts[0].series.all[plan.monthKeys.indexOf(older)], [1, 123]);
  assert.deepEqual(run.output.districts[0].series['84'][plan.monthKeys.indexOf(older)], [1, 123]);
  assert.deepEqual(run.output.districts[0].series.all[plan.monthKeys.indexOf(newer)], [null, null]);
  const malformed = { ...run.output, coverage: { ...run.output.coverage, missing: [] } };
  const prior = JSON.stringify(malformed);
  await writeFile(file(dir), prior);
  await assert.rejects(runMarketHistory({ gu, asOf, dir, fetchTrades: () => assert.fail('invalid prior must not trigger API') }));
  assert.equal(await readFile(file(dir), 'utf8'), prior);
});

test('detailed endpoint pages exact counts and maps normalized trade fields', async () => {
  const calls = [];
  const fetchTrades = createTradeFetcher({ key: 'fake+/=', minIntervalMs: 0, fetchImpl: async url => {
    const parsed = new URL(url), p = parsed.searchParams;
    calls.push(p.get('pageNo'));
    assert.equal(parsed.pathname.split('/').at(-1), 'getRTMSDataSvcAptTradeDev');
    assert.equal(p.get('serviceKey'), 'fake+/=');
    assert.equal(p.get('LAWD_CD'), gu1);
    assert.equal(p.get('DEAL_YMD'), '202611');
    assert.equal(p.get('numOfRows'), '1000');
    return respond(page({ total: 2, size: 1, pageNo: +p.get('pageNo'), contents: xmlTrade({ aptSeq: p.get('pageNo') }) }));
  } });
  const parsed = await fetchTrades(gu1, '202611');
  assert.deepEqual(calls, ['1', '2']);
  assert.deepEqual(parsed.map(t => [t.amt, t.area, t.ymd, t.dealingGbn, t.aptSeq]), [
    [100001, 84.9, '2026-11-07', '직거래', '1'], [100001, 84.9, '2026-11-07', '직거래', '2'],
  ]);
  const zero = createTradeFetcher({ key: 'fake', minIntervalMs: 0, fetchImpl: async () => respond(page()) });
  assert.deepEqual(await zero(gu1, '202611'), []);
  const short = createTradeFetcher({ key: 'fake', minIntervalMs: 0, fetchImpl: async () => respond(page({ total: 1 })) });
  await assert.rejects(short(gu1, '202611'), { message: 'page-count-mismatch' });
  const incomplete = createTradeFetcher({ key: 'fake', minIntervalMs: 0, fetchImpl: async () => respond(page({ total: 1, contents: '<item></item>' })) });
  await assert.rejects(incomplete(gu1, '202611'), { message: 'invalid-row' });
});

test('rate-limit and network retries are paced and bounded; quota stops globally without provider text', async () => {
  let clock = 10_000, calls = 0;
  const times = [];
  const timing = { now: () => clock, sleep: async ms => { clock += ms; }, minIntervalMs: 180 };
  const fetchTrades = createTradeFetcher({ ...timing, key: 'fake', requestBudget: 4, fetchImpl: async () => {
    times.push(clock);
    if (++calls === 1) return respond('private-provider-body', 429, { 'retry-after': '2' });
    if (calls === 2) throw new Error('private-key https://example.invalid/secret');
    return respond(page());
  } });
  await fetchTrades(gu1, '202611');
  await fetchTrades(gu2, '202611');
  assert.deepEqual(times, [10_000, 12_000, 13_000, 13_180]);
  await assert.rejects(fetchTrades(gu1, '202610'), { message: 'request-budget' });
  const quota = createTradeFetcher({ ...timing, key: 'fake', fetchImpl: async () => {
    calls++;
    return respond('<OpenAPI_ServiceResponse><returnAuthMsg>secret echo</returnAuthMsg><returnReasonCode>22</returnReasonCode></OpenAPI_ServiceResponse>');
  } });
  await assert.rejects(quota(gu1, '202611'), { message: 'daily-quota' });
  await assert.rejects(quota(gu2, '202611'), { message: 'daily-quota' });
  assert.equal(calls, 5);
});
