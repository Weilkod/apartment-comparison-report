#!/usr/bin/env node
// 화면 점수(report.js #seoul sdScore) vs 서버 점수(scripts/seoul_score.mjs) 차이 진단. 코드는 읽기만 한다.
//
// 사용:
//   node scripts/diag/score-diff.mjs <data.json 경로> [--repo <저장소 루트>] [--year 2026] [--json <결과 JSON 저장 경로>]
//   --repo 기본값 = 이 파일 기준 ../..  (저장소에 넣으면 인자 없이 report.js·scripts/seoul_score.mjs를 찾음)
//   --year 기본값 = data.json seoul.meta.generatedAt의 연도(화면은 브라우저 시계, 서버는 실행일 KST 연도를 씀)
//
// 의존성 0 (Node 18+ 내장 모듈만). 네트워크 호출 없음.
//
// report.js를 읽는 방식(브라우저 코드라 그대로 import 불가):
//   report.js 원문에서 아래 3구간을 '표지 문자열'로 잘라 new Function 안에서 실행한다(줄 번호가 아니라 표지 기준이라 줄이 밀려도 동작).
//   ① '/* v6 L-prefs: 내 조건 공통 상태' ~ 'ready:true};\n})();'  → window.PREFS (기본값 DEF, money, 프리셋)
//   ② '/* v6 L-trust 공용' ~ 'window.COMMUTE={...};\n})();'       → window.TS (기준가 TS.P), window.COMMUTE (네이버 실측 통근)
//   ③ '/* v4: 서울 후보 단지 (#seoul)' 뒤 'const SD_ORDER' ~ '/* v5-B: 다른 섹션' 직전 → sdMoney, sdPickSize, sdScore, sdPass
//   window/document/localStorage/location/CustomEvent는 최소 스텁. 표지를 못 찾으면 즉시 오류로 멈춘다(조용히 다른 코드를 재지 않게).
//
// 화면 쪽 입력 재현(report.js의 실제 호출 경로를 따름):
//   #seoul render(): sdScore(it, {...money(), minArea: S.f.minArea, pr: [PREFS.pMin, PREFS.pMax]})
//     money()의 w = [data-weight] 입력값(브리지가 PREFS.w로 맞춤), year = 브라우저 연도. cash/ltv/reserve/tol은 o에 들어가지만
//     sdMoney가 PREFS.money(P)를 부르므로 실제로는 PREFS 상태가 쓰인다.
//   sdPass(): {minHh, schoolMax, stationMax, vlMax, commuteMax, estSlack:15, groups:[1,2]} = PREFS 값(브리지가 S.f 버튼을 맞춤). 구 선택은 미적용.
// 서버 쪽 입력 재현(update_data.mjs 278~285줄):
//   o = {...SD_DEFAULTS.money, year, commuteOf: nvMax}, 필터 = SD_DEFAULTS.filter, nvMax = commute_naver.json(여기서는 data.json seoul.naver) 두 목적지 중 먼 쪽.
//   '서버(고정)' = 실제 서버처럼 시나리오와 무관하게 SD_DEFAULTS로 계산(meta.defaultPass가 이것)
//   '서버(같은 입력)' = 시나리오의 cash/ltv/reserve/tol/w/minArea/필터를 seoul_score.mjs에 그대로 넘김(식 자체가 같은지 확인용)
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { reportSource } from '../report-modules.mjs';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const dataPath = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
if (!dataPath) { console.error('사용: node scripts/diag/score-diff.mjs <data.json> [--repo <루트>] [--year YYYY] [--json out.json]'); process.exit(2); }
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(opt('--repo', path.join(here, '..', '..')));
const jsonOut = opt('--json', null);

const DATA = JSON.parse(await readFile(dataPath, 'utf8'));
const SEOUL = DATA.seoul;
const ITEMS = SEOUL.candidates.items;
const YEAR = +(opt('--year', '') || String(SEOUL.meta.generatedAt || new Date().toISOString()).slice(0, 4));

