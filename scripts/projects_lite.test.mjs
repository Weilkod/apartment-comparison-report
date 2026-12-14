// M-07 정비구역 경계 경량화: 압축·되풀기 무손실, 실제 데이터 크기·구역 수, report-loader.js 디코더 일치
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodeBoundaries, decodeBoundaries, diffBoundaries, liteBoundaries, ENCODING } from './projects_lite.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BOUNDARIES = join(ROOT, 'data/projects/boundaries.geojson');
const MAX_BYTES = 400 * 1024; // ROADMAP-v2 M-07 완료 기준

// report-loader.js 안의 decodeBoundaries를 표시 주석 사이에서 꺼내 실행 가능한 함수로 만든다
function loaderDecode() {
  const src = readFileSync(join(ROOT, 'report-loader.js'), 'utf8');
  const m = src.match(/\/\/ decodeBoundaries:start\r?\n([\s\S]*?)\/\/ decodeBoundaries:end/);
  assert.ok(m, 'report-loader.js에 decodeBoundaries:start/end 표시가 있어야 함');
  return new Function(m[1] + '\nreturn decodeBoundaries;')();
}

const ring = (pts) => [...pts, pts[0]];
const feat = (zoneId, geometry, extra = {}) => ({ type: 'Feature', properties: { zoneId, name: '이름', type: '재건축', stage: null, areaM2: 1, ...extra }, geometry });
const SAMPLE = {
  type: 'FeatureCollection', generatedAt: '2026-12-14T00:00:00.000Z', crs: 'EPSG:4326',
  features: [
    feat('A', { type: 'Polygon', coordinates: [ring([[127.00001, 37.5], [127.00101, 37.5], [127.00101, 37.50101], [127.00001, 37.50101]])] }),
    // 구멍 + 큰 이동(음수 차이값, 여러 5비트 묶음)
    feat('B', { type: 'MultiPolygon', coordinates: [
      [ring([[126.9, 37.4], [126.95, 37.4], [126.95, 37.45], [126.9, 37.45]]), ring([[126.91, 37.41], [126.92, 37.41], [126.92, 37.42]])],
      [ring([[127.2, 37.7], [127.20001, 37.7], [127.20001, 37.69999]])]
    ] })
  ]
};

test('압축 후 되풀면 zoneId·도형 종류·좌표가 그대로', () => {
  const enc = encodeBoundaries(SAMPLE);
  assert.equal(enc.encoding, ENCODING);
  assert.equal(enc.features.length, 2);
  const dec = decodeBoundaries(enc);
  assert.equal(diffBoundaries(SAMPLE, dec), null);
  assert.equal(dec.generatedAt, SAMPLE.generatedAt);
  assert.equal(dec.crs, SAMPLE.crs);
  assert.deepEqual(dec.features[0].properties, { zoneId: 'A' });
});

test('무손실이 안 되는 입력은 압축하지 않고 원본을 돌려줌', () => {
  const offGrid = structuredClone(SAMPLE); offGrid.features[0].geometry.coordinates[0][1] = [127.001011, 37.5];
  const open = structuredClone(SAMPLE); open.features[0].geometry.coordinates[0].pop();
  const single = structuredClone(SAMPLE); single.features[0].geometry = { type: 'MultiPolygon', coordinates: [single.features[0].geometry.coordinates] };
  const point = structuredClone(SAMPLE); point.features[0].geometry = { type: 'Point', coordinates: [127, 37.5] };
  for (const bad of [offGrid, open, single, point]) {
    assert.equal(encodeBoundaries(bad), null);
    const r = liteBoundaries(bad);
    assert.equal(r.encoded, false);
    assert.equal(r.value, bad);
  }
});

test('압축 형식이 아닌 값은 디코더가 그대로 통과시킴(이전 data.json 호환)', () => {
  const dec = loaderDecode();
  assert.equal(dec(SAMPLE), SAMPLE);
  assert.equal(decodeBoundaries(SAMPLE), SAMPLE);
  assert.equal(dec(undefined), undefined);
});

test('report-loader.js 디코더와 scripts 디코더 결과가 같음', () => {
  const enc = encodeBoundaries(SAMPLE);
  assert.deepEqual(loaderDecode()(enc), decodeBoundaries(enc));
});

test('실제 boundaries.geojson: 400KB 이하, 구역 누락 0, 좌표 무손실', { skip: !existsSync(BOUNDARIES) && 'data/projects/boundaries.geojson 없음' }, () => {
  const fc = JSON.parse(readFileSync(BOUNDARIES, 'utf8'));
  const r = liteBoundaries(fc);
  assert.equal(r.encoded, true, r.reason);
  const bytes = Buffer.byteLength(JSON.stringify(r.value));
  assert.ok(bytes <= MAX_BYTES, `압축본 ${bytes}B > ${MAX_BYTES}B`);
  assert.equal(r.value.features.length, fc.features.length);
  const dec = loaderDecode()(JSON.parse(JSON.stringify(r.value)));
  assert.equal(diffBoundaries(fc, dec), null);
  const ids = new Set(fc.features.map(f => f.properties.zoneId));
  assert.equal(new Set(dec.features.map(f => f.properties.zoneId)).size, ids.size);
});
