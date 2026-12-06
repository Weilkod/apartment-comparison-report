// node --test scripts/update_childcare.test.mjs  (네트워크 없음, fetch 모의)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  run, fetchAllChildCare, fetchJson, parseSeoulPage, classifyCoord, isPlaceholderCoord, computeCandidate,
  resolveCoords, haversine, isExt, maskSecrets, writeJsonAtomic, addressQueries, stripParen, roadCore,
  formatKST, maxDataDate, EARTH_R, CITY_HALL, RADIUS, ChildcareError,
} from './update_childcare.mjs';

const KEY = 'SEOULKEY_abc123XYZ';
const KKEY = 'KAKAOKEY_def456UVW';
const BASE = { la: 37.5, lo: 127.0 };
const NOW = () => new Date('2026-12-05T20:41:00Z');
const noSleep = async () => {};

const north = (m, from = BASE) => from.la + (m / EARTH_R) * (180 / Math.PI);
let seq = 0;
function row(o = {}) {
  seq++;
  return {
    SIGUNNAME: '강남구', STCODE: `S${String(seq).padStart(5, '0')}`, CRNAME: `어린이집${seq}`,
    CRTYPENAME: '민간', CRSTATUSNAME: '정상', CRADDR: `서울특별시 강남구 테스트로 ${seq}`,
    CRCAPAT: '20', CRCHCNT: '10', LA: String(BASE.la), LO: String(BASE.lo), CRSPEC: '일반',
    DATASTDRDT: '2026-12-01', ...o,
  };
}
const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) });

function seoulMock(rows, { total = rows.length, totalFor = () => total, calls = [] } = {}) {
  return async (url) => {
    calls.push(url);
    const m = url.match(/ChildCareInfo\/(\d+)\/(\d+)\//);
    const s = Number(m[1]); const e = Number(m[2]);
    const slice = rows.slice(s - 1, e);
    if (!slice.length) return resp(200, { RESULT: { CODE: 'INFO-200', MESSAGE: '해당하는 데이터가 없습니다.' } });
    return resp(200, { ChildCareInfo: { list_total_count: totalFor(s), RESULT: { CODE: 'INFO-000', MESSAGE: 'ok' }, row: slice } });
  };
}
function kakaoMock(table, calls = []) {
  return async (url, init) => {
    assert.equal(init.headers.Authorization, `KakaoAK ${KKEY}`);
    const q = decodeURIComponent(url.split('query=')[1]);
    calls.push(q);
    const hit = table[q];
    return resp(200, { documents: hit ? [{ y: String(hit.la), x: String(hit.lo) }] : [] });
  };
}
function combo(seoul, kakao) {
  return (url, init) => (url.includes('dapi.kakao.com') ? kakao(url, init) : seoul(url, init));
}

async function mkRoot(cands = [{ id: 'C1', nm: '테스트단지', x: BASE.lo, y: BASE.la }]) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'childcare-test-'));
  await fs.mkdir(path.join(root, 'data', 'seoul'), { recursive: true });
  await fs.writeFile(path.join(root, 'data', 'seoul', 'candidates.json'), JSON.stringify({ items: cands }));
  return root;
}
const outPath = (root) => path.join(root, 'data', 'seoul', 'childcare.json');
const cachePath = (root) => path.join(root, 'data', 'seoul', 'cache_childcare_geo.json');
const readJ = async (p) => JSON.parse(await fs.readFile(p, 'utf8'));
const baseOpts = (root, fetchImpl, extra = {}) => ({
  rootDir: root, fetchImpl, env: { SEOUL_OPEN_API_KEY: KEY }, log: () => {}, now: NOW, sleepImpl: noSleep,
  pageSize: 2, minNormal: 1, geoPaceMs: 0, retryBaseMs: 0, ...extra,
});