// ---------- 서버 구현 ----------
const server = await import(pathToFileURL(path.join(repo, 'scripts', 'seoul_score.mjs')).href);
const NV = SEOUL.naver || { items: {} };
const nvMax = it => { const n = NV.items?.[it.id], ok = l => l && l.min != null && !l.limited && !l.excluded; return n && ok(n.ttuk) && ok(n.bong) ? Math.max(n.ttuk.min, n.bong.min) : null; }; // update_data.mjs 280줄 사본

// ---------- 화면 구현(report.js에서 잘라 실행) ----------
// M-24: report.js는 js/ 모듈로 나뉨. 로드 순서대로 이어 붙인 글(= 예전 report.js와 같은 글자)을 읽는다. 모듈 목록이 없는 예전 커밋은 report.js.
const SRC = reportSource(repo).text;
function cut(startMark, endMark, { from = 0, includeEnd = true } = {}) {
  const a = SRC.indexOf(startMark, from); if (a < 0) throw new Error('report.js 표지 없음: ' + startMark);
  const b = SRC.indexOf(endMark, a); if (b < 0) throw new Error('report.js 끝 표지 없음: ' + endMark);
  return SRC.slice(a, includeEnd ? b + endMark.length : b);
}
const PREFS_SRC = cut('/* v6 L-prefs: 내 조건 공통 상태', 'ready:true};\n})();');
const trustStart = SRC.indexOf('/* v6 L-trust 공용'); if (trustStart < 0) throw new Error('report.js 표지 없음: /* v6 L-trust 공용');
const commuteAt = SRC.indexOf('window.COMMUTE={', trustStart); if (commuteAt < 0) throw new Error('report.js 표지 없음: window.COMMUTE={');
const TRUST_FULL = SRC.slice(trustStart, SRC.indexOf('})();', commuteAt) + 5);
const seoulStart = SRC.indexOf('/* v4: 서울 후보 단지 (#seoul)'); if (seoulStart < 0) throw new Error('report.js #seoul 표지 없음');
const SD_SRC = cut('const SD_ORDER', '/* v5-B: 다른 섹션', { from: seoulStart, includeEnd: false });

function makeScreen() {
  const store = new Map();
  const win = { SEOUL_DATA: SEOUL };
  const stubs = {
    window: win,
    document: { dispatchEvent() {}, getElementById: () => null, querySelectorAll: () => [] },
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    location: { search: '', href: 'http://localhost/', hash: '' },
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } }
  };
  const body = PREFS_SRC + '\nvar PREFS = window.PREFS;\n' + TRUST_FULL + '\n' + SD_SRC +
    '\nreturn { PREFS: window.PREFS, TS: window.TS, COMMUTE: window.COMMUTE, sdScore, sdPass, sdMoney, sdPickSize };';
  const fn = new Function(...Object.keys(stubs), body);
  return fn(...Object.values(stubs));
}
const SCR = makeScreen();

// ---------- 시나리오 ----------
// patch = PREFS.set에 넘길 값(화면). 서버(같은 입력)는 seoul_score.mjs가 받을 수 있는 값만 옮긴다.
const SCEN = [
  { id: 'S0', name: '기본값(PREFS DEFAULTS = 보유 6억·예비 0.3억·LTV 40%·허용 0.5억·가중치 30/25/20/15/10·가격 범위 1~100억)', patch: {} },
  { id: 'S1', name: '보유자금 12억(나머지 기본)', patch: { cash: 12 } },
  { id: 'S2', name: '통근 중시 프리셋(10/25/15/40/10)·보유 6억', patch: { preset: 'commute' } },
  { id: 'S3', name: '투자 프리셋(50/15/15/15/5)·보유 12억·84㎡ 이상', patch: { preset: 'invest', cash: 12, minArea: 84 } },
  { id: 'S4', name: '기준가 = 최근 실거래(basis recent, 1~3층 포함)', patch: { basis: 'recent' } },
  { id: 'S5', name: '가격 범위 9~12억(화면 메뉴)', patch: { pMin: 9, pMax: 12 } },
  { id: 'S6', name: '생애최초(firstHome, LTV 70%·한도 6억)', patch: { firstHome: true } },
  { id: 'S7', name: '기본값, 단 화면을 다음 해(연도+1)에 열었을 때(12월 데이터를 1월에 보는 경우)', patch: {}, screenYear: 1 }
];

