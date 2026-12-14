#!/usr/bin/env node
// 에이전트·사람 공용 사전 검사. `npm run check` 로 실행한다. 의존성 없음(Node 22+).
//
//   node scripts/agent-check.mjs            단계별 PASS/FAIL/WARN/SKIP 요약, FAIL이 하나라도 있으면 exit 1
//   node scripts/agent-check.mjs --strict   WARN(문서 경로·codemap)도 FAIL로 본다
//
// 단계
//   a 문법: report-loader.js, 화면 모듈 js/*.js(report-loader.js REPORT_MODULES 목록, M-24), market-stats.js, 루트 *.mjs, scripts/**/*.mjs 를 node --check.
//     로더 목록에 없는 js/ 파일이나 목록에만 있고 없는 파일은 FAIL
//   b 테스트: scripts/*.test.mjs 전부 node --test (파일별 통과·실패 수, 데이터 파일 없음(ENOENT) 원인 구분)
//   c 작은 JSON 파싱: data/seoul/config.json 등
//   d AGENTS.md: 존재, 150줄 이하, 32KiB 이하
//   e 문서 속 백틱 경로 실재 여부(AGENTS.md, ARCHITECTURE.md, docs/status/*.md). 줄에 <!-- path-check: ignore --> 가 있으면 그 줄은 건너뜀
//   f 금지 경로 변경: BASE_REF(없으면 origin/dev, 그다음 origin/main)...HEAD 와 작업 트리 변경 중 생성물·캐시·archive
//   g codemap 최신 여부: gen-codemap 결과와 docs/generated/codemap.md 비교(다르면 WARN)
//
// 환경변수
//   BASE_REF                 f 단계 기준 ref(예: origin/dev). CI의 PR에서는 origin/<base 브랜치>
//   AGENT_CHECK_NODE_FLAGS   자식 node 프로세스 앞에 붙일 플래그(공백 구분). 특수 환경용,
//                            예: "--preserve-symlinks --preserve-symlinks-main --test-isolation=none"
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync, realpathSync } from 'node:fs';
import { join, resolve, dirname, relative, extname, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { reportModules, moduleFilesOnDisk } from './report-modules.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NODE = process.execPath;
const NODE_FLAGS = (process.env.AGENT_CHECK_NODE_FLAGS || '').split(/\s+/).filter(Boolean);
const toPosix = p => p.replace(/\\/g, '/');

// ---------- 공용 규칙(훅 scripts/hooks/post-edit.mjs 도 사용) ----------
// data/seoul 안에서 사람이 관리하는 입력 파일(생성물 아님). AGENTS.md 4-3 예외와 같게 유지한다.
export const SEOUL_INPUTS = new Set(['config.json', 'manual_bld.json', 'commute_naver.json']);

// 저장소 기준 상대경로(posix)가 금지 경로면 이유 문자열, 아니면 null
export function forbiddenReason(rel) {
  const p = toPosix(String(rel)).replace(/^\.\//, '');
  if (p === 'data.json') return 'data.json 은 publish-pages 워크플로가 만드는 배포 묶음';
  if (/^data\/seoul\/cache_/.test(p)) return 'data/seoul/cache_* 는 수집 스크립트 캐시';
  if (p.startsWith('data/seoul/market-daily/')) return 'data/seoul/market-daily/ 는 시장 일별 캐시';
  if (/^data\/seoul\/[^/]+\.json$/.test(p) && !SEOUL_INPUTS.has(p.slice('data/seoul/'.length))) return 'data/seoul 의 생성 json(수집 워크플로가 매일 커밋)';
  if (p.startsWith('data/projects/')) return 'data/projects/ 는 정비구역 워크플로 생성물';
  if (p.startsWith('archive/')) return 'archive/ 는 보관용 예전 판';
  return null;
}

// ---------- 문서 경로 추출 ----------
const PATH_EXT = new Set(['js', 'mjs', 'cjs', 'json', 'md', 'html', 'css', 'yml', 'yaml', 'txt', 'geojson', 'svg', 'png', 'jpg', 'ico', 'csv', 'sh', 'ps1', 'toml', 'xml', 'webmanifest']);
export const IGNORE_MARK = /<!--\s*path-check:\s*ignore\s*-->/;

// 마크다운 본문에서 검사할 백틱 경로를 [{line, token, path}] 로 돌려준다
export function extractDocPaths(md) {
  const out = [];
  let fence = false;
  md.split(/\r?\n/).forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; return; }
    if (fence || IGNORE_MARK.test(line)) return;
    for (const m of line.matchAll(/`([^`\n]+)`/g)) {
      const token = m[1].trim();
      const path = docPathOf(token);
      if (path) out.push({ line: i + 1, token, path });
    }
  });
  return out;
}

export function docPathOf(token) {
  let t = token.trim();
  if (!t || /\s/.test(t)) return null;                       // 명령·문장
  if (/:\/\/|^https?:|^mailto:/i.test(t)) return null;          // URL
  if (/[*?[\]{}<>$~=()'",;|!@^]/.test(t)) return null;          // glob·placeholder·코드
  if (t.startsWith('-')) return null;                           // 옵션
  t = t.replace(/#.*$/, '').replace(/:\d+(-\d+)?$/, '').replace(/^\.\//, '').replace(/^\//, '');
  if (!t || t === '.' || t === '..') return null;
  if (t.endsWith('/')) return t;
  const base = t.split('/').pop();
  const dot = base.lastIndexOf('.');
  // `.mjs`(확장자 표기)·`.seoul`(속성 표기)은 건너뛰고, `.gitattributes`·`.claude/settings.json` 같은 설정 파일만 검사
  if (dot === 0) return t.includes('/') || /^\.(git\w*|claude|gemini\w*|aider\w*|cursor\w*|github|editorconfig|nvmrc|npmrc)$/.test(base) ? t : null;
  if (dot > 0 && PATH_EXT.has(base.slice(dot + 1).toLowerCase())) return t;
  return null;
}

// ---------- 실행 도우미 ----------
function run(cmd, args, opt = {}) {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true, ...opt });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || ''), stdout: r.stdout || '', error: r.error, signal: r.signal };
}
function walk(dir, filter, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, filter, acc);
    else if (filter(p)) acc.push(p);
  }
  return acc;
}
const rel = p => toPosix(relative(ROOT, p));
const firstLines = (s, n = 6) => s.split(/\r?\n/).filter(l => l.trim()).slice(0, n);

let PKG_TYPE = 'commonjs';
try { PKG_TYPE = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).type === 'module' ? 'module' : 'commonjs'; } catch {}

// node --check 를 표준 입력으로 실행한다(파일 경로 해석이 막힌 환경에서도 같은 결과).
// .mjs 는 module, .cjs 는 commonjs, .js 는 package.json type 을 따른다.
export function syntaxCheck(absPath) {
  const ext = extname(absPath).toLowerCase();
  const type = ext === '.mjs' ? 'module' : ext === '.cjs' ? 'commonjs' : PKG_TYPE;
  const src = readFileSync(absPath, 'utf8').replace(/^#!.*/, '');
  const r = spawnSync(NODE, [...NODE_FLAGS, '--check', `--input-type=${type}`], { input: src, encoding: 'utf8', windowsHide: true, timeout: 60000 });
  if (r.error) return { ok: false, msg: String(r.error.message) };
  const msg = (r.stderr || '').replace(/\[stdin\]/g, toPosix(absPath));
  return { ok: r.status === 0, msg: firstLines(msg, 5).join('\n') };
}

// ---------- 단계 ----------
export const results = [];
const add = (id, name, status, summary, details = []) => results.push({ id, name, status, summary, details });

function stepSyntax() {
  const mods = reportModules(ROOT); // M-24: 예전 report.js = js/ 모듈(로드 순서는 report-loader.js 목록)
  const browser = ['report-loader.js', ...mods, 'market-stats.js'];
  const files = browser.map(f => join(ROOT, f)).filter(existsSync);
  const missing = browser.filter(f => !existsSync(join(ROOT, f)));
  if (!mods.length) missing.push('report-loader.js REPORT_MODULES 목록(화면 모듈)');
  const unlisted = moduleFilesOnDisk(ROOT).filter(f => !mods.includes(f));
  for (const e of readdirSync(ROOT)) if (e.endsWith('.mjs')) files.push(join(ROOT, e));
  files.push(...walk(join(ROOT, 'scripts'), p => p.endsWith('.mjs')).sort());
  const bad = [];
  for (const f of files) { const r = syntaxCheck(f); if (!r.ok) bad.push(`${rel(f)}\n      ${r.msg.split('\n').join('\n      ')}`); }
  const details = [...missing.map(f => `없음: ${f}`), ...unlisted.map(f => `로더 목록에 없음: ${f}`), ...bad];
  add('a', '문법(node --check)', bad.length || missing.length || unlisted.length ? 'FAIL' : 'PASS', `${files.length}개 파일(화면 모듈 ${mods.length}), 오류 ${bad.length}, 없음 ${missing.length}, 목록 밖 ${unlisted.length}`, details);
}

function parseTap(out) {
  const n = k => { const m = out.match(new RegExp(`^# ${k} (\\d+)`, 'm')); return m ? +m[1] : 0; };
  const failed = [...out.matchAll(/^\s*not ok \d+ - (.+)$/gm)].map(m => m[1].trim());
  return { tests: n('tests'), pass: n('pass'), fail: n('fail'), cancelled: n('cancelled'), skipped: n('skipped'), todo: n('todo'), failed };
}

function stepTests() {
  const dir = join(ROOT, 'scripts');
  const files = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.test.mjs')).sort() : [];
  if (!files.length) return add('b', '테스트(node --test)', 'FAIL', 'scripts/*.test.mjs 없음');
  const tot = { tests: 0, pass: 0, fail: 0, cancelled: 0, skipped: 0 };
  const details = [];
  let anyFail = false;
  for (const f of files) {
    const r = run(NODE, [...NODE_FLAGS, '--test', '--test-reporter=tap', `scripts/${f}`], { timeout: 300000 });
    const t = parseTap(r.out);
    for (const k of Object.keys(tot)) tot[k] += t[k];
    const crashed = r.code !== 0 && t.fail === 0 && t.cancelled === 0;
    const timedOut = r.error && /ETIMEDOUT/.test(String(r.error.code || r.error.message));
    const bad = r.code !== 0 || t.fail > 0 || t.cancelled > 0;
    if (bad) anyFail = true;
    let line = `${bad ? 'FAIL' : 'ok  '} ${f}: tests ${t.tests}, pass ${t.pass}, fail ${t.fail}` + (t.cancelled ? `, cancelled ${t.cancelled}` : '') + (t.skipped ? `, skipped ${t.skipped}` : '');
    if (timedOut) line += ' (시간 초과 300초)';
    else if (crashed) line += ` (종료 코드 ${r.code}, 테스트 결과 없이 끝남)`;
    details.push(line);
    if (bad) {
      // 원인 구분: 없는 파일(ENOENT)이 데이터 경로면 '데이터 파일 없음', 그 밖은 코드·단언 실패
      const missing = [...new Set([...r.out.matchAll(/ENOENT[^'\n]*'([^']+)'/g)].map(m => m[1].replace(/\\+/g, '/')))]; // TAP 출력은 \ 를 \\ 로 이스케이프한다
      const dataMissing = missing.filter(p => /(^|\/)(data\.json|data\/|archive\/)/.test(p));
      if (dataMissing.length) details.push(`     원인: 데이터 파일 없음(저장소 사본에 큰 데이터가 없을 수 있음): ${dataMissing.slice(0, 5).join(', ')}`);
      else if (missing.length) details.push(`     원인: 파일 없음: ${missing.slice(0, 5).join(', ')}`);
      else details.push('     원인: 코드 또는 단언 실패');
      for (const name of t.failed.slice(0, 8)) details.push(`     not ok - ${name}`);
      if (crashed || timedOut) details.push(...firstLines(r.out, 8).map(l => '     | ' + l));
    }
  }
  add('b', '테스트(node --test)', anyFail ? 'FAIL' : 'PASS', `파일 ${files.length}개, tests ${tot.tests}, pass ${tot.pass}, fail ${tot.fail}` + (tot.cancelled ? `, cancelled ${tot.cancelled}` : '') + (tot.skipped ? `, skipped ${tot.skipped}` : ''), details);
}

function stepJson() {
  const required = ['data/seoul/config.json', 'data/seoul/meta.json', 'data/projects/meta.json', 'paseo.json', '.claude/settings.json', 'package.json'];
  const optional = ['.gemini/settings.json'];
  const details = [];
  let n = 0, fail = false;
  for (const f of [...required, ...optional]) {
    const p = join(ROOT, f);
    if (!existsSync(p)) { if (required.includes(f)) { fail = true; details.push(`없음: ${f}`); } continue; }
    n++;
    try { JSON.parse(readFileSync(p, 'utf8')); } catch (e) { fail = true; details.push(`${f}: ${e.message}`); }
  }
  add('c', 'JSON 파싱', fail ? 'FAIL' : 'PASS', `${n}개 파싱`, details);
}

function stepAgentsMd() {
  const p = join(ROOT, 'AGENTS.md');
  if (!existsSync(p)) return add('d', 'AGENTS.md 크기', 'FAIL', 'AGENTS.md 없음');
  const buf = readFileSync(p);
  const lines = buf.toString('utf8').replace(/\r?\n$/, '').split(/\r?\n/).length;
  const ok = lines <= 150 && buf.length <= 32 * 1024;
  add('d', 'AGENTS.md 크기', ok ? 'PASS' : 'FAIL', `${lines}줄(한도 150), ${buf.length}바이트(한도 32768)`);
}

function stepDocPaths() {
  const docs = ['AGENTS.md', 'ARCHITECTURE.md'];
  const st = join(ROOT, 'docs', 'status');
  if (existsSync(st)) docs.push(...readdirSync(st).filter(f => f.endsWith('.md')).sort().map(f => `docs/status/${f}`));
  const present = docs.filter(f => existsSync(join(ROOT, f)));
  if (!present.length) return add('e', '문서 속 경로', 'SKIP', '검사할 문서 없음');
  // 저장소 파일·폴더 목록(경로 끝부분 일치 허용: `candidates.json` -> data/seoul/candidates.json)
  const all = new Set();
  for (const f of walk(ROOT, () => true)) {
    const r = rel(f); all.add(r);
    const parts = r.split('/');
    for (let k = 1; k < parts.length; k++) all.add(parts.slice(0, k).join('/') + '/');
  }
  const list = [...all];
  const exists = p => all.has(p) || all.has(p.replace(/\/$/, '')) || list.some(x => x.endsWith('/' + p));
  const miss = [];
  let checked = 0;
  for (const f of present) {
    for (const r of extractDocPaths(readFileSync(join(ROOT, f), 'utf8'))) {
      checked++;
      if (!exists(r.path)) miss.push(`${f}:${r.line} \`${r.token}\``);
    }
  }
  add('e', '문서 속 경로', miss.length ? 'WARN' : 'PASS', `문서 ${present.length}개, 경로 ${checked}개 검사, 없음 ${miss.length}`, miss.length ? [...miss, '(계획 중이거나 일부러 적은 없는 경로는 그 줄 끝에 <!-- path-check: ignore --> 를 붙인다)'] : []);
}

function git(args, timeout = 30000) {
  return run('git', ['-c', 'core.quotepath=false', ...args], { timeout });
}

function stepForbidden() {
  const v = git(['--version'], 10000);
  if (v.error || v.code !== 0) return add('f', '금지 경로 변경', 'SKIP', `git 을 실행할 수 없음(${v.error ? v.error.code || v.error.message : '종료 코드 ' + v.code})`);
  const inside = git(['rev-parse', '--is-inside-work-tree'], 10000);
  if (inside.code !== 0 || inside.stdout.trim() !== 'true') return add('f', '금지 경로 변경', 'SKIP', 'git 저장소가 아님');
  const candidates = process.env.BASE_REF ? [process.env.BASE_REF] : ['origin/dev', 'origin/main'];
  const base = candidates.find(r => git(['rev-parse', '--verify', '--quiet', `${r}^{commit}`], 10000).code === 0);
  const changed = new Map();
  const note = (list, src) => list.split(/\r?\n/).map(s => s.trim()).filter(Boolean).forEach(p => { if (!changed.has(p)) changed.set(p, src); });
  let summary;
  if (base) {
    // 세 점 비교: 기준 브랜치가 그 뒤로 받은 봇 데이터 커밋은 빼고 이 브랜치가 바꾼 것만 본다
    let d = git(['diff', '--name-only', '--no-renames', `${base}...HEAD`]);
    let how = `${base}...HEAD`;
    if (d.code !== 0) { d = git(['diff', '--name-only', '--no-renames', base, 'HEAD']); how = `${base}..HEAD(공통 조상 없음)`; }
    if (d.code !== 0) return add('f', '금지 경로 변경', 'SKIP', `git diff 실패: ${firstLines(d.out, 1)[0] || ''}`);
    note(d.stdout, how);
    summary = `기준 ${how}`;
  } else {
    if (process.env.BASE_REF && process.env.CI) return add('f', '금지 경로 변경', 'FAIL', `BASE_REF=${process.env.BASE_REF} 를 찾을 수 없음(checkout fetch-depth 0 확인)`);
    summary = `기준 ref 없음(${candidates.join(', ')}), 작업 트리 변경만 검사`;
  }
  note(git(['diff', '--name-only', '--no-renames', 'HEAD']).stdout, '커밋 안 한 변경');
  note(git(['ls-files', '--others', '--exclude-standard']).stdout, '새 파일(추적 안 함)');
  const bad = [...changed].map(([p, src]) => [p, src, forbiddenReason(p)]).filter(x => x[2]);
  const details = bad.map(([p, src, why]) => `${p}  [${src}] ${why}`);
  const status = bad.length ? 'FAIL' : base ? 'PASS' : 'SKIP';
  add('f', '금지 경로 변경', status, `${summary}, 변경 파일 ${changed.size}개, 금지 ${bad.length}개`, bad.length ? [...details, '되돌리기: git checkout <기준> -- <경로> 또는 git restore. 생성물은 워크플로가 만든다.'] : []);
}

async function stepCodemap() {
  const gen = join(ROOT, 'scripts', 'gen-codemap.mjs');
  if (!existsSync(gen)) return add('g', 'codemap 최신', 'WARN', 'scripts/gen-codemap.mjs 없음');
  let md;
  try { md = (await import(pathToFileURL(gen).href)).buildCodemap(ROOT); }  // 파일을 쓰지 않고 메모리에서 생성
  catch (e) { return add('g', 'codemap 최신', 'WARN', `생성 실패: ${e.message}`); }
  const p = join(ROOT, 'docs', 'generated', 'codemap.md');
  if (!existsSync(p)) return add('g', 'codemap 최신', 'WARN', 'docs/generated/codemap.md 없음. npm run codemap 실행');
  const norm = s => s.replace(/\r\n/g, '\n');
  const same = norm(readFileSync(p, 'utf8')) === norm(md);
  add('g', 'codemap 최신', same ? 'PASS' : 'WARN', same ? '최신' : '코드와 다름. npm run codemap 으로 다시 만들어 함께 커밋');
}

// ---------- 메인 ----------
export const STEPS = { a: stepSyntax, b: stepTests, c: stepJson, d: stepAgentsMd, e: stepDocPaths, f: stepForbidden, g: stepCodemap };

async function main() {
  const strict = process.argv.includes('--strict');
  const t0 = Date.now();
  for (const [id, step] of Object.entries(STEPS)) {
    try { await step(); } catch (e) { add(id, step.name, 'FAIL', `검사 스크립트 오류: ${e.message}`); }
  }
  if (strict) for (const r of results) if (r.status === 'WARN') r.status = 'FAIL';
  console.log(`agent-check (${basename(ROOT)})${strict ? ' --strict' : ''}`);
  for (const r of results) {
    console.log(`[${r.id}] ${r.status.padEnd(4)} ${r.name}: ${r.summary}`);
    for (const d of r.details) console.log('       ' + d);
  }
  const c = s => results.filter(r => r.status === s).length;
  const failed = c('FAIL') > 0;
  console.log(`요약: PASS ${c('PASS')}, WARN ${c('WARN')}, SKIP ${c('SKIP')}, FAIL ${c('FAIL')} (${((Date.now() - t0) / 1000).toFixed(1)}초) -> ${failed ? '실패' : '통과'}`);
  process.exitCode = failed ? 1 : 0;
}

const same = (a, b) => { try { return realpathSync(a) === realpathSync(b); } catch { return resolve(a) === resolve(b); } };
if (process.argv[1] && same(process.argv[1], fileURLToPath(import.meta.url))) await main();
