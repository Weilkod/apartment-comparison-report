import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addYears, buildMarketPeriods, neededMonths, periodWindows, planPeriodJobs, runMarketPeriods, sumRange, summarizeDaily, daysIn } from './market_periods.mjs';
import { monthList } from './trend.mjs';

const { gu } = JSON.parse(await readFile(new URL('../data/seoul/config.json', import.meta.url), 'utf8'));
const codes = Object.keys(gu);
const asOf = '2026-12-06';

test('창 계산: 30일·1년·5년, 직전·전년, 거래량 30일 지연', () => {
  const w = periodWindows(asOf);
  assert.deepEqual(w['30d'].price, {
    cur: { from: '2026-11-07', to: '2026-12-06' }, prev: { from: '2026-10-08', to: '2026-11-06' }, yoy: { from: '2025-11-07', to: '2025-12-06' } });
  assert.deepEqual(w['30d'].count.cur, { from: '2026-10-08', to: '2026-11-06' });
  assert.deepEqual(w['30d'].count.prev, { from: '2026-09-08', to: '2026-10-07' });
  assert.deepEqual(w['1y'].price.cur, { from: '2025-12-07', to: '2026-12-06' });
  assert.deepEqual(w['1y'].price.prev, { from: '2024-12-07', to: '2025-12-06' });
  assert.equal(w['1y'].price.yoy, null);
  assert.deepEqual(w['5y'].price.cur, { from: '2021-12-07', to: '2026-12-06' });
  assert.deepEqual(w['5y'].price.prev, { from: '2016-12-07', to: '2021-12-06' });
  assert.deepEqual(w['5y'].count.prev, { from: '2016-11-07', to: '2021-11-06' });
  assert.deepEqual(w['90d'].price.cur, { from: '2026-09-08', to: '2026-12-06' });
  assert.deepEqual(w['180d'].count.cur, { from: '2026-05-11', to: '2026-11-06' });
  const ms = neededMonths(asOf);
  assert.equal(ms[0], '201611');
  assert.equal(ms.at(-1), '202612');
  assert.equal(ms.length, 122);
});

test('윤년: 2월 29일 이동과 30일 창', () => {
  assert.equal(addYears('2024-02-29', -1), '2023-02-28');
  assert.equal(addYears('2024-02-29', -4), '2020-02-29');
  const w = periodWindows('2024-03-30');
  assert.deepEqual(w['30d'].price.cur, { from: '2024-03-01', to: '2024-03-30' });
  assert.deepEqual(w['30d'].price.prev, { from: '2024-01-31', to: '2024-02-29' });
  assert.deepEqual(w['30d'].count.cur, { from: '2024-01-31', to: '2024-02-29' });
  assert.deepEqual(periodWindows('2024-02-29')['1y'].price.cur, { from: '2023-03-01', to: '2024-02-29' });
  assert.equal(daysIn('202402'), 29);
  assert.equal(daysIn('202302'), 28);
});

test('일별 요약: 면적대 경계(90㎡ 포함, 63㎡ 제외)와 범위 합계', () => {
  const rows = [[null, '', '', 59, 100, '2026-11-01'], [null, '', '', 63, 200, '2026-11-01'], [null, '', '', 90, 300, '2026-11-30'], [null, '', '', null, 50, '2026-11-15'], [null, '', '', 59, 999, '2026-10-31']];
  const c = summarizeDaily('202611', rows);
  assert.equal(c.all[0].length, 30);
  assert.equal(c.all[0][0], 2); assert.equal(c.all[1][0], 300);
  assert.equal(c['59'][0][0], 1); assert.equal(c['84'][1][29], 300);
  assert.equal(c.all[0].reduce((a, b) => a + b), 4);
  const cells = new Map([[codes[0] + '_202611', c], [codes[0] + '_202612', summarizeDaily('202612', [])]]);
  assert.deepEqual(sumRange(cells, [codes[0]], 'all', { from: '2026-11-15', to: '2026-12-06' }), { n: 2, sum: 350 });
  assert.deepEqual(sumRange(cells, [codes[0]], '84', { from: '2026-11-01', to: '2026-11-29' }), { n: 0, sum: 0 });
  assert.equal(sumRange(cells, [codes[0], codes[1]], 'all', { from: '2026-11-15', to: '2026-12-06' }), null);
});

const fullCells = (perDay = 1, price = 100) => {
  const cells = new Map();
  for (const m of neededMonths(asOf)) for (const code of codes) {
    const n = daysIn(m), mk = () => [Array(n).fill(perDay), Array(n).fill(perDay * price)];
    cells.set(`${code}_${m}`, { all: mk(), '59': mk(), '84': [Array(n).fill(0), Array(n).fill(0)] });
  }
  return cells;
};