const fx = v => (v == null ? null : Math.round(v * 1000) / 1000);
const bucket = d => d == null ? 'one-null' : d < 1e-9 ? '0' : d <= 0.1 ? '<=0.1' : d <= 1 ? '<=1' : d <= 5 ? '<=5' : '>5';
const BUCKETS = ['0', '<=0.1', '<=1', '<=5', '>5', 'one-null', 'both-null'];
const S5N = ['미래가치', '육아·학군', '가격·대출', '교통·통근', '생활·주차'];

function cause(a, b, sameW) {
  if (!a || !b) return a ? '서버 점수 없음(고를 면적대 없음)' : '화면 점수 없음(고를 면적대 없음)';
  const c = [];
  if (a.size.b !== b.size.b) c.push(`면적대 다름(화면 ${a.size.b}/서버 ${b.size.b})`);
  else if (Math.abs(a.size.P - b.size.P) > 1e-9) c.push(`기준가 다름(${fx(a.size.P)}억/${fx(b.size.P)}억)`);
  if (Math.abs(a.size.margin - b.size.margin) > 1e-9) c.push(`잔여/부족 다름(${fx(a.size.margin)}/${fx(b.size.margin)}억)`);
  if (a.commute !== b.commute) c.push(`통근 다름(${a.commute}/${b.commute}분)`);
  if (!sameW) c.push('가중치 다름');
  const d = a.s5.map((v, i) => [i, (v ?? 0) - (b.s5[i] ?? 0)]).filter(([, x]) => Math.abs(x) > 1e-9);
  if (d.length) c.push('항목차 ' + d.map(([i, x]) => S5N[i] + (x > 0 ? '+' : '') + x.toFixed(2)).join(', '));
  return c.join(' · ') || '없음';
}

