#!/usr/bin/env node
// M-03 UX 기준선 측정(A7). 계측(GA4·Clarity) 설치 전 운영 사이트 상태를 같은 방법으로 다시 잴 수 있게 한다.
// 사용: npm i --no-save playwright@1.49.1 && npx playwright install chromium && node scripts/ux-baseline.mjs [--url <주소>] [--out tests/baseline/run-<YYYY-MM-DD>.json] [--psi <psi.json>]
// - 브라우저 측정: data.json 전송량·시간, DOM·세로 길이, 첫 화면 조작요소 수, 과업 재현(클릭 수·스크롤 거리), axe 위반 수
// - PSI(Lighthouse) 값은 키 없는 API 할당량 문제로 웹(pagespeed.web.dev)에서 3회 측정한 값을 --psi JSON으로 받아 중앙값만 계산한다.
// - 데이터 파일(data.json, data/**)은 읽거나 쓰지 않는다. 네트워크로 받은 전송량만 잰다.
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const URL_ = arg('--url', 'https://weilkod.github.io/apartment-comparison-report/');
// 기본 출력은 실행 날짜(KST)별 새 파일 tests/baseline/run-<YYYY-MM-DD>.json.
// baseline.json은 2026-12-13 수동 측정 원자료, 덮어쓰지 않음
const RUN_DATE = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const OUT = arg('--out', `tests/baseline/run-${RUN_DATE}.json`);
const PSI = arg('--psi', null);
const AXE_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
const VIEWPORTS = [{ name: 'pc1280', width: 1280, height: 800 }, { name: 'pc1213', width: 1213, height: 800 }, { name: 'mobile390', width: 390, height: 844, isMobile: true }];
const SECTIONS = ['prefs', 'seoul', 'explore', 'summary', 'matrixSec', 'nvMap', 'recommend', 'price', 'map', 'life', 'projects', 'upgrade', 'evaluate'];

export const median = xs => { const a = xs.filter(Number.isFinite).sort((x, y) => x - y); if (!a.length) return null; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };

async function measure(browser, vp) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.isMobile });
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(URL_, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(2500);
  const base = await page.evaluate((ids) => {
    const r = performance.getEntriesByType('resource').find(x => /\/data\.json/.test(x.name));
    const vis = e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && !e.disabled; };
    const ctl = [...document.querySelectorAll('a[href],button,input,select,textarea,[role=button],summary')].filter(vis);
    const fold = ctl.filter(e => { const b = e.getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0 && b.left < innerWidth; });
    const top = {}; for (const id of ids) { const e = document.getElementById(id); if (e) top[id] = Math.round(e.getBoundingClientRect().top + scrollY); }
    return {
      dataJson: r ? { transferKB: Math.round(r.transferSize / 1024), decodedKB: Math.round(r.decodedBodySize / 1024), durationMs: Math.round(r.duration), startMs: Math.round(r.startTime) } : null,
      dom: document.getElementsByTagName('*').length, height: document.documentElement.scrollHeight,
      h2: document.querySelectorAll('h2').length, tables: document.querySelectorAll('table').length,
      buttons: document.querySelectorAll('button').length, inputs: document.querySelectorAll('input,select,textarea').length,
      foldControls: fold.length, sectionTop: top,
      naverMapsAtLoad: !!(window.naver && window.naver.maps),
    };
  }, SECTIONS);
  // 과업 재현(클릭 수·스크롤 거리). 기준: 첫 화면(스크롤 0)에서 시작, 목차 링크 대신 직접 스크롤한 거리
  const tasks = {};
  tasks.T1_condition = { clicks: 1, typing: true, scrollPx: base.sectionTop.prefs ?? null, note: '보유자금 입력칸 클릭 후 입력(자동 반영)' };
  tasks.T2_candidates = { clicks: 0, scrollPx: base.sectionTop.seoul ?? null, note: '#seoul 후보 목록까지 스크롤(목차 사용 시 1클릭)' };
  const add = page.locator('#seoul button', { hasText: '비교 담기' });
  const before = await page.evaluate(() => new URL(location.href).searchParams.get('c')?.split(',').length || 0);
  const ys = [];
  let clicks = 0;
  for (let i = before; i < 6; i++) { const b = add.nth(0); if (!(await b.count())) break; ys.push(await b.evaluate(e => Math.round(e.getBoundingClientRect().top + scrollY))); await b.click(); clicks++; }
  const after = await page.evaluate(() => new URL(location.href).searchParams.get('c')?.split(',').length || 0);
  tasks.T3_compare6 = { clicks: clicks + 1, scrollPx: Math.max(0, ...ys), startCount: before, endCount: after, note: "'비교 담기' 클릭 + '비교표' 이동 1클릭" };
  tasks.T4_share = { clicks: 1, scrollPx: base.sectionTop.prefs ?? null, note: "'조건 링크 복사' 버튼" };
  tasks.T5_zero = { clicks: null, scrollPx: null, note: '0건 상태 재현 경로 미정(M-01 과업 정의 후 확정)' };
  // axe
  let axe = null;
  try {
    await page.addScriptTag({ url: AXE_CDN });
    await page.evaluate(() => scrollTo(0, 0));
    axe = await page.evaluate(async () => { const r = await window.axe.run(document, { resultTypes: ['violations'] }); return { rules: r.violations.length, nodes: r.violations.reduce((a, v) => a + v.nodes.length, 0), byRule: Object.fromEntries(r.violations.map(v => [`${v.id}(${v.impact})`, v.nodes.length])) }; });
  } catch (e) { axe = { error: String(e.message || e).slice(0, 200) }; }
  await ctx.close();
  return { viewport: vp, wallMs: Date.now() - t0, ...base, tasks, axe };
}

async function main() {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const out = { measuredAt: new Date().toISOString(), url: URL_, tool: 'scripts/ux-baseline.mjs', viewports: {} };
  for (const vp of VIEWPORTS) out.viewports[vp.name] = await measure(browser, vp);
  await browser.close();
  if (PSI) {
    const runs = JSON.parse(readFileSync(PSI, 'utf8'));
    const pick = (ff, k) => median(runs.map(r => r[ff]?.[k]));
    out.psi = { runs, median: Object.fromEntries(['mobile', 'desktop'].map(ff => [ff, Object.fromEntries(['perf', 'a11y', 'fcp', 'lcp', 'tbt', 'cls', 'si'].map(k => [k, pick(ff, k)]))])) };
  }
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
  console.log(`saved ${OUT}`);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('ux-baseline.mjs')) main().catch(e => { console.error(e); process.exit(1); });
