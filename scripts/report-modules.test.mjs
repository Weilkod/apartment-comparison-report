// M-24 모듈 분리 불변 조건: 로더 목록 = js/ 파일, 파일마다 문법 통과, 이어 붙인 글에 점수 진단 표지가 순서대로 있음.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { reportModules, moduleFilesOnDisk, reportSource } from './report-modules.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const list = reportModules(ROOT);

test('report-loader.js REPORT_MODULES 목록이 있고 js/ 폴더 파일과 같다', () => {
  assert.ok(list.length > 0, 'REPORT_MODULES 목록 없음');
  assert.equal(new Set(list).size, list.length, '중복 항목');
  assert.deepEqual([...list].sort(), moduleFilesOnDisk(ROOT));
});

test('로드 순서 = 파일 이름 번호 순서(이름만 보고 순서를 알 수 있게)', () => {
  assert.deepEqual(list, [...list].sort());
});

test('모듈마다 일반 스크립트로 문법 통과, 줄바꿈으로 끝남', () => {
  for (const f of list) {
    const t = readFileSync(join(ROOT, f), 'utf8');
    assert.doesNotThrow(() => new vm.Script(t, { filename: f }), f);
    assert.ok(t.endsWith('\n'), f + ' 끝 줄바꿈 없음');
  }
});

test('이어 붙인 화면 코드에 점수 진단(diag/score-diff) 표지가 순서대로 있다', () => {
  const { text } = reportSource(ROOT);
  const marks = ['/* v6 L-prefs: 내 조건 공통 상태', 'ready:true};\n})();', '/* v6 L-trust 공용', 'window.COMMUTE={',
    '/* v4: 서울 후보 단지 (#seoul)', 'const SD_ORDER', '/* v5-B: 다른 섹션'];
  let at = 0;
  for (const m of marks) { const i = text.indexOf(m, at); assert.ok(i >= 0, '표지 없음: ' + m); at = i; }
});