function compare(rowsA, rowsB, fa, fb, wSame) {
  const dist = Object.fromEntries(BUCKETS.map(k => [k, 0]));
  let disp = 0, passDiff = 0, passA = 0, passB = 0, scoredA = 0, scoredB = 0, sizeDiff = 0, grpDiff = 0;
  const diffs = [];
  ITEMS.forEach((it, i) => {
    const a = rowsA[i], b = rowsB[i];
    if (a) scoredA++; if (b) scoredB++;
    let d = null;
    if (a && b) { d = Math.abs(a.score - b.score); if (a.score.toFixed(1) !== b.score.toFixed(1)) disp++; if (a.size.b !== b.size.b) sizeDiff++; if (a.size.grp !== b.size.grp) grpDiff++; }
    dist[a || b ? bucket(d) : 'both-null']++;
    const pa = a ? SCR.sdPass(it, a, fa) : false, pb = b ? server.sdPass(it, b, fb) : false;
    if (pa) passA++; if (pb) passB++; if (pa !== pb) passDiff++;
    if (a || b) diffs.push({ it, a, b, d: d ?? Infinity, pa, pb });
  });
  const both = diffs.filter(x => x.a && x.b && x.d > 1e-9).sort((x, y) => y.d - x.d).slice(0, 10);
  const top10 = (both.length ? both : diffs.filter(x => x.d > 1e-9).sort((x, y) => y.d - x.d).slice(0, 10)).map(x => ({
    nm: x.it.nm, gu: x.it.gu, sizeA: x.a ? x.a.size.b : null, sizeB: x.b ? x.b.size.b : null,
    areaA: x.a?.size?.recent?.ar ?? null, scoreA: x.a ? fx(x.a.score) : null, scoreB: x.b ? fx(x.b.score) : null,
    passA: x.pa, passB: x.pb, cause: cause(x.a, x.b, wSame)
  }));
  const rank = (rows, f, impl) => ITEMS.map((it, i) => ({ id: it.id, r: rows[i], it })).filter(x => x.r && impl.sdPass(x.it, x.r, f)).sort((p, q) => q.r.score - p.r.score).slice(0, 20).map(x => x.id);
  const ta = rank(rowsA, fa, SCR), tb = rank(rowsB, fb, server);
  const overlap = ta.filter(id => tb.includes(id)).length;
  const sameOrder = ta.length === tb.length && ta.every((id, k) => id === tb[k]);
  // 순위 상위 20 겹침(필터 무시, 점수만)
  const rankAll = rows => ITEMS.map((it, i) => ({ id: it.id, r: rows[i] })).filter(x => x.r).sort((p, q) => q.r.score - p.r.score).slice(0, 20).map(x => x.id);
  const ua = rankAll(rowsA), ub = rankAll(rowsB);
  return { scoredA, scoredB, dist, dispDiff: disp, sizeDiff, grpDiff, passA, passB, passDiff, top20Overlap: overlap, top20SameOrder: sameOrder, top20OverlapNoFilter: ua.filter(id => ub.includes(id)).length, top10 };
}

const results = [];
for (const sc of SCEN) {
  SCR.PREFS.reset(); SCR.COMMUTE.reset();
  const p = SCR.PREFS.set(sc.patch, 'diag');
  // 화면 #seoul render() 경로
  const oA = { cash: p.cash, ltv: p.ltv, reserve: p.reserve, tol: p.tol, w: p.w.slice(), minTrades: 2, year: YEAR + (sc.screenYear || 0), minArea: p.minArea, pr: [p.pMin, p.pMax] };
  const fA = { minHh: p.minHh, schoolMax: p.schoolMax, stationMax: p.stationMax, vlMax: p.vlMax, commuteMax: p.commuteMax, estSlack: 15, groups: [1, 2] };
  const rowsA = ITEMS.map(it => SCR.sdScore(it, oA));
  // 화면 다른 섹션(비교표·매수 평가 autoScore) 경로: pr 없이, minArea 59 고정 → sdPickSize가 가격 범위 안 → 없으면 inRange 전체로 대체
  const rowsA2 = ITEMS.map(it => SCR.sdScore(it, { ...oA, pr: undefined, minArea: 59 }));
  // 서버(고정) = update_data.mjs 그대로
  const oF = { ...server.SD_DEFAULTS.money, year: YEAR, commuteOf: nvMax };
  const rowsF = ITEMS.map(it => server.sdScore(it, oF));
  // 서버(같은 입력)
  const oS = { ...server.SD_DEFAULTS.money, cash: p.cash, ltv: p.ltv, reserve: p.reserve, tol: p.tol, w: p.w.slice(), minArea: p.minArea, year: YEAR, commuteOf: nvMax };
  const fS = { ...server.SD_DEFAULTS.filter, minHh: p.minHh, schoolMax: p.schoolMax, stationMax: p.stationMax, vlMax: p.vlMax, commuteMax: p.commuteMax };
  const rowsS = ITEMS.map(it => server.sdScore(it, oS));
  const wDef = JSON.stringify(p.w) === JSON.stringify(server.SD_DEFAULTS.money.w);
  const vs = {
    fixed: compare(rowsA, rowsF, fA, server.SD_DEFAULTS.filter, wDef),
    same: compare(rowsA, rowsS, fA, fS, true),
    otherSections: compare(rowsA2, rowsA, fA, fA, true) // 같은 화면 안에서 autoScore 경로 vs #seoul 경로
  };
  const verified = rowsA.filter(r => r && r.verified).length;
  const over15 = rowsA.filter(r => r && r.size.P > 15).length; // 고른 면적대 기준가 15억 초과(firstHome이면 구간 한도 4/2억 대신 6억이 적용되는 대상)
  results.push({ id: sc.id, name: sc.name, prefs: { cash: p.cash, reserve: p.reserve, ltv: p.ltv, tol: p.tol, w: p.w, minArea: p.minArea, basis: p.basis, low: p.low, firstHome: p.firstHome, pMin: p.pMin, pMax: p.pMax }, screenYear: oA.year, screenVerified: verified, pickedOver15: over15, vs });
}

