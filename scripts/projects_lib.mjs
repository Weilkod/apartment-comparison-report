// 정비구역 파이프라인 공용 함수: 목록 파싱(CSV·정보몽땅 HTML), 구역 묶기, 기하(거리·중심·단순화), 매칭
export const GU = { 11110: '종로구', 11140: '중구', 11170: '용산구', 11200: '성동구', 11215: '광진구', 11230: '동대문구', 11260: '중랑구', 11290: '성북구', 11305: '강북구', 11320: '도봉구', 11350: '노원구', 11380: '은평구', 11410: '서대문구', 11440: '마포구', 11470: '양천구', 11500: '강서구', 11530: '구로구', 11545: '금천구', 11560: '영등포구', 11590: '동작구', 11620: '관악구', 11650: '서초구', 11680: '강남구', 11710: '송파구', 11740: '강동구' };
// ATRB_SE -> [사업종류(짧게), 세부]
export const KIND = { UQ1200: ['정비구역', '정비구역'], UQ1206: ['재건축', '주택재건축'], UQ1240: ['재건축', '재건축'], UQ1210: ['주거환경개선', '주거환경개선'],
  UQ1211: ['주거환경개선', '주거환경개선사업'], UQ1212: ['주거환경관리', '주거환경관리사업'], UQ1220: ['재개발', '재개발구역'], UQ1221: ['재개발', '주택정비형 재개발'],
  UQ1222: ['재개발(도시정비형)', '도시정비형 재개발'], UQ1230: ['재개발', '재개발지구'], UQ1231: ['재개발', '주택정비형 재개발지구'], UQ1232: ['재개발(도시정비형)', '도시정비형 재개발지구'],
  UQ1250: ['결합정비', '결합정비구역'], UQ5100: ['재정비촉진', '재정비촉진지구'], UQ5110: ['재정비촉진', '주거지형 재정비촉진지구'], UQ5120: ['재정비촉진', '중심지형 재정비촉진지구'],
  UQ5140: ['재정비촉진(존치정비)', '존치정비구역'], UQ5150: ['재정비촉진(존치관리)', '존치관리구역'] };
const PLACEHOLDER = '11000AGZ000000001811';

// ---- CSV (OA-20281 upisRebuild, CP949) ----
export function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.replace(/^\uFEFF/, '').trim());
  return rows.filter(r => r.length >= head.length - 1 && r.some(Boolean)).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}
// ---- 정보몽땅 사업장 목록 HTML ----
const txt = s => s.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
export function parseCleanup(html) {
  const body = html.slice(html.indexOf('<tbody'), html.lastIndexOf('</tbody>')), out = [];
  for (const m of body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const td = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(x => x[1]);
    if (td.length < 9) continue;
    const cafe = (m[1].match(/cafeOpenPopup\('([^']*)'\)/) || [])[1] || null, code = (m[1].match(/mapOpenPopup\('([0-9A-Z]+)'\)/) || [])[1] || null;
    out.push({ no: +txt(td[0]) || 0, gu: txt(td[1]), biz: txt(td[2]), name: txt(td[3]), jibun: txt(td[4]), stage: txt(td[5]), docs: txt(td[6]), cafe, code });
  }
  return out;
}
// 이름 정규화(구역명·사업장명 비교용)
export function norm(s) {
  return String(s || '').replace(/\([^)]*\)/g, '').replace(/(주택|아파트|연립|정비사업|정비구역|재건축|재개발|조합설립추진위원회|추진위원회|조합|사업|구역|지구|일대|도시환경|도시정비형|주거환경|정비계획|공동|소규모|의|및)/g, '')
    .replace(/[\s·,._\-~∼]/g, '').replace(/(\d+)차/g, '$1').toLowerCase();
}

// ---- 구역 묶기: 같은 WTNNC_SN 도형 -> MultiPolygon ----
export function groupZones(features) {
  const map = new Map();
  for (const f of features) {
    const p = f.properties || {}, g = f.geometry; if (!g) continue;
    const id = p.WTNNC_SN && p.WTNNC_SN.trim() && p.WTNNC_SN !== PLACEHOLDER ? p.WTNNC_SN.trim() : (p.PRESENT_SN || '').trim();
    if (!id) continue;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    let z = map.get(id);
    if (!z) map.set(id, z = { zoneId: id, name: (p.DGM_NM || '').trim(), code: p.ATRB_SE || '', areaM2: 0, signgu: String(p.SIGNGU_SE || '').trim(), polys: [] });
    if (!z.name && p.DGM_NM) z.name = p.DGM_NM.trim();
    z.areaM2 += +p.DGM_AR || 0; z.polys.push(...polys);
  }
  return [...map.values()];
}
// 이전 boundaries.geojson -> groupZones 결과와 같은 모양(경계 소스 전부 실패 시 재사용)
export function zonesFromPrev(fc) {
  return (fc.features || []).map(f => ({ zoneId: f.properties.zoneId, name: f.properties.name, code: f.properties.code || '', areaM2: f.properties.areaM2 || 0,
    signgu: '', prevType: f.properties.type, polys: f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates }));
}

// ---- 기하 ----
const KX = 88.2, KY = 111.0; // km/도 (서울 위도 37.5 근처)
export function inRing(x, y, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function segKm(px, py, a, b) {
  const ax = (a[0] - px) * KX, ay = (a[1] - py) * KY, bx = (b[0] - px) * KX, by = (b[1] - py) * KY;
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let t = l ? -(ax * dx + ay * dy) / l : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(ax + t * dx, ay + t * dy);
}
// 점(경위도) -> 구역 경계까지 km (안이면 0)
export function distKm(x, y, polys) {
  let best = Infinity;
  for (const poly of polys) {
    if (inRing(x, y, poly[0]) && !poly.slice(1).some(h => inRing(x, y, h))) return 0;
    const r = poly[0];
    for (let i = 1; i < r.length; i++) { const d = segKm(x, y, r[i - 1], r[i]); if (d < best) best = d; }
  }
  return best;
}
export function bbox(polys) {
  let a = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of polys) for (const [x, y] of p[0]) { if (x < a[0]) a[0] = x; if (y < a[1]) a[1] = y; if (x > a[2]) a[2] = x; if (y > a[3]) a[3] = y; }
  return a;
}
export function centroid(polys) {
  let A = 0, cx = 0, cy = 0;
  for (const p of polys) {
    const r = p[0];
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; A += f; cx += (r[j][0] + r[i][0]) * f; cy += (r[j][1] + r[i][1]) * f; }
  }
  if (Math.abs(A) < 1e-14) { const b = bbox(polys); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  return [cx / (3 * A), cy / (3 * A)];
}
// Douglas-Peucker + 소수 5자리 + 연속 중복 제거. 고리 점이 4개 미만이면 버림
function dp(pts, tol) {
  if (pts.length < 3 || tol <= 0) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) {
    const [s, e] = st.pop(); let md = -1, mi = -1; const [ax, ay] = pts[s], [bx, by] = pts[e], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-12;
    for (let i = s + 1; i < e; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; st.push([s, mi], [mi, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}
export function cleanPolys(polys, tol = 0) {
  const r5 = v => Math.round(v * 1e5) / 1e5, out = [];
  for (const poly of polys) {
    const rings = [];
    for (const ring of poly) {
      let r = dp(ring, tol).map(([x, y]) => [r5(x), r5(y)]).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
      if (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1])) r.push(r[0]);
      if (r.length >= 4) rings.push(r); else if (!rings.length) break;
    }
    if (rings.length) out.push(rings);
  }
  return out;
}
