// 정비구역 데이터 갱신 (T4-3). Node 20, 외부 패키지 없음. 서울 API 키 불필요.
// 실행: node scripts/update_projects.mjs [--root <저장소>] [--out <폴더>] [--candidates <json>] [--raw-dir <폴더>] [--radius-km 2]
//   --raw-dir: 네트워크 대신 미리 받은 원자료(upis_layer64.geojson, upisRebuild.csv, cleanup_list.html, *.zip)를 읽음(시험용). 파일이 없으면 그 소스는 실패로 처리.
// 결과: <out>/boundaries.geojson, zones.json, meta.json. 소스마다 재시도 3회, 실패 시 이전 파일 유지 + meta.errors 기록, 항상 exit 0.
import fs from 'node:fs';
import path from 'node:path';
import { shpZipToFeatures } from './projects_shp.mjs';
import { GU, KIND, parseCsv, parseCleanup, norm, groupZones, zonesFromPrev, distKm, bbox, centroid, cleanPolys } from './projects_lib.mjs';

const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ROOT = path.resolve(arg('--root', process.cwd()));
const OUT = path.resolve(arg('--out', path.join(ROOT, 'data/projects')));
const CAND = path.resolve(arg('--candidates', path.join(ROOT, 'data/seoul/candidates.json')));
const RAW = arg('--raw-dir', null), RADIUS = +arg('--radius-km', 2), MAX_BYTES = 2 * 1024 * 1024;
const URLS = {
  upis: 'https://urban.seoul.go.kr/proxy/proxy.jsp?http://98.33.2.225:6080/arcgis/rest/services/UPIS/20200526_WFS/MapServer/64/query?where=' + encodeURIComponent("LCLAS_CL IN ('UQ1200','UQ5100')")
    + '&outFields=WTNNC_SN,PRESENT_SN,NTFC_SN,DGM_NM,ATRB_SE,DGM_AR,SIGNGU_SE,LCLAS_CL&outSR=4326&geometryPrecision=5&maxAllowableOffset=0.00002&f=geojson',
  shpPage: 'https://data.seoul.go.kr/dataList/OA-20957/S/1/datasetView.do',
  shp: 'https://datafile.seoul.go.kr/bigfile/iot/inf/nio_download.do?&useCache=false',
  csv: 'https://datafile.seoul.go.kr/bigfile/iot/sheet/csv/download.do',
  cleanup: 'https://cleanup.seoul.go.kr/cleanup/bsnssttus/lscrMainIndx.do?cpage=1&pageSize=2000'
};
const RAWF = { upis: 'upis_layer64.geojson', csv: 'upisRebuild.csv', cleanup: 'cleanup_list.html' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const now = new Date(), kst = new Date(now.getTime() + 9 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);
const meta = { generatedAt: now.toISOString(), generatedAtKST: kst, radiusKm: RADIUS, sources: [], errors: [], stats: {} };
const err = (src, msg) => { meta.errors.push({ source: src, message: String(msg).slice(0, 300) }); console.error('[' + src + ']', msg); };
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

// 받기: 재시도 3회(3·6초 간격), check(buf)가 throw하면 실패로 보고 재시도
async function get(key, url, { method = 'GET', body = null, timeout = 120000, check } = {}) {
  if (RAW) {
    const f = key === 'shp' ? (fs.existsSync(RAW) && fs.readdirSync(RAW).find(n => n.endsWith('.zip'))) : RAWF[key];
    if (!f || !fs.existsSync(path.join(RAW, f))) throw new Error('원자료 파일 없음(--raw-dir): ' + (f || key));
    const b = fs.readFileSync(path.join(RAW, f)); if (check) check(b); return b;
  }
  let last;
  for (let i = 1; i <= 3; i++) {
    try {
      const r = await fetch(url, { method, body, signal: AbortSignal.timeout(timeout),
        headers: { 'User-Agent': 'Mozilla/5.0 (apt-report data bot)', ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer()); if (check) check(b); return b;
    } catch (e) { last = e; console.error(`  ${key} 시도 ${i}/3 실패: ${e.message}`); if (i < 3) await sleep(3000 * i); }
  }
  throw new Error('3회 실패: ' + (last && (last.cause && last.cause.code || last.message)));
}
async function source(name, url, fn) {
  const t0 = Date.now(), s = { name, url, ok: false, count: 0 };
  meta.sources.push(s);
  try { const r = await fn(); s.ok = true; s.count = r.count; if (r.note) s.note = r.note; return r; }
  catch (e) { s.ok = false; err(name, e.message); return null; }
  finally { s.ms = Date.now() - t0; }
}

// ---- 1. 경계: UPIS REST -> (실패) OA-20957 SHP -> (실패) 이전 파일 ----
const prevB = readJson(path.join(OUT, 'boundaries.geojson')), prevZ = readJson(path.join(OUT, 'zones.json'));
let zones = null, bSource = '';
const upis = await source('UPIS 의제처리구역(urban.seoul.go.kr ArcGIS layer 64)', URLS.upis, async () => {
  const b = await get('upis', URLS.upis, { check: b => { const j = JSON.parse(b.toString('utf8')); if (!Array.isArray(j.features) || j.features.length < 500) throw new Error('features ' + (j.features ? j.features.length : j.error ? JSON.stringify(j.error).slice(0, 120) : '없음')); } });
  const j = JSON.parse(b.toString('utf8')); return { feats: j.features, count: j.features.length };
});
if (upis) { zones = groupZones(upis.feats); bSource = 'upis'; }
else {
  const shp = await source('OA-20957 의제처리구역 SHP(서울 열린데이터, EPSG:5174 변환)', URLS.shp, async () => {
    let seq = arg('--shp-seq', process.env.PJ_SHP_SEQ || '');
    if (!seq && !RAW) { const h = (await get('shpPage', URLS.shpPage)).toString('utf8'); seq = String(Math.max(...[...h.matchAll(/downloadFile\('(\d+)'\)/g)].map(m => +m[1]))); }
    const b = await get('shp', URLS.shp, { method: 'POST', body: 'infId=OA-20957&seqNo=&seq=' + (seq || 10) + '&infSeq=1', check: b => { if (b.slice(0, 2).toString() !== 'PK') throw new Error('zip 아님'); } });
    const r = shpZipToFeatures(b); if (r.features.length < 500) throw new Error('features ' + r.features.length);
    return { feats: r.features, count: r.features.length, note: r.file + ' seq=' + (seq || 10) };
  });
  if (shp) { zones = groupZones(shp.feats); bSource = 'shp'; }
}
if (zones && prevB && prevB.features && prevB.features.length) {
  // 이상 감소 방지: 후보 반경 필터 전 전체 구역 수가 너무 적으면(이전 반경 결과의 50% 미만) 이전 파일 사용
  if (zones.length < prevB.features.length * 0.5) { err('boundaries', `구역 수 이상 감소(${zones.length} < 이전 ${prevB.features.length}의 50%) → 이전 경계 유지`); zones = null; }
}
if (!zones) {
  if (prevB && prevB.features) { zones = zonesFromPrev(prevB); bSource = 'prev'; err('boundaries', '경계 소스 실패 → 이전 boundaries.geojson 유지(' + zones.length + '구역)'); }
  else { err('boundaries', '경계 소스 실패, 이전 파일 없음 → 경계 없이 종료'); zones = []; }
}

// ---- 2. 목록(upisRebuild CSV): 구·결정고시일·옛 코드 연결 ----
const csv = await source('OA-20281 서울시 도시계획 정비사업 현황(upisRebuild CSV)', URLS.csv, async () => {
  const body = new URLSearchParams({ srvType: 'S', infId: 'OA-20281', serviceKind: '1', pageNo: '1', gridTotalCnt: '6809', ssUserId: 'SAMPLE_VIEW', strWhere: '', strOrderby: '', filterCol: '필터선택', txtFilter: '' }).toString();
  const b = await get('csv', URLS.csv, { method: 'POST', body, check: b => { if (b.length < 100000) throw new Error('CSV 크기 ' + b.length); } });
  let t = new TextDecoder('euc-kr').decode(b); if (!t.includes('조서관리코드')) t = b.toString('utf8');
  const rows = parseCsv(t); if (rows.length < 1000 || !('조서관리코드' in rows[0])) throw new Error('CSV 행 ' + rows.length);
  return { rows, count: rows.length };
});
const byCode = new Map(), groups = new Map(), gkey = r => (r['지자체'] || '') + '|' + String(r['지역명'] || '').replace(/[\s·,._\-()]/g, '');
for (const r of csv ? csv.rows : []) {
  const c = r['조서관리코드']; if (!c) continue;
  (byCode.get(c) || byCode.set(c, []).get(c)).push(r);
  const k = gkey(r); if (norm(r['지역명']).length >= 2 && !/^\s*$/.test(r['지역명'])) (groups.get(k) || groups.set(k, new Set()).get(k)).add(c);
}
const guOf = r => r['지자체'] && r['지자체'] !== '서울특별시' ? r['지자체'] : ((r['위치명'] || '').match(/([가-힣]{1,4}구)(?=\s|$)/) || [])[1] || '';
const ntcDate = s => { const m = String(s || '').match(/NTC(\d{4})(\d{2})(\d{2})/); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };

// ---- 3. 진행 상황(정보몽땅 HTML) ----
const cl = await source('정비사업 정보몽땅 사업장 목록(cleanup.seoul.go.kr HTML)', URLS.cleanup, async () => {
  const b = await get('cleanup', URLS.cleanup, { check: b => { if (!b.toString('utf8').includes('cafeOpenPopup')) throw new Error('목록 표 없음'); } });
  const items = parseCleanup(b.toString('utf8')); if (items.length < 300) throw new Error('사업장 ' + items.length);
  return { items, count: items.length, note: '지도코드 보유 ' + items.filter(x => x.code).length };
});

// ---- 4. 후보 단지 반경 필터 ----
const cands = ((readJson(CAND) || {}).items || []).filter(c => Number.isFinite(c.x) && Number.isFinite(c.y));
if (!cands.length) err('candidates', '후보 단지 좌표 없음(' + CAND + ') → 반경 필터 없이 전체 사용');
const dLat = RADIUS / 111.0, dLng = RADIUS / 88.2;
for (const z of zones) {
  z.polys = cleanPolys(z.polys); const b = bbox(z.polys); z.bb = b;
  z.near = !cands.length || cands.some(c => c.x >= b[0] - dLng && c.x <= b[2] + dLng && c.y >= b[1] - dLat && c.y <= b[3] + dLat && distKm(c.x, c.y, z.polys) <= RADIUS);
}
const all = zones.length; zones = zones.filter(z => z.near && z.polys.length);

// ---- 5. 속성 채우기 + 진행단계 매칭 ----
const byId = new Map(zones.map(z => [z.zoneId, z]));
for (const z of zones) {
  const rows = byCode.get(z.zoneId) || [];
  z.gu = GU[z.signgu] || (rows.map(guOf).find(Boolean)) || '';
  const g = rows.length ? groups.get(gkey(rows[0])) : null, dates = [];
  for (const c of g ? [...g, z.zoneId] : [z.zoneId]) for (const r of byCode.get(c) || []) dates.push(ntcDate(r['결정고시관리코드']));
  z.updated = dates.filter(Boolean).sort().pop() || '';
  z.altName = rows.length ? rows[rows.length - 1]['지역명'] : '';
}
const nameIdx = zones.map(z => ({ z, keys: [norm(z.name), norm(z.altName)].filter(k => k.length >= 2) }));
const hasWord = (a, b) => { const i = a.indexOf(b); return i >= 0 && !/\d/.test(a[i + b.length] || '') && !/\d/.test(a[i - 1] || ''); };
// 사업 종류가 어긋나는 연결(재건축 구역 <-> 재개발 조합) 거부
const compat = (z, c) => { const k = (KIND[z.code] || [''])[0]; return k.startsWith('재건축') ? /재건축/.test(c.biz) : k.startsWith('재개발') ? /재개발/.test(c.biz) : true; };
const RANK = { code: 3, csv: 2, name: 1 }, mc = { code: 0, csv: 0, name: 0 };
for (const c of (cl ? cl.items : []).slice().sort((a, b) => b.no - a.no)) {
  let z = null, how = '';
  if (c.code && byId.has(c.code)) { z = byId.get(c.code); how = 'code'; }
  if (!z && c.code) for (const r of byCode.get(c.code) || []) { for (const k of groups.get(gkey(r)) || []) if (byId.has(k) && compat(byId.get(k), c)) { z = byId.get(k); how = 'csv'; break; } if (z) break; }
  if (!z) {
    const n = norm(c.name); if (n.length < 3) continue;
    const hit = nameIdx.filter(({ z, keys }) => (!z.gu || z.gu === c.gu) && compat(z, c) && keys.some(k => k === n || (Math.min(k.length, n.length) >= 4 && (hasWord(k, n) || hasWord(n, k)))));
    if (hit.length === 1) { z = hit[0].z; how = 'name'; }
  }
  if (!z) continue;
  if (z.progress && RANK[z.progress.match] >= RANK[how]) continue;
  z.progress = { stage: c.stage, biz: c.biz, name: c.name, jibun: c.jibun, cafe: c.cafe, match: how };
  if (!z.gu && c.gu) z.gu = c.gu;
}
for (const z of zones) if (z.progress) mc[z.progress.match]++;
// 이름이 깨졌거나(원본 인코딩 오류) '주택재개발사업구역'처럼 일반명이면 CSV 지역명 -> 정보몽땅 사업장명 순으로 대체
const badName = s => !s || /[？\uFFFD\u4E00-\u9FFF]/.test(s) || norm(s).length < 2;
for (const z of zones) if (badName(z.name)) { const alt = [z.altName, z.progress && z.progress.name].find(s => s && !badName(s)); if (alt) z.name = alt.trim(); else if (/[？\uFFFD]/.test(z.name)) z.name = (KIND[z.code] || ['정비구역'])[0] + '(이름 확인 필요)'; }
// 구 미상: 1.5km 안 가장 가까운 구 확인 구역의 구로 추정(guEst=true)
const known = zones.filter(z => z.gu).map(z => [z, centroid(z.polys)]);
for (const z of zones) if (!z.gu) { const c = centroid(z.polys); let best = null, bd = 1.5;
  for (const [k, kc] of known) { const d = Math.hypot((kc[0] - c[0]) * 88.2, (kc[1] - c[1]) * 111.0); if (d < bd) { bd = d; best = k; } }
  if (best) { z.gu = best.gu; z.guEst = true; } }
// 정보몽땅이 실패하면 이전 zones.json의 단계를 이어 씀
const prevStage = new Map(((prevZ || {}).items || []).map(i => [i.zoneId, i]));
if (!cl) for (const z of zones) { const p = prevStage.get(z.zoneId); if (p && p.progress) z.progress = Object.assign({}, p.progress, { stale: true }); }

// ---- 6. 쓰기 (2MB 넘으면 단순화 강화) ----
const kindOf = z => KIND[z.code] || (z.prevType ? [z.prevType, z.prevType] : ['정비구역', z.code || '']);
zones.sort((a, b) => a.zoneId < b.zoneId ? -1 : 1);
let bJson = '', tol = 0;
for (const t of [0, 0.00002, 0.00004, 0.00008, 0.00015]) {
  tol = t;
  const feats = zones.map(z => { const p = t ? cleanPolys(z.polys, t) : z.polys; return { type: 'Feature', properties: { zoneId: z.zoneId, name: z.name, type: kindOf(z)[0], stage: z.progress ? z.progress.stage : null, areaM2: Math.round(z.areaM2) },
    geometry: p.length === 1 ? { type: 'Polygon', coordinates: p[0] } : { type: 'MultiPolygon', coordinates: p } }; });
  bJson = JSON.stringify({ type: 'FeatureCollection', generatedAt: meta.generatedAt, crs: 'EPSG:4326', features: feats });
  if (Buffer.byteLength(bJson) <= MAX_BYTES) break;
}
const zJson = JSON.stringify({ generatedAt: meta.generatedAt, source: 'UPIS 의제처리구역 경계 + 서울 열린데이터 OA-20281 + 정비사업 정보몽땅', radiusKm: RADIUS,
  items: zones.map(z => { const c = centroid(z.polys); const k = kindOf(z);
    return { zoneId: z.zoneId, name: z.name, type: k[0], typeDetail: k[1], stage: z.progress ? z.progress.stage : null, areaM2: Math.round(z.areaM2), gu: z.gu, guEst: z.guEst || undefined, guEst: z.guEst || undefined,
      x: +c[0].toFixed(5), y: +c[1].toFixed(5), updated: z.updated || undefined, progress: z.progress || undefined }; }) });
fs.mkdirSync(OUT, { recursive: true });
if (zones.length && bSource !== 'prev') fs.writeFileSync(path.join(OUT, 'boundaries.geojson'), bJson);
if (zones.length) fs.writeFileSync(path.join(OUT, 'zones.json'), zJson);
meta.stats = { boundarySource: bSource, zonesAll: all, zones: zones.length, withStage: zones.filter(z => z.progress).length, matchBy: mc,
  noGu: zones.filter(z => !z.gu).length, candidates: cands.length, simplifyTol: tol, boundariesBytes: Buffer.byteLength(bJson), zonesBytes: Buffer.byteLength(zJson) };
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
console.log('정비구역 갱신:', JSON.stringify(meta.stats), '| 오류', meta.errors.length);