// 통근 입력 자체 비교: 화면 COMMUTE.get vs 서버 nvMax(둘 다 data.json seoul.naver)
SCR.COMMUTE.reset();
const cmCheck = { naverBoth: 0, estBoth: 0, mismatch: 0 };
for (const it of ITEMS) { const c = SCR.COMMUTE.get(it), n = nvMax(it); const a = c && c.src !== 'est' ? c.min : null; if (a !== n) cmCheck.mismatch++; else if (a == null) cmCheck.estBoth++; else cmCheck.naverBoth++; }

// ---------- 출력 ----------
const meta = SEOUL.meta;
console.log(`data.json: 후보 ${ITEMS.length}개 · 후보 생성 ${meta.generatedAtKST} · 네이버 통근 조회 ${NV.generatedAt} · 측정 단지 ${Object.keys(NV.items || {}).length}개 · 연도 ${YEAR}`);
console.log(`meta.defaultPass(서버 기록) = ${JSON.stringify(meta.defaultPass)}`);
console.log(`통근 입력 비교(화면 COMMUTE.get vs 서버 nvMax): 네이버 일치 ${cmCheck.naverBoth} · 둘 다 추정 ${cmCheck.estBoth} · 불일치 ${cmCheck.mismatch}`);
for (const r of results) {
  console.log(`\n=== ${r.id} ${r.name} (화면 연도 ${r.screenYear}, 화면 네이버 통근 ${r.screenVerified}, 고른 면적대 15억 초과 ${r.pickedOver15})`);
  for (const [k, lab] of [['fixed', '화면 vs 서버(고정 SD_DEFAULTS)'], ['same', '화면 vs 서버(같은 입력)'], ['otherSections', '화면 다른 섹션(autoScore) vs #seoul']]) {
    const v = r.vs[k];
    console.log(`  [${lab}] 점수 있음 ${v.scoredA}/${v.scoredB} · 차이 분포 ${JSON.stringify(v.dist)} · 소수1자리 표시 다름 ${v.dispDiff} · 면적대 다름 ${v.sizeDiff} · 자금그룹 다름 ${v.grpDiff} · 통과 ${v.passA}/${v.passB} · 통과 여부 다름 ${v.passDiff} · 상위20 겹침 ${v.top20Overlap}${v.top20SameOrder ? '(순서 동일)' : ''} · 필터 무시 상위20 겹침 ${v.top20OverlapNoFilter}`);
    v.top10.forEach((t, i) => console.log(`    ${i + 1}. ${t.nm}(${t.gu}) ${t.sizeA}/${t.sizeB} ${t.scoreA}/${t.scoreB} 통과 ${t.passA ? 'O' : 'X'}/${t.passB ? 'O' : 'X'} - ${t.cause}`));
  }
}
if (jsonOut) { await writeFile(jsonOut, JSON.stringify({ year: YEAR, items: ITEMS.length, meta: { generatedAtKST: meta.generatedAtKST, defaultPass: meta.defaultPass, naverGeneratedAt: NV.generatedAt }, commuteCheck: cmCheck, results }, null, 1)); console.log('\nJSON 저장: ' + jsonOut); }
