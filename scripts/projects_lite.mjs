// M-07 정비구역 경계 경량화: data/projects/boundaries.geojson -> data.json 안 projects.boundaries(전송용 압축 형식)
// 원본 파일은 그대로 두고, update-report-data.mjs가 묶음을 만들 때만 압축한다. 브라우저에서는 report-loader.js가 다시 GeoJSON으로 푼다.
//
// 형식(encoding 'polyline5'):
//   { type: 'FeatureCollection', generatedAt, crs, encoding: 'polyline5', features: [[zoneId, [[ring, ring...], ...]], ...] }
//   - 지물 하나 = [zoneId, 다각형 배열]. 다각형 = 고리 문자열 배열(첫째 외곽, 나머지 구멍). 다각형이 1개면 Polygon, 2개 이상이면 MultiPolygon으로 푼다.
//   - 고리 문자열 = 좌표를 1e5배 정수로 바꿔 (x, y) 차이값을 Google polyline 방식(zigzag + 5비트 묶음 + 63)으로 적은 것. 닫는 점(첫 점 반복)은 빼고 풀 때 다시 붙인다.
//   - 차이값 기준점은 지물마다 0에서 시작하고, 그 지물 안에서는 고리를 넘어 이어진다.
//   - 속성은 zoneId만 남긴다. 화면(report.js PJ)은 이름·종류·단계를 projects.zones에서 읽고, boundaries 속성은 zones에 없는 구역의 대체값으로만 쓴다.
// 무손실 조건: 원본 좌표가 소수 5자리 격자 위에 있어야 한다(scripts/projects_lib.mjs cleanPolys가 보장). 아니면 encodeBoundaries가 null을 돌려준다.
export const ENCODING = 'polyline5';
const SCALE = 1e5;

function encodeValue(v, out) {
  let n = v < 0 ? ~(v << 1) : v << 1;
  while (n >= 0x20) { out.push(String.fromCharCode((0x20 | (n & 0x1f)) + 63)); n >>>= 5; }
  out.push(String.fromCharCode(n + 63));
}

const polysOf = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
const toInt = v => { const i = Math.round(v * SCALE); return i / SCALE === v ? i : null; };

// GeoJSON FeatureCollection -> 압축 형식. 무손실로 못 바꾸면(격자 밖 좌표, 열린 고리, 알 수 없는 도형) null
export function encodeBoundaries(fc) {
  if (!fc || !Array.isArray(fc.features)) return null;
  const features = [];
  for (const f of fc.features) {
    const id = f && f.properties && f.properties.zoneId, g = f && f.geometry;
    if (typeof id !== 'string' || !g || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) return null;
    if (g.type === 'MultiPolygon' && g.coordinates.length === 1) return null; // 풀면 Polygon이 되므로 무손실 아님
    const prev = [0, 0], polys = [];
    for (const poly of polysOf(g)) {
      const rings = [];
      for (const ring of poly) {
        if (!Array.isArray(ring) || ring.length < 4) return null;
        const a = ring[0], z = ring[ring.length - 1];
        if (a[0] !== z[0] || a[1] !== z[1]) return null;
        const out = [];
        for (let i = 0; i < ring.length - 1; i++) {
          const x = toInt(ring[i][0]), y = toInt(ring[i][1]);
          if (x === null || y === null || ring[i].length !== 2) return null;
          encodeValue(x - prev[0], out); encodeValue(y - prev[1], out);
          prev[0] = x; prev[1] = y;
        }
        rings.push(out.join(''));
      }
      polys.push(rings);
    }
    features.push([id, polys]);
  }
  const res = { type: 'FeatureCollection' };
  if (fc.generatedAt !== undefined) res.generatedAt = fc.generatedAt;
  if (fc.crs !== undefined) res.crs = fc.crs;
  res.encoding = ENCODING;
  res.features = features;
  return res;
}

// 압축 형식 -> GeoJSON. report-loader.js의 decodeBoundaries와 같은 결과여야 한다(scripts/projects_lite.test.mjs가 비교).
export function decodeBoundaries(b) {
  if (!b || b.encoding !== ENCODING || !Array.isArray(b.features)) return b;
  const features = b.features.map(([zoneId, polys]) => {
    let x = 0, y = 0;
    const P = polys.map(rings => rings.map(s => {
      const r = [];
      let i = 0;
      const next = () => { let res = 0, sh = 0, c; do { c = s.charCodeAt(i++) - 63; res |= (c & 0x1f) << sh; sh += 5; } while (c >= 0x20); return res & 1 ? ~(res >> 1) : res >> 1; };
      while (i < s.length) { x += next(); y += next(); r.push([x / SCALE, y / SCALE]); }
      if (r.length) r.push([r[0][0], r[0][1]]);
      return r;
    }));
    return { type: 'Feature', properties: { zoneId }, geometry: P.length === 1 ? { type: 'Polygon', coordinates: P[0] } : { type: 'MultiPolygon', coordinates: P } };
  });
  const res = { type: 'FeatureCollection' };
  if (b.generatedAt !== undefined) res.generatedAt = b.generatedAt;
  if (b.crs !== undefined) res.crs = b.crs;
  res.features = features;
  return res;
}

// 원본과 풀어 낸 결과의 zoneId·도형 종류·좌표가 모두 같은지. 다르면 첫 차이 설명, 같으면 null
export function diffBoundaries(orig, decoded) {
  const a = orig.features, b = decoded.features;
  if (a.length !== b.length) return `지물 수 ${a.length} != ${b.length}`;
  for (let i = 0; i < a.length; i++) {
    const fa = a[i], fb = b[i];
    if (fa.properties.zoneId !== fb.properties.zoneId) return `${i}번 zoneId ${fa.properties.zoneId} != ${fb.properties.zoneId}`;
    if (fa.geometry.type !== fb.geometry.type) return `${fa.properties.zoneId} 도형 ${fa.geometry.type} != ${fb.geometry.type}`;
    if (JSON.stringify(fa.geometry.coordinates) !== JSON.stringify(fb.geometry.coordinates)) return `${fa.properties.zoneId} 좌표 다름`;
  }
  return null;
}

// 묶음용: 압축하고 다시 풀어 원본과 같을 때만 압축본, 아니면 원본 그대로(+이유)
export function liteBoundaries(fc) {
  const enc = encodeBoundaries(fc);
  if (!enc) return { value: fc, encoded: false, reason: '무손실 압축 조건 불충족(격자 밖 좌표·열린 고리·알 수 없는 도형)' };
  const d = diffBoundaries(fc, decodeBoundaries(enc));
  if (d) return { value: fc, encoded: false, reason: '되풀기 검증 실패: ' + d };
  return { value: enc, encoded: true, reason: '' };
}
