#!/usr/bin/env node
// 서울 어린이집 데이터 갱신 (서울 열린데이터광장 ChildCareInfo)
// Node 20 ESM, 의존성 없음. 입력: data/seoul/candidates.json
// 출력: data/seoul/childcare.json, data/seoul/cache_childcare_geo.json
// 환경변수: SEOUL_OPEN_API_KEY(필수), KAKAO_REST_KEY(선택, 좌표 보정용)
// 키/전체 URL은 절대 로그·에러·파일에 남기지 않는다(maskSecrets).

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const SEOUL_BASE = 'http://openapi.seoul.go.kr:8088';
export const SERVICE = 'ChildCareInfo';
export const KAKAO_ADDR_URL = 'https://dapi.kakao.com/v2/local/search/address.json?query=';
export const SOURCE = '서울시 어린이집 정보 (서울 열린데이터광장)';
export const RADIUS = Object.freeze({ n: 500, pub: 1000, max: 2000 });
export const CITY_HALL = Object.freeze({ la: 37.56647, lo: 126.977963 });
export const PLACEHOLDER_TOLERANCE_M = 30;
export const SEOUL_BBOX = Object.freeze({ latMin: 37.40, latMax: 37.72, lonMin: 126.75, lonMax: 127.20 });
export const EARTH_R = 6371000;
const EPS = 1e-6;

