// node --test scripts/manual_bld.test.mjs  (네트워크 없음)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ledgerVals, mergeBld, VL_MIN, VL_MAX, LEDGER_SRC } from './manual_bld.mjs';

const man = v => ({ vlRat: { v, src: '직접계산(토지대장·건축물대장 층별개요)', url: 'https://www.eum.go.kr/', at: '2026-12-06', note: '지상 바닥면적 1㎡ ÷ 대지 1㎡' } });

test('정상 대장 용적률은 대장 우선', () => {
  const r = mergeBld({ vlRat: 249.02, hhld: 100 }, man(300));
  assert.equal(r.vlRat, 249);
  assert.deepEqual(r.vlRatRef, { src: LEDGER_SRC });
});

test('상한 초과 대장값(입력 오류)은 빈칸 처리 → 조사값으로 채움', () => {
  assert.equal(ledgerVals({ vlRat: 249024.56 }).vlRat, null);
  const st = { vlRat: 0 };
  const r = mergeBld({ vlRat: 249024.56, hhld: 859 }, man(249.0), st);
  assert.equal(r.vlRat, 249);
  assert.equal(r.vlRatRef.src, '직접계산(토지대장·건축물대장 층별개요)');
  assert.equal(st.vlRat, 1);
});

test('상한 초과 대장값 + 조사값 없음 → null', () => {
  const r = mergeBld({ vlRat: 249024.56, hhld: 859 }, undefined);
  assert.equal(r.vlRat, null);
  assert.equal(r.vlRatRef, null);
});

test('경계값: VL_MAX 이하는 유지, 초과는 버림 / VL_MIN 이하는 버림', () => {
  assert.equal(ledgerVals({ vlRat: VL_MAX }).vlRat, VL_MAX);
  assert.equal(ledgerVals({ vlRat: VL_MAX + 0.1 }).vlRat, null);
  assert.equal(ledgerVals({ vlRat: VL_MIN }).vlRat, null);
});

test('조사값도 범위 밖이면 쓰지 않음', () => {
  assert.equal(mergeBld({ vlRat: null }, man(5000)).vlRat, null);
  assert.equal(mergeBld({ vlRat: null }, man(30)).vlRat, null);
});

test('대장 빈칸 + 조사값 → 조사값, 근거 note 유지', () => {
  const r = mergeBld({ vlRat: null, hhld: 399 }, man(231.44));
  assert.equal(r.vlRat, 231.4);
  assert.match(r.vlRatRef.note, /지상 바닥면적/);
});
