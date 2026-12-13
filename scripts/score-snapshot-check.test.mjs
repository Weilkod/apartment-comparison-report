import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from './score-snapshot-check.mjs';

const vs = (o = {}) => ({ scoredA: 1000, scoredB: 1000, dispDiff: 0, passA: 379, passB: 379, passDiff: 0, sizeDiff: 0, ...o });
const res = (fixed, same, items = 1242) => ({ items, results: [{ id: 'S0', vs: { fixed, same } }] });

test('S0 차이 0이면 통과', () => { assert.equal(evaluate(res(vs(), vs()), 1242).ok, true); });
test('표시 점수 차이가 있으면 실패', () => { const r = evaluate(res(vs({ dispDiff: 3 }), vs()), 1242); assert.equal(r.ok, false); assert.match(r.problems[0], /표시 점수 차이 3/); });
test('통과 여부 차이가 있으면 실패', () => { assert.equal(evaluate(res(vs(), vs({ passDiff: 1 })), 1242).ok, false); });
test('후보 수가 다르면 실패', () => { assert.equal(evaluate(res(vs(), vs(), 1200), 1242).ok, false); });
test('S0 없으면 실패', () => { assert.equal(evaluate({ items: 1242, results: [] }, 1242).ok, false); });
