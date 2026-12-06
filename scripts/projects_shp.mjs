// 정비구역 경계 대체 경로: 서울 열린데이터 OA-20957 SHP zip(EPSG:5174, 이름 CP949) -> WGS84 GeoJSON features
// 외부 패키지 없음. 좌표 변환 = Bessel TM 역변환 + 7변수 Helmert(EPSG:5174 TOWGS84). L-probe에서 서버 outSR=4326 결과와 0.1m 이내로 검증.
import zlib from 'node:zlib';

// ---- zip (중앙 디렉터리) ----
export function unzip(buf) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip 아님(끝 레코드 없음)');
  const n = buf.readUInt16LE(e + 10); let o = buf.readUInt32LE(e + 16); const out = {};
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(o) !== 0x02014b50) throw new Error('zip 중앙 디렉터리 손상');
    const method = buf.readUInt16LE(o + 10), csize = buf.readUInt32LE(o + 20);
    const fnl = buf.readUInt16LE(o + 28), exl = buf.readUInt16LE(o + 30), cml = buf.readUInt16LE(o + 32), lho = buf.readUInt32LE(o + 42);
    const name = buf.slice(o + 46, o + 46 + fnl).toString('latin1');
    const ds = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28), raw = buf.slice(ds, ds + csize);
    out[name] = () => method === 0 ? raw : method === 8 ? zlib.inflateRawSync(raw) : (() => { throw new Error('zip 압축 방식 ' + method); })();
    o += 46 + fnl + exl + cml;
  }
  return out;
}

// ---- 좌표 변환 ----
const BES = { a: 6377397.155, f: 1 / 299.1528128 }, GRS = { a: 6378137.0, f: 1 / 298.257222101 };
const TM = { lat0: 38, lon0: 127.0028902777778, k0: 1, x0: 200000, y0: 500000 };
const H = [-115.80, 474.99, 674.11, 1.16, -2.31, -1.63, 6.43];
const D = Math.PI / 180;
function mArc(e2, a, phi) {
  const e4 = e2 * e2, e6 = e4 * e2;
  return a * ((1 - e2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * phi - (3 * e2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * Math.sin(2 * phi)
    + (15 * e4 / 256 + 45 * e6 / 1024) * Math.sin(4 * phi) - (35 * e6 / 3072) * Math.sin(6 * phi));
}
function tmInverse(x, y) {
  const { a, f } = BES, e2 = 2 * f - f * f, ep2 = e2 / (1 - e2);
  const M = mArc(e2, a, TM.lat0 * D) + (y - TM.y0) / TM.k0;
  const mu = M / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256));
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu)
    + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
  const C1 = ep2 * Math.cos(p1) ** 2, T1 = Math.tan(p1) ** 2;
  const N1 = a / Math.sqrt(1 - e2 * Math.sin(p1) ** 2), R1 = a * (1 - e2) / (1 - e2 * Math.sin(p1) ** 2) ** 1.5;
  const Dd = (x - TM.x0) / (N1 * TM.k0);
  const lat = p1 - (N1 * Math.tan(p1) / R1) * (Dd ** 2 / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * ep2) * Dd ** 4 / 24
    + (61 + 90 * T1 + 298 * C1 + 45 * T1 ** 2 - 252 * ep2 - 3 * C1 ** 2) * Dd ** 6 / 720);
  const lon = TM.lon0 * D + (Dd - (1 + 2 * T1 + C1) * Dd ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * ep2 + 24 * T1 ** 2) * Dd ** 5 / 120) / Math.cos(p1);
  return [lat, lon];
}
function geoToEcef([lat, lon], { a, f }) {
  const e2 = 2 * f - f * f, N = a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2);
  return [N * Math.cos(lat) * Math.cos(lon), N * Math.cos(lat) * Math.sin(lon), N * (1 - e2) * Math.sin(lat)];
}
function ecefToGeo([X, Y, Z], { a, f }) {
  const e2 = 2 * f - f * f, p = Math.hypot(X, Y); let lat = Math.atan2(Z, p * (1 - e2));
  for (let i = 0; i < 6; i++) { const N = a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2); lat = Math.atan2(Z + e2 * N * Math.sin(lat), p); }
  return [lat, Math.atan2(Y, X)];
}
export function toWgs84(x, y) {
  const [X, Y, Z] = geoToEcef(tmInverse(x, y), BES);
  const s = 1 + H[6] * 1e-6, r = H.slice(3, 6).map(v => v / 3600 * D);
  const X2 = H[0] + s * (X - r[2] * Y + r[1] * Z), Y2 = H[1] + s * (r[2] * X + Y - r[0] * Z), Z2 = H[2] + s * (-r[1] * X + r[0] * Y + Z);
  const [lat, lon] = ecefToGeo([X2, Y2, Z2], GRS);
  return [+(lon / D).toFixed(5), +(lat / D).toFixed(5)];
}