test('출력 형식: 계약 모양, 구·서울 합계, 준비 플래그', () => {
  const out = buildMarketPeriods({ gu, asOf, cells: fullCells() });
  assert.equal(out.coverage.complete, true);
  assert.equal(out.coverage.fromMonth, '2016-11');
  assert.deepEqual(out.periods.map(p => p.key), ['30d', '90d', '180d', '1y', '2y', '3y', '4y', '5y']);
  assert.ok(out.periods.every(p => p.ready));
  assert.deepEqual(out.city['30d'].all.price, { cur: [750, 100], prev: [750, 100], yoy: [750, 100] });
  assert.deepEqual(out.city['30d'].all.count, { cur: 750, prev: 750, yoy: 750 });
  assert.deepEqual(out.city['30d']['84'].price.cur, [0, null]);
  assert.equal(out.city['1y'].all.price.yoy, null);
  assert.equal(out.city['1y'].all.count.yoy, null);
  assert.equal(out.city['1y'].all.count.cur, 365 * 25);
  assert.equal(Object.keys(out.districts).length, 25);
  assert.deepEqual(out.districts[gu[codes[0]]]['30d'].all.count, { cur: 30, prev: 30, yoy: 30 });
  // 오래된 월이 빠지면 긴 기간만 준비 안 됨
  const partial = fullCells();
  partial.delete(`${codes[3]}_201701`);
  const p2 = buildMarketPeriods({ gu, asOf, cells: partial });
  assert.equal(p2.coverage.complete, false);
  assert.equal(p2.coverage.missingCells, 1);
  assert.deepEqual(p2.periods.filter(p => !p.ready).map(p => p.key), ['5y']);
  assert.equal(p2.city['5y'], undefined);
  assert.ok(p2.city['4y']);
});

test('수집 계획: 미성숙 재수집 → 빠진 셀(최근 월부터) → 순환', () => {
  const need = neededMonths(asOf);
  const have = new Set(), index = {};
  for (const m of need.slice(0, -2)) for (const code of codes) { have.add(`${code}_${m}`); index[`${code}_${m}`] = '2026-12-01'; }
  // 2026-10 은 12-01 조회 시점에 성숙(10-31+31일=12-01) → 재수집 안 함. 2026-11, 12 는 없음.
  const jobs = planPeriodJobs({ codes, asOf, index, have });
  assert.equal(jobs[0].month, '202612');
  assert.equal(jobs.filter(j => j.month === '202612' || j.month === '202611').length, 50);
  assert.equal(jobs.length, 75); // + 순환 한 달
  index[`${codes[0]}_202610`] = '2026-11-20'; // 미성숙 상태로 받은 셀은 다시 받는다
  const j2 = planPeriodJobs({ codes, asOf, index, have });
  assert.ok(j2.some(j => j.key === `${codes[0]}_202610`));
  assert.equal(planPeriodJobs({ codes, asOf, index: {}, have: new Set(), maxJobs: 10 }).length, 10);
});

test('실행: 이어받기 백필, 캐시 파일, 해제 거래 제외', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'market-periods-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  let calls = 0;
  const fetchTrades = async (code, month) => {
    calls++;
    const ymd = `${month.slice(0, 4)}-${month.slice(4)}-05`;
    return [{ sggCd: code, ymd, aptSeq: 'A', aptNm: '가', umdNm: '나', jibun: '1', area: 84, amt: 100000, floor: 3 },
      { sggCd: code, ymd, aptSeq: 'A', aptNm: '가', umdNm: '나', jibun: '1', area: 84, amt: 90000, floor: 4, cdeal: 'O' }];
  };
  const r1 = await runMarketPeriods({ gu, asOf, fetchTrades, dir, maxJobs: 1000 });
  assert.equal(calls, 1000);
  assert.equal(r1.output.coverage.complete, false);
  assert.ok(r1.output.periods.find(p => p.key === '30d').ready);
  assert.ok(!r1.output.periods.find(p => p.key === '5y').ready);
  const r2 = await runMarketPeriods({ gu, asOf, fetchTrades, dir, maxJobs: 4000 });
  assert.equal(r2.output.coverage.complete, true);
  assert.ok(calls >= 25 * 122 + 50 && calls <= 25 * 122 + 75); // 두 번째 실행은 남은 셀 + 미성숙 2개월 재수집 (+ 받은 달이면 순환)
  const files = await readdir(join(dir, 'market-daily'));
  assert.equal(files.length, 123);
  const pub = JSON.parse(await readFile(join(dir, 'market-periods.json'), 'utf8'));
  // 11-05 거래 1건/구: 가격 30일 창(11-07~12-06)에는 12-05 한 건, 해제 거래는 빠짐
  assert.deepEqual(pub.city['30d']['84'].price.cur, [25, 100000]);
  assert.deepEqual(pub.city['30d'].all.count, { cur: 25, prev: 25, yoy: 25 });
  assert.deepEqual(pub.city['5y']['59'].price.cur, [0, null]);
  assert.equal(pub.city['5y'].all.count.cur, 25 * 60);
});

test('기준 월 범위가 연속', () => {
  const ms = neededMonths('2027-01-15');
  assert.deepEqual(ms, monthList(ms[0], ms.at(-1)));
});