export class ChildcareError extends Error {
  constructor(message, { code = 'ERROR', retryable = false, status } = {}) {
    super(message);
    this.name = 'ChildcareError';
    this.code = code;
    this.retryable = retryable;
    if (status !== undefined) this.status = status;
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- secret masking ----------
export function maskSecrets(value, secrets = []) {
  let s = String(value ?? '');
  for (const sec of secrets) {
    if (!sec || String(sec).length < 4) continue;
    const variants = new Set([String(sec), encodeURIComponent(String(sec))]);
    for (const v of variants) s = s.split(v).join('***');
  }
  // 혹시 남은 서울 OpenAPI URL 경로의 키 자리도 가린다
  s = s.replace(/(openapi\.seoul\.go\.kr:8088\/)[^/\s]+/g, '$1***');
  s = s.replace(/KakaoAK\s+\S+/g, 'KakaoAK ***');
  return s;
}

export function seoulUrl(key, start, end, service = SERVICE) {
  return `${SEOUL_BASE}/${encodeURIComponent(key)}/json/${service}/${start}/${end}/`;
}

// ---------- HTTP with timeout + retry ----------
// check(json) may throw ChildcareError(retryable) to request a retry.
export async function fetchJson(url, {
  fetchImpl = globalThis.fetch,
  label = 'request',
  secrets = [],
  headers,
  timeoutMs = 20000,
  retries = 3,
  retryBaseMs = 1000,
  sleepImpl = sleep,
  log = () => {},
  check,
} = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleepImpl(retryBaseMs * 2 ** (attempt - 1));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      let res;
      try {
        res = await fetchImpl(url, { headers, signal: ctrl.signal });
      } catch (e) {
        const why = e?.name === 'AbortError' ? `timeout ${timeoutMs}ms` : (e?.code || e?.cause?.code || 'network error');
        throw new ChildcareError(`${label}: ${maskSecrets(why, secrets)}`, { retryable: true, code: 'NETWORK' });
      }
      if (!res.ok) {
        // 응답 본문은 키가 섞일 수 있어 기록하지 않는다
        const retryable = res.status === 429 || res.status >= 500;
        throw new ChildcareError(`${label}: HTTP ${res.status}`, { retryable, status: res.status, code: 'HTTP' });
      }
      let json;
      try {
        json = JSON.parse(await res.text());
      } catch {
        throw new ChildcareError(`${label}: JSON 파싱 실패`, { retryable: true, code: 'PARSE' });
      }
      if (check) check(json);
      return json;
    } catch (e) {
      lastErr = e instanceof ChildcareError ? e : new ChildcareError(`${label}: ${maskSecrets(e?.message, secrets)}`, { retryable: false });
      lastErr.message = maskSecrets(lastErr.message, secrets);
      if (!lastErr.retryable || attempt === retries) break;
      log(`  재시도 ${attempt + 1}/${retries}: ${lastErr.message}`);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

// ---------- Seoul OpenAPI ----------
export function parseSeoulPage(json, secrets = [], service = SERVICE) {
  const body = json?.[service];
  const result = body?.RESULT ?? json?.RESULT;
  const code = result?.CODE;
  if (code === 'INFO-000') {
    const total = Number(body?.list_total_count);
    return { total: Number.isFinite(total) ? total : NaN, rows: Array.isArray(body?.row) ? body.row : [] };
  }
  if (code === 'INFO-200') return { total: 0, rows: [], noData: true };
  const msg = result?.MESSAGE ? `: ${maskSecrets(String(result.MESSAGE).slice(0, 120), secrets)}` : '';
  const retryable = /^ERROR-(5|6)\d\d$/.test(String(code || ''));
  throw new ChildcareError(`서울 OpenAPI 오류 ${maskSecrets(code || 'unknown', secrets)}${msg}`, { retryable, code: 'API' });
}

/**
 * 전체 페이지 수집. 각 페이지의 list_total_count가 첫 페이지와 다르면 처음부터 1회 재수집,
 * 그래도 다르면 중단(ChildcareError code 'TOTAL_MISMATCH').
 */
export async function fetchAllChildCare({
  key, fetchImpl = globalThis.fetch, pageSize = 1000, log = () => {}, sleepImpl = sleep,
  retryBaseMs = 1000, timeoutMs = 20000, fullAttempts = 2, secrets = [key],
} = {}) {
  if (!key) throw new ChildcareError('SEOUL_OPEN_API_KEY 가 없습니다', { code: 'NO_KEY' });
  const common = { fetchImpl, secrets, sleepImpl, retryBaseMs, timeoutMs, log };
  let lastErr;
  for (let full = 1; full <= fullAttempts; full++) {
    try {
      const getPage = async (start, end) => {
        let parsed;
        await fetchJson(seoulUrl(key, start, end), {
          ...common, label: `${SERVICE} ${start}-${end}`,
          check: (j) => { parsed = parseSeoulPage(j, secrets); },
        });
        return parsed;
      };
      const first = await getPage(1, pageSize);
      const total = first.total;
      if (!Number.isFinite(total) || total <= 0) {
        throw new ChildcareError('list_total_count 가 0 이거나 없음(INFO-200 또는 빈 응답)', { code: 'NO_DATA' });
      }
      const rows = [...first.rows];
      for (let start = pageSize + 1; start <= total; start += pageSize) {
        const end = Math.min(start + pageSize - 1, total);
        const p = await getPage(start, end);
        if (!p.noData && p.total !== total) {
          throw new ChildcareError(`페이지 ${start}-${end} list_total_count 불일치 (${p.total} ≠ ${total})`, { code: 'TOTAL_MISMATCH' });
        }
        rows.push(...p.rows);
      }
      log(`  수집 ${rows.length}/${total}행`);
      return { rows, total };
    } catch (e) {
      lastErr = e;
      if (e?.code !== 'TOTAL_MISMATCH' || full === fullAttempts) break;
      log(`  ${e.message} → 처음부터 다시 수집`);
      await sleepImpl(retryBaseMs * 3);
    }
  }
  throw lastErr;
}

// ---------- coordinates ----------
export function haversine(lat1, lon1, lat2, lon2) {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function parseNum(v) {
  if (v === null || v === undefined) return NaN;
  const s = String(v).trim();
  if (s === '') return NaN;
  return Number(s);
}

export function toIntOrNull(v) {
  const n = parseNum(v);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function inSeoulBbox(la, lo) {
  return Number.isFinite(la) && Number.isFinite(lo) &&
    la >= SEOUL_BBOX.latMin && la <= SEOUL_BBOX.latMax &&
    lo >= SEOUL_BBOX.lonMin && lo <= SEOUL_BBOX.lonMax;
}

export function isPlaceholderCoord(la, lo) {
  return Number.isFinite(la) && Number.isFinite(lo) &&
    haversine(la, lo, CITY_HALL.la, CITY_HALL.lo) <= PLACEHOLDER_TOLERANCE_M;
}

/**
 * 'ok' | 'placeholder'(시청 좌표인데 중구가 아님) | 'bad'(빈값/0/서울 밖)
 * 중구 소재 어린이집은 실제로 시청 근처일 수 있으므로 시청 좌표여도 'ok'.
 */
export function classifyCoord(row) {
  const la = parseNum(row?.LA);
  const lo = parseNum(row?.LO);
  if (!inSeoulBbox(la, lo)) return 'bad';
  if (isPlaceholderCoord(la, lo) && normAddr(row?.SIGUNNAME) !== '중구') return 'placeholder';
  return 'ok';
}

export function normAddr(a) {
  return String(a ?? '').replace(/\s+/g, ' ').trim();
}

export function stripParen(addr) {
  return normAddr(String(addr ?? '').replace(/\([^)]*\)?/g, ' '));
}

/** 도로명 + 건물번호까지만 (예: '... 역말로 150 1단지' → '... 역말로 150') */
export function roadCore(addr) {
  const m = normAddr(addr).match(/^(.*?(?:로|길)\s*\d+(?:-\d+)?)(?:\s|,|$)/);
  return m ? normAddr(m[1]) : '';
}

export function addressQueries(addr) {
  const out = [];
  for (const q of [normAddr(addr), stripParen(addr), roadCore(stripParen(addr))]) {
    if (q && !out.includes(q)) out.push(q);
  }
  return out;
}

/**
 * Kakao 주소 검색. 결과 {la,lo} | null. calls 카운터 객체로 호출 수 제한.
 * 401/403은 ChildcareError(status) 그대로 던진다(호출자가 Kakao 비활성화).
 */
export async function geocodeKakao(addr, {
  kakaoKey, fetchImpl = globalThis.fetch, counter = { calls: 0 }, cap = 600, paceMs = 60,
  sleepImpl = sleep, secrets = [kakaoKey], retryBaseMs = 1000, timeoutMs = 20000, log = () => {},
} = {}) {
  for (const q of addressQueries(addr)) {
    if (counter.calls >= cap) return { result: null, capped: true };
    if (counter.calls > 0 && paceMs > 0) await sleepImpl(paceMs);
    counter.calls++;
    const json = await fetchJson(KAKAO_ADDR_URL + encodeURIComponent(q), {
      fetchImpl, secrets, sleepImpl, retryBaseMs, timeoutMs, log, retries: 2,
      label: 'Kakao 주소검색', headers: { Authorization: `KakaoAK ${kakaoKey}` },
    });
    const d = Array.isArray(json?.documents) ? json.documents[0] : null;
    if (d) {
      const la = parseNum(d.y);
      const lo = parseNum(d.x);
      if (inSeoulBbox(la, lo)) return { result: { la, lo } };
    }
  }
  return { result: null };
}

function round6(n) { return Math.round(n * 1e6) / 1e6; }

function toFacility(row, la, lo) {
  const spec = normAddr(row.CRSPEC);
  return {
    id: String(row.STCODE ?? ''),
    nm: normAddr(row.CRNAME),
    type: normAddr(row.CRTYPENAME) || null,
    cap: toIntOrNull(row.CRCAPAT),
    cur: toIntOrNull(row.CRCHCNT),
    spec: spec || null,
    la, lo,
  };
}

/**
 * 정상 행들의 좌표 확정. 나쁜 좌표는 캐시(주소 동일 시) → Kakao → (중구 시청좌표는 원좌표 유지) → unresolved.
 * 반환 { facilities, geoFixed, unresolved, cache(new), calls }
 */
export async function resolveCoords(rows, {
  kakaoKey, cache = {}, fetchImpl = globalThis.fetch, cap = 600, paceMs = 60, sleepImpl = sleep,
  log = () => {}, now = () => new Date(), secrets = [kakaoKey], retryBaseMs = 1000, timeoutMs = 20000,
} = {}) {
  const facilities = [];
  const newCache = {};
  const counter = { calls: 0 };
  let geoFixed = 0;
  let unresolved = 0;
  let kakaoOn = Boolean(kakaoKey);
  let capped = false;
  const stamp = now().toISOString();

  for (const row of rows) {
    const cls = classifyCoord(row);
    const la0 = parseNum(row.LA);
    const lo0 = parseNum(row.LO);
    if (cls === 'ok') { facilities.push(toFacility(row, la0, lo0)); continue; }

    const id = String(row.STCODE ?? '');
    const addr = normAddr(row.CRADDR);
    let fixed = null;
    const c = id ? cache[id] : null;
    if (c && normAddr(c.addr) === addr && inSeoulBbox(Number(c.la), Number(c.lo))) {
      fixed = { la: Number(c.la), lo: Number(c.lo) };
      newCache[id] = { la: fixed.la, lo: fixed.lo, addr, at: c.at || stamp };
    } else if (kakaoOn && addr && !capped) {
      try {
        const g = await geocodeKakao(addr, { kakaoKey, fetchImpl, counter, cap, paceMs, sleepImpl, secrets, retryBaseMs, timeoutMs, log });
        if (g.capped) capped = true;
        if (g.result) {
          fixed = { la: round6(g.result.la), lo: round6(g.result.lo) };
          if (id) newCache[id] = { la: fixed.la, lo: fixed.lo, addr, at: stamp };
        }
      } catch (e) {
        if (e?.status === 401 || e?.status === 403) {
          kakaoOn = false;
          log(`  Kakao 인증 실패(HTTP ${e.status}) → 이번 실행 좌표 보정 중지`);
        } else {
          log(`  Kakao 조회 실패(${maskSecrets(e?.message, secrets)})`);
        }
      }
    }
    if (fixed) { geoFixed++; facilities.push(toFacility(row, fixed.la, fixed.lo)); continue; }
    unresolved++;
  }
  if (capped) log(`  Kakao 호출 상한 ${cap}회 도달 → 나머지는 다음 실행에서 보정`);
  return { facilities, geoFixed, unresolved, cache: sortKeys(newCache), calls: counter.calls };
}

// ---------- distance stats ----------
export function isExt(spec) {
  return /연장|야간|24시간/.test(String(spec ?? ''));
}

function cmpNear(a, b) {
  return a.d - b.d || (a.f.id < b.f.id ? -1 : a.f.id > b.f.id ? 1 : 0);
}

function pubShape({ f, d }) {
  return { nm: f.nm, m: Math.round(d), cap: f.cap, cur: f.cur, spec: f.spec, ext: isExt(f.spec) };
}

export function computeCandidate(cand, facilities, radius = RADIUS) {
  const lat = Number(cand.y);
  const lon = Number(cand.x);
  let n500 = 0, pub500 = 0, pub1k = 0;
  let near = null;
  const pubs = [];
  for (const f of facilities) {
    const d = haversine(lat, lon, f.la, f.lo);
    if (d > radius.max + EPS) continue;
    if (d <= radius.n + EPS) n500++;
    if (!near || cmpNear({ f, d }, near) < 0) near = { f, d };
    if (f.type === '국공립') {
      if (d <= radius.n + EPS) pub500++;
      if (d <= radius.pub + EPS) pub1k++;
      pubs.push({ f, d });
    }
  }
  pubs.sort(cmpNear);
  return {
    n500, pub500, pub1k,
    near: near ? { nm: near.f.nm, type: near.f.type, m: Math.round(near.d), cap: near.f.cap, cur: near.f.cur } : null,
    pubNear: pubs.length ? pubShape(pubs[0]) : null,
    pubList: pubs.filter((p) => p.d <= radius.pub + EPS).slice(0, 3).map(pubShape),
  };
}

// ---------- output ----------
export function sortKeys(obj) {
  const out = {};
  for (const k of Object.keys(obj).sort()) out[k] = obj[k];
  return out;
}

export function formatKST(date) {
  const k = new Date(date.getTime() + 9 * 3600 * 1000).toISOString();
  return `${k.slice(0, 10)} ${k.slice(11, 16)}`;
}

export function normDate(s) {
  const t = String(s ?? '').trim();
  if (/^\d{8}$/.test(t)) return `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6, 8)}`;
  const m = t.match(/^(\d{4})[-./](\d{2})[-./](\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

export function maxDataDate(rows) {
  let max = null;
  for (const r of rows) {
    const d = normDate(r?.DATASTDRDT);
    if (d && (!max || d > max)) max = d;
  }
  return max;
}

export function dedupeRows(rows) {
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    const id = r?.STCODE ? String(r.STCODE) : null;
    if (id) { if (seen.has(id)) continue; seen.add(id); }
    out.push(r);
  }
  return out;
}

export async function writeJsonAtomic(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  try {
    await fs.writeFile(tmp, JSON.stringify(data), 'utf8');
    await fs.rename(tmp, file);
  } catch (e) {
    await fs.rm(tmp, { force: true }).catch(() => {});
    throw e;
  }
}

async function readJsonOr(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return fallback; }
}

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * 전체 실행. 안전 기준 실패 시 ChildcareError(code 'SAFETY'|'TOTAL_MISMATCH'...)를 던지고 파일은 건드리지 않는다.
 */
export async function run({
  env = process.env,
  rootDir = DEFAULT_ROOT,
  fetchImpl = globalThis.fetch,
  log = console.log,
  now = () => new Date(),
  sleepImpl = sleep,
  pageSize = 1000,
  minRatio = 0.98,
  minNormal = 3000,
  geoCap = 600,
  geoPaceMs = 60,
  retryBaseMs = 1000,
  timeoutMs = 20000,
} = {}) {
  const key = String(env.SEOUL_OPEN_API_KEY ?? '').trim();
  const kakaoKey = String(env.KAKAO_REST_KEY ?? '').trim();
  const secrets = [key, kakaoKey].filter(Boolean);
  const safeLog = (m) => log(maskSecrets(m, secrets));
  const dataDir = path.join(rootDir, 'data', 'seoul');
  const outFile = path.join(dataDir, 'childcare.json');
  const cacheFile = path.join(dataDir, 'cache_childcare_geo.json');

  try {
    if (!key) throw new ChildcareError('SEOUL_OPEN_API_KEY 환경변수가 필요합니다', { code: 'NO_KEY' });
    const cands = await readJsonOr(path.join(dataDir, 'candidates.json'), null);
    if (!cands || !Array.isArray(cands.items)) throw new ChildcareError('data/seoul/candidates.json 을 읽을 수 없습니다', { code: 'NO_INPUT' });

    safeLog('서울 어린이집 정보 수집 중...');
    const { rows: rawRows, total } = await fetchAllChildCare({ key, fetchImpl, pageSize, log: safeLog, sleepImpl, retryBaseMs, timeoutMs, secrets });
    const rows = dedupeRows(rawRows); // STCODE 중복 제거(비율 검사는 수집 원본 행 수 기준)
    if (rawRows.length < minRatio * total) {
      throw new ChildcareError(`안전 중단: 수집 ${rawRows.length}행 < list_total_count ${total}의 ${Math.round(minRatio * 100)}%`, { code: 'SAFETY' });
    }
    const normalRows = rows.filter((r) => normAddr(r.CRSTATUSNAME) === '정상');
    if (normalRows.length < minNormal) {
      throw new ChildcareError(`안전 중단: 정상 어린이집 ${normalRows.length}곳 < ${minNormal}`, { code: 'SAFETY' });
    }

    const oldCache = await readJsonOr(cacheFile, {});
    const geo = await resolveCoords(normalRows, {
      kakaoKey, cache: oldCache && typeof oldCache === 'object' ? oldCache : {}, fetchImpl, cap: geoCap, paceMs: geoPaceMs,
      sleepImpl, log: safeLog, now, secrets, retryBaseMs, timeoutMs,
    });
    safeLog(`  좌표 보정 ${geo.geoFixed}곳, 미해결 ${geo.unresolved}곳, Kakao 호출 ${geo.calls}회${kakaoKey ? '' : ' (KAKAO_REST_KEY 없음)'}`);

    const items = {};
    const sorted = cands.items
      .filter((c) => c && c.id !== undefined && Number.isFinite(Number(c.x)) && Number.isFinite(Number(c.y)) && c.x !== null && c.y !== null)
      .map((c) => ({ ...c, id: String(c.id) }))
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    for (const c of sorted) items[c.id] = computeCandidate(c, geo.facilities);

    const t = now();
    const output = {
      version: 1,
      generatedAt: t.toISOString(),
      generatedAtKST: formatKST(t),
      dataDate: maxDataDate(rows),
      source: SOURCE,
      radius: { ...RADIUS },
      stats: {
        rows: rows.length,
        normal: normalRows.length,
        pub: normalRows.filter((r) => normAddr(r.CRTYPENAME) === '국공립').length,
        geoFixed: geo.geoFixed,
        unresolved: geo.unresolved,
        candidates: Object.keys(items).length,
      },
      items,
    };
    await writeJsonAtomic(outFile, output);
    await writeJsonAtomic(cacheFile, geo.cache);
    safeLog(`완료: 후보 ${output.stats.candidates}곳, 정상 ${output.stats.normal}곳(국공립 ${output.stats.pub}), 기준일 ${output.dataDate}`);
    return { output, outFile, cacheFile };
  } catch (e) {
    const err = e instanceof ChildcareError ? e : new ChildcareError(String(e?.message ?? e), { code: e?.code || 'ERROR' });
    err.message = maskSecrets(err.message, secrets);
    if (err.stack) err.stack = maskSecrets(err.stack, secrets);
    throw err;
  }
}

function isMain() {
  try {
    return Boolean(process.argv[1]) &&
      pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase() === import.meta.url.toLowerCase();
  } catch { return false; }
}

if (isMain()) {
  run().catch((e) => {
    const secrets = [process.env.SEOUL_OPEN_API_KEY, process.env.KAKAO_REST_KEY].filter(Boolean);
    console.error(`어린이집 데이터 갱신 실패 [${e?.code || 'ERROR'}]: ${maskSecrets(e?.message ?? e, secrets)}`);
    console.error('기존 data/seoul/childcare.json 은 변경하지 않았습니다.');
    process.exit(1);
  });
}