// ---- DBF / SHP ----
function readDbf(buf) {
  const n = buf.readUInt32LE(4), hl = buf.readUInt16LE(8), rl = buf.readUInt16LE(10), fields = [];
  for (let o = 32; buf[o] !== 0x0d; o += 32) fields.push({ name: buf.slice(o, o + 11).toString('latin1').replace(/\0.*$/s, ''), len: buf[o + 16] });
  const dec = new TextDecoder('euc-kr'), rows = [];
  for (let i = 0; i < n; i++) {
    let p = hl + i * rl + 1; const r = {};
    for (const f of fields) { r[f.name] = dec.decode(buf.slice(p, p + f.len)).trim(); p += f.len; }
    rows.push(r);
  }
  return rows;
}
function readShp(buf) {
  const out = []; let o = 100;
  while (o + 8 <= buf.length) {
    const len = buf.readInt32BE(o + 4) * 2, b = o + 8, type = buf.readInt32LE(b);
    if (type === 5) {
      const np = buf.readInt32LE(b + 36), nq = buf.readInt32LE(b + 40), parts = [];
      for (let i = 0; i < np; i++) parts.push(buf.readInt32LE(b + 44 + 4 * i));
      const pb = b + 44 + 4 * np, rings = [];
      for (let i = 0; i < np; i++) {
        const ring = [];
        for (let j = parts[i]; j < (i + 1 < np ? parts[i + 1] : nq); j++) ring.push([buf.readDoubleLE(pb + 16 * j), buf.readDoubleLE(pb + 16 * j + 8)]);
        rings.push(ring);
      }
      out.push(rings);
    } else out.push(null);
    o += 8 + len;
  }
  return out;
}
const signedArea = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + (p[0] * q[1] - q[0] * p[1]); }, 0) / 2;
function toGeometry(rings) {
  const polys = [];
  for (const r of rings) {
    const g = r.map(([x, y]) => toWgs84(x, y));
    if (signedArea(r) <= 0 || !polys.length) polys.push([g]); else polys[polys.length - 1].push(g); // SHP 바깥 고리 = 시계방향
  }
  return polys.length === 1 ? { type: 'Polygon', coordinates: polys[0] } : { type: 'MultiPolygon', coordinates: polys };
}

// zip 버퍼 -> UPIS REST(layer 64)와 같은 속성 이름의 features (정비구역 UQ12xx + 재정비촉진 UQ51xx만)
export function shpZipToFeatures(zipBuf) {
  const files = unzip(zipBuf), names = Object.keys(files);
  const pick = ext => names.find(n => /UQ181/i.test(n) && n.toLowerCase().endsWith(ext)) || names.find(n => n.toLowerCase().endsWith(ext));
  const shpN = pick('.shp'), dbfN = pick('.dbf');
  if (!shpN || !dbfN) throw new Error('zip 안에 shp/dbf 없음: ' + names.join(','));
  const rows = readDbf(files[dbfN]()), shapes = readShp(files[shpN]());
  const feats = [];
  rows.forEach((r, i) => {
    if (!shapes[i] || !/^UQ(12|51)/.test(r.ATRB_SE || '')) return;
    feats.push({ type: 'Feature', properties: { WTNNC_SN: r.WTNNC_SN, PRESENT_SN: r.PRESENT_SN, NTFC_SN: r.NTFC_SN, DGM_NM: r.DGM_NM,
      ATRB_SE: r.ATRB_SE, DGM_AR: +r.DGM_AR || 0, SIGNGU_SE: r.SIGNGU_SE }, geometry: toGeometry(shapes[i]) });
  });
  return { features: feats, file: shpN, rows: rows.length };
}