// ---------- paging ----------
test('paging: 모든 페이지를 요청하고 행을 합친다', async () => {
  const rows = Array.from({ length: 5 }, () => row());
  const calls = [];
  const r = await fetchAllChildCare({ key: KEY, fetchImpl: seoulMock(rows, { calls }), pageSize: 2, sleepImpl: noSleep, retryBaseMs: 0 });
  assert.equal(r.total, 5);
  assert.equal(r.rows.length, 5);
  assert.deepEqual(calls.map((u) => u.match(/ChildCareInfo\/(\d+\/\d+)\//)[1]), ['1/2', '3/4', '5/5']);
  assert.ok(calls.every((u) => u.startsWith('http://openapi.seoul.go.kr:8088/')));
});

test('paging: 페이지별 list_total_count 불일치 → 1회 재수집 후 중단, 기존 파일 유지', async () => {
  const rows = Array.from({ length: 5 }, () => row());
  const calls = [];
  const f = seoulMock(rows, { calls, totalFor: (s) => (s === 1 ? 5 : 6) });
  await assert.rejects(
    fetchAllChildCare({ key: KEY, fetchImpl: f, pageSize: 2, sleepImpl: noSleep, retryBaseMs: 0 }),
    (e) => e.code === 'TOTAL_MISMATCH',
  );
  assert.equal(calls.length, 4); // (1-2, 3-4) × 2회
  const root = await mkRoot();
  await fs.writeFile(outPath(root), 'OLD');
  await assert.rejects(run(baseOpts(root, f)), (e) => e.code === 'TOTAL_MISMATCH');
  assert.equal(await fs.readFile(outPath(root), 'utf8'), 'OLD');
});

test('safety: 수집 행 < 98% → 중단, 기존 파일 덮어쓰지 않음, tmp 없음', async () => {
  const rows = Array.from({ length: 4 }, () => row());
  const root = await mkRoot();
  await fs.writeFile(outPath(root), 'OLD');
  // total 100 이라고 주장하지만 4행만 존재(이후 페이지는 INFO-200)
  await assert.rejects(run(baseOpts(root, seoulMock(rows, { total: 100 }), { pageSize: 50 })), (e) => e.code === 'SAFETY' && /98%/.test(e.message));
  assert.equal(await fs.readFile(outPath(root), 'utf8'), 'OLD');
  const files = await fs.readdir(path.dirname(outPath(root)));
  assert.ok(!files.some((n) => n.includes('.tmp-')));
  await assert.rejects(fs.access(cachePath(root)));
});

test('safety: 정상 어린이집 수 < minNormal(기본 3000) → 중단', async () => {
  const rows = Array.from({ length: 5 }, () => row());
  const root = await mkRoot();
  await fs.writeFile(outPath(root), 'OLD');
  const opts = baseOpts(root, seoulMock(rows));
  delete opts.minNormal;
  await assert.rejects(run(opts), (e) => e.code === 'SAFETY' && /3000/.test(e.message));
  assert.equal(await fs.readFile(outPath(root), 'utf8'), 'OLD');
});

test('INFO-200 첫 페이지 / 인증 오류 코드 처리', async () => {
  await assert.rejects(
    fetchAllChildCare({ key: KEY, fetchImpl: seoulMock([]), sleepImpl: noSleep, retryBaseMs: 0 }),
    (e) => e.code === 'NO_DATA',
  );
  assert.throws(() => parseSeoulPage({ RESULT: { CODE: 'INFO-100', MESSAGE: '인증키가 유효하지 않습니다.' } }), (e) => !e.retryable && /INFO-100/.test(e.message));
  assert.throws(() => parseSeoulPage({ RESULT: { CODE: 'ERROR-500', MESSAGE: '서버 오류' } }), (e) => e.retryable);
});

test('retry: 일시 오류(HTTP 503, JSON 깨짐) 후 성공, 지수 백오프', async () => {
  let n = 0;
  const waits = [];
  const f = async () => (++n === 1 ? resp(503, 'x') : n === 2 ? resp(200, '<xml/>') : resp(200, { ok: 1 }));
  const j = await fetchJson('http://x', { fetchImpl: f, sleepImpl: async (ms) => waits.push(ms), retryBaseMs: 100 });
  assert.deepEqual(j, { ok: 1 });
  assert.deepEqual(waits, [100, 200]);
  let m = 0;
  await assert.rejects(fetchJson('http://x', { fetchImpl: async () => { m++; return resp(404, ''); }, sleepImpl: noSleep }), (e) => e.status === 404);
  assert.equal(m, 1); // 4xx 는 재시도 안 함
});

test('timeout: 응답 없으면 abort → 재시도 후 실패', async () => {
  const f = (url, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
  await assert.rejects(fetchJson('http://x', { fetchImpl: f, timeoutMs: 20, retries: 1, sleepImpl: noSleep }), (e) => /timeout 20ms/.test(e.message));
});

// ---------- status filter ----------
test('status: 정상만 집계 (휴지/폐지/재개 제외)', async () => {
  const rows = [row(), row({ CRSTATUSNAME: '휴지' }), row({ CRSTATUSNAME: '폐지' }), row({ CRSTATUSNAME: '재개' }), row({ CRTYPENAME: '국공립' })];
  const root = await mkRoot();
  const { output } = await run(baseOpts(root, seoulMock(rows)));
  assert.equal(output.stats.rows, 5);
  assert.equal(output.stats.normal, 2);
  assert.equal(output.stats.pub, 1);
  assert.equal(output.items.C1.n500, 2);
});

// ---------- coordinates ----------
test('placeholder: 시청 좌표(30m 이내)+타구 → placeholder, 중구 → ok, 빈값/0/서울 밖 → bad', () => {
  assert.equal(classifyCoord({ SIGUNNAME: '강서구', LA: '37.566470', LO: '126.977963' }), 'placeholder');
  assert.equal(classifyCoord({ SIGUNNAME: '강서구', LA: String(north(25, CITY_HALL)), LO: String(CITY_HALL.lo) }), 'placeholder');
  assert.equal(classifyCoord({ SIGUNNAME: '강서구', LA: String(north(40, CITY_HALL)), LO: String(CITY_HALL.lo) }), 'ok');
  assert.equal(classifyCoord({ SIGUNNAME: '중구', LA: '37.566470', LO: '126.977963' }), 'ok');
  assert.equal(classifyCoord({ LA: '', LO: '' }), 'bad');
  assert.equal(classifyCoord({ LA: '0', LO: '0' }), 'bad');
  assert.equal(classifyCoord({ LA: '35.1', LO: '129.0' }), 'bad');
  assert.equal(classifyCoord({ LA: '37.5', LO: '127.0' }), 'ok');
  assert.ok(isPlaceholderCoord(CITY_HALL.la, CITY_HALL.lo));
});

test('address queries: 괄호 제거 / 도로명+번호 축약 순서', () => {
  assert.equal(stripParen('서울특별시 강서구 마곡중앙1로 84 (마곡동, 마곡엠밸리17단지)'), '서울특별시 강서구 마곡중앙1로 84');
  assert.equal(roadCore('서울특별시 은평구 역말로 150 1단지'), '서울특별시 은평구 역말로 150');
  assert.deepEqual(addressQueries('서울 강서구 등촌로51길 63 (등촌동)'), ['서울 강서구 등촌로51길 63 (등촌동)', '서울 강서구 등촌로51길 63']);
});

test('kakao: 시청 placeholder 보정 + 캐시 저장, 다음 실행은 캐시 재사용, 주소 변경 시 재조회', async () => {
  const addr = '서울특별시 강남구 보정로 1 (역삼동)';
  const fixedAt = { la: north(300), lo: BASE.lo };
  const bad = row({ STCODE: 'P1', CRTYPENAME: '국공립', CRADDR: addr, LA: '37.566470', LO: '126.977963' });
  const kcalls = [];
  const kakao = kakaoMock({ '서울특별시 강남구 보정로 1': fixedAt }, kcalls); // 첫 시도(괄호 포함) 실패 → 괄호 제거로 성공
  const root = await mkRoot();
  const env = { SEOUL_OPEN_API_KEY: KEY, KAKAO_REST_KEY: KKEY };
  const r1 = await run(baseOpts(root, combo(seoulMock([bad, row()]), kakao), { env }));
  assert.deepEqual(kcalls, [addr, '서울특별시 강남구 보정로 1']);
  assert.equal(r1.output.stats.geoFixed, 1);
  assert.equal(r1.output.stats.unresolved, 0);
  assert.equal(r1.output.items.C1.pub500, 1);
  assert.equal(r1.output.items.C1.pubNear.m, 300);
  const cache = await readJ(cachePath(root));
  assert.deepEqual(Object.keys(cache), ['P1']);
  assert.equal(cache.P1.addr, addr);
  assert.equal(cache.P1.at, NOW().toISOString());

  kcalls.length = 0;
  const r2 = await run(baseOpts(root, combo(seoulMock([bad, row()]), kakao), { env }));
  assert.equal(kcalls.length, 0, '같은 주소는 Kakao 재호출 없음');
  assert.equal(r2.output.stats.geoFixed, 1);
  assert.equal(r2.output.items.C1.pubNear.m, 300);

  // 캐시가 있어도 KAKAO 키 없이 재사용 가능
  const r3 = await run(baseOpts(root, seoulMock([bad, row()])));
  assert.equal(r3.output.stats.geoFixed, 1);

  const moved = { ...bad, CRADDR: '서울특별시 강남구 이전로 9' };
  const r4 = await run(baseOpts(root, combo(seoulMock([moved, row()]), kakaoMock({ '서울특별시 강남구 이전로 9': { la: north(900), lo: BASE.lo } }, kcalls)), { env }));
  assert.deepEqual(kcalls, ['서울특별시 강남구 이전로 9']);
  assert.equal(r4.output.items.C1.pubNear.m, 900);
  assert.equal((await readJ(cachePath(root))).P1.addr, '서울특별시 강남구 이전로 9');
});

test('kakao: 호출 상한(cap) 준수, 401 이면 이후 중지', async () => {
  const bads = Array.from({ length: 5 }, (_, i) => row({ STCODE: `B${i}`, LA: '0', LO: '0', CRADDR: `서울 강남구 없음로 ${i}` }));
  let n = 0;
  const r = await resolveCoords(bads, { kakaoKey: KKEY, fetchImpl: async () => { n++; return resp(200, { documents: [] }); }, cap: 3, paceMs: 0, sleepImpl: noSleep });
  assert.equal(n, 3);
  assert.equal(r.unresolved, 5);
  let a = 0;
  const r2 = await resolveCoords(bads, { kakaoKey: KKEY, fetchImpl: async () => { a++; return resp(401, `bad key ${KKEY}`); }, paceMs: 0, sleepImpl: noSleep });
  assert.equal(a, 1);
  assert.equal(r2.unresolved, 5);
});

test('unresolved: Kakao 키 없음 → placeholder/빈좌표 행은 거리 통계에서 제외하고 집계', async () => {
  const rows = [
    row({ CRTYPENAME: '국공립', SIGUNNAME: '강서구', LA: '37.566470', LO: '126.977963' }),
    row({ LA: '', LO: '' }),
    row({ SIGUNNAME: '중구', CRNAME: '시청직장', CRTYPENAME: '직장', LA: '37.566470', LO: '126.977963' }),
    row({ CRNAME: '정상좌표' }),
  ];
  const root = await mkRoot([{ id: 'C1', x: BASE.lo, y: BASE.la }, { id: 'CH', x: CITY_HALL.lo, y: CITY_HALL.la }]);
  const { output } = await run(baseOpts(root, seoulMock(rows)));
  assert.equal(output.stats.unresolved, 2);
  assert.equal(output.stats.geoFixed, 0);
  assert.equal(output.items.CH.n500, 1); // 중구 행만 남음
  assert.equal(output.items.CH.near.nm, '시청직장');
  assert.equal(output.items.CH.pubNear, null);
  assert.equal(output.items.C1.n500, 1);
});

// ---------- distances ----------
test('haversine: 남북 거리 정확도', () => {
  assert.ok(Math.abs(haversine(BASE.la, BASE.lo, north(500), BASE.lo) - 500) < 1e-6);
});

test('radius: 500m 포함 경계, 1000m 포함, 2000m 초과는 near null', () => {
  const fac = (m, type = '민간', id = `F${m}`) => ({ id, nm: `n${m}`, type, cap: 1, cur: 1, spec: null, la: north(m), lo: BASE.lo });
  const cand = { x: BASE.lo, y: BASE.la };
  const r = computeCandidate(cand, [fac(500), fac(501), fac(499, '국공립'), fac(500, '국공립', 'P500'), fac(1000, '국공립'), fac(1001, '국공립'), fac(1999, '국공립')]);
  assert.equal(r.n500, 3);
  assert.equal(r.pub500, 2);
  assert.equal(r.pub1k, 3);
  assert.equal(r.near.m, 499);
  const far = computeCandidate(cand, [fac(2001), fac(2001, '국공립')]);
  assert.deepEqual(far, { n500: 0, pub500: 0, pub1k: 0, near: null, pubNear: null, pubList: [] });
  const edge = computeCandidate(cand, [fac(2000, '국공립')]);
  assert.equal(edge.pubNear.m, 2000);
  assert.deepEqual(edge.pubList, []); // 1000m 밖
  assert.deepEqual(RADIUS, { n: 500, pub: 1000, max: 2000 });
});

test('nearest / pubList: 거리순 최대 3개, 동률은 id 순, shape 확인', () => {
  const f = (id, m, type, spec = '일반') => ({ id, nm: id, type, cap: 30, cur: 20, spec, la: north(m), lo: BASE.lo });
  const r = computeCandidate({ x: BASE.lo, y: BASE.la }, [
    f('P4', 950, '국공립'), f('P2', 300, '국공립', '장애아통합,야간연장형'), f('M1', 100, '가정'),
    f('P1b', 200, '국공립'), f('P1a', 200, '국공립'), f('P5', 1500, '국공립'),
  ]);
  assert.deepEqual(r.near, { nm: 'M1', type: '가정', m: 100, cap: 30, cur: 20 });
  assert.deepEqual(r.pubNear, { nm: 'P1a', m: 200, cap: 30, cur: 20, spec: '일반', ext: false });
  assert.deepEqual(r.pubList.map((p) => p.nm), ['P1a', 'P1b', 'P2']);
  assert.equal(r.pubList[2].ext, true);
  assert.equal(r.pub1k, 4);
});

test('ext: 연장/야간/24시간 포함 시 true', () => {
  assert.equal(isExt('장애아통합,야간연장형'), true);
  assert.equal(isExt('시간연장형'), true);
  assert.equal(isExt('24시간'), true);
  assert.equal(isExt('일반'), false);
  assert.equal(isExt(null), false);
});

test('cap/cur 정수 또는 null', async () => {
  const rows = [row({ CRTYPENAME: '국공립', CRCAPAT: '', CRCHCNT: '12' })];
  const root = await mkRoot();
  const { output } = await run(baseOpts(root, seoulMock(rows)));
  assert.equal(output.items.C1.pubNear.cap, null);
  assert.equal(output.items.C1.pubNear.cur, 12);
  assert.equal(output.items.C1.pubNear.spec, '일반');
});

// ---------- output ----------
test('output: 구조·정렬·compact·atomic write', async () => {
  const rows = [row({ DATASTDRDT: '2026-12-06' }), row({ DATASTDRDT: '2026-11-30' }), row({ STCODE: 'S00001' })]; // 중복 STCODE 제거
  rows[2].STCODE = rows[0].STCODE;
  const root = await mkRoot([{ id: 'Z9', x: BASE.lo, y: BASE.la }, { id: 'A1', x: BASE.lo, y: BASE.la }, { id: 'NO', x: null, y: null }]);
  await fs.writeFile(outPath(root), 'OLD');
  const { output } = await run(baseOpts(root, seoulMock(rows)));
  const txt = await fs.readFile(outPath(root), 'utf8');
  assert.ok(!txt.includes('\n'));
  assert.deepEqual(JSON.parse(txt), output);
  assert.deepEqual(Object.keys(output), ['version', 'generatedAt', 'generatedAtKST', 'dataDate', 'source', 'radius', 'stats', 'items']);
  assert.equal(output.version, 1);
  assert.equal(output.generatedAt, '2026-12-05T20:41:00.000Z');
  assert.equal(output.generatedAtKST, '2026-12-06 05:41');
  assert.equal(output.dataDate, '2026-12-06');
  assert.equal(output.source, '서울시 어린이집 정보 (서울 열린데이터광장)');
  assert.deepEqual(output.stats, { rows: 2, normal: 2, pub: 0, geoFixed: 0, unresolved: 0, candidates: 2 });
  assert.deepEqual(Object.keys(output.items), ['A1', 'Z9']);
  const files = await fs.readdir(path.dirname(outPath(root)));
  assert.ok(!files.some((n) => n.includes('.tmp-')));
  assert.deepEqual(await readJ(cachePath(root)), {});
});

test('writeJsonAtomic: rename 실패 시 원본 유지·tmp 정리', async () => {
  const root = await mkRoot();
  const target = path.join(root, 'data', 'seoul', 'dir-target');
  await fs.mkdir(target); // 디렉터리로 rename 불가 → 실패
  await fs.writeFile(path.join(target, 'keep'), 'x');
  await assert.rejects(writeJsonAtomic(target, { a: 1 }));
  const files = await fs.readdir(path.dirname(target));
  assert.ok(!files.some((n) => n.includes('.tmp-')));
  assert.equal(await fs.readFile(path.join(target, 'keep'), 'utf8'), 'x');
});

test('helpers: formatKST, maxDataDate(YYYYMMDD 포함)', () => {
  assert.equal(formatKST(new Date('2026-12-31T15:00:00Z')), '2027-01-01 00:00');
  assert.equal(maxDataDate([{ DATASTDRDT: '20261207' }, { DATASTDRDT: '2026-12-06' }, {}]), '2026-12-07');
});

// ---------- secrets ----------
test('secrets: 키·전체 URL이 로그/에러/파일에 남지 않음', async () => {
  const logs = [];
  const log = (m) => logs.push(String(m));
  const env = { SEOUL_OPEN_API_KEY: KEY, KAKAO_REST_KEY: KKEY };

  // 1) 네트워크 오류 메시지에 URL(키 포함)이 들어간 경우
  const root = await mkRoot();
  const netErr = async (url) => { throw new TypeError(`fetch failed ${url}`); };
  const e1 = await run({ ...baseOpts(root, netErr, { env, log }) }).catch((e) => e);
  // 2) HTTP 500 응답 본문에 키가 들어간 경우
  const e2 = await run({ ...baseOpts(root, async () => resp(500, `error for key ${KEY}`), { env, log }) }).catch((e) => e);
  // 3) 서울 API 오류 MESSAGE 에 키가 들어간 경우
  const e3 = await run({ ...baseOpts(root, async () => resp(200, { RESULT: { CODE: 'INFO-100', MESSAGE: `invalid key ${KEY} http://openapi.seoul.go.kr:8088/${KEY}/json` } }), { env, log }) }).catch((e) => e);
  // 4) Kakao 오류(본문·헤더에 키)
  const bad = row({ LA: '0', LO: '0' });
  const kakaoErr = async (url, init) => resp(500, `boom ${init.headers.Authorization}`);
  const ok = await run(baseOpts(root, combo(seoulMock([bad, row()]), kakaoErr), { env, log }));
  assert.equal(ok.output.stats.unresolved, 1);

  for (const e of [e1, e2, e3]) {
    assert.ok(e instanceof ChildcareError);
    for (const s of [e.message, e.stack]) {
      assert.ok(!s.includes(KEY), s);
      assert.ok(!s.includes(KKEY), s);
    }
  }
  assert.ok(/INFO-100/.test(e3.message));
  const all = logs.join('\n');
  assert.ok(logs.length > 0);
  assert.ok(!all.includes(KEY) && !all.includes(KKEY), all);
  assert.ok(!all.includes('openapi.seoul.go.kr:8088/' + KEY));
  for (const p of [outPath(root), cachePath(root)]) {
    const t = await fs.readFile(p, 'utf8');
    assert.ok(!t.includes(KEY) && !t.includes(KKEY));
  }
  assert.equal(maskSecrets(`http://openapi.seoul.go.kr:8088/${KEY}/json/x`, [KEY]), 'http://openapi.seoul.go.kr:8088/***/json/x');
  assert.equal(maskSecrets('http://openapi.seoul.go.kr:8088/OTHERKEY/json/x'), 'http://openapi.seoul.go.kr:8088/***/json/x');
});

test('SEOUL_OPEN_API_KEY 없으면 실패', async () => {
  const root = await mkRoot();
  await assert.rejects(run({ ...baseOpts(root, seoulMock([row()])), env: {} }), (e) => e.code === 'NO_KEY');
});
