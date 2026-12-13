#!/usr/bin/env node
// 코드 지도 생성기: 화면 모듈 js/*.js(report-loader.js 로드 순서, M-24 전에는 report.js) · market-stats.js · report-loader.js · index.html 을 읽어
// 영역별 줄 범위 표를 docs/generated/codemap.md 로 쓴다. 의존성 없음(Node 20+).
//
//   node scripts/gen-codemap.mjs            -> docs/generated/codemap.md 작성
//   node scripts/gen-codemap.mjs --stdout   -> 파일을 쓰지 않고 표준 출력으로(agent-check 비교용)
//
// 판별 근거: 최상위 문장 시작 줄(괄호 깊이 0), IIFE 모양, window.X = 할당,
// document.dispatchEvent/addEventListener('xx:yy'), localStorage 키 문자열('house-*'),
// getElementById/$('섹션id'), 영역 머리 주석 첫 줄, 영역 안 '---- 제목 ----' 표식 주석.
// 출력은 입력 파일 내용만으로 정해진다(날짜·시각·절대경로를 넣지 않는다).
import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reportModules } from './report-modules.mjs';

export const OUT_REL = 'docs/generated/codemap.md';
const REGEX_KW = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);

// 간단한 JS 어휘 분석: 줄마다 시작 시점의 괄호 깊이와 상태, 주석을 지운 코드 글자를 돌려준다.
export function scanJs(src) {
  const lines = src.split(/\r?\n/);
  const info = lines.map(() => ({ depth: 0, state: 'code', code: '' }));
  const stack = [];
  let mode = 'code', prev = 'o', word = '', line = 0, cur = '', broken = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (c === '\n' || c === '\r') {
      if (c === '\r' && n === '\n') i++;
      info[line].code = cur; cur = '';
      if (mode === 'line' || mode === 'sq' || mode === 'dq') mode = 'code';
      line++;
      if (line < lines.length) { info[line].depth = stack.length; info[line].state = mode; }
      continue;
    }
    if (mode === 'line') { cur += ' '; continue; }
    if (mode === 'block') { if (c === '*' && n === '/') { mode = 'code'; i++; cur += '  '; } else cur += ' '; continue; }
    if (mode === 'sq' || mode === 'dq') {
      cur += c;
      if (c === '\\') { if (n !== undefined && n !== '\n' && n !== '\r') { cur += n; i++; } continue; }
      if ((mode === 'sq' && c === "'") || (mode === 'dq' && c === '"')) { mode = 'code'; prev = 'v'; }
      continue;
    }
    if (mode === 'tpl') {
      if (c === '\\') { cur += c + (n ?? ''); i++; continue; }
      if (c === '`') { cur += c; mode = 'code'; prev = 'v'; continue; }
      if (c === '$' && n === '{') { stack.push('${'); mode = 'code'; cur += '${'; i++; prev = 'o'; continue; }
      cur += c; continue;
    }
    if (mode === 're' || mode === 'reclass') {
      cur += c;
      if (c === '\\') { if (n !== undefined) { cur += n; i++; } continue; }
      if (mode === 'reclass') { if (c === ']') mode = 're'; continue; }
      if (c === '[') { mode = 'reclass'; continue; }
      if (c === '/') { while (/[a-z]/i.test(src[i + 1] ?? '')) { i++; cur += src[i]; } mode = 'code'; prev = 'v'; }
      continue;
    }
    // code
    if (c === '/' && n === '/') { mode = 'line'; cur += '  '; i++; continue; }
    if (c === '/' && n === '*') { mode = 'block'; cur += '  '; i++; continue; }
    if (c === "'") { mode = 'sq'; cur += c; continue; }
    if (c === '"') { mode = 'dq'; cur += c; continue; }
    if (c === '`') { mode = 'tpl'; cur += c; continue; }
    if (c === '/') {
      if (prev === 'v' && !REGEX_KW.has(word)) { cur += c; prev = 'o'; word = ''; continue; }
      mode = 're'; cur += c; continue;
    }
    cur += c;
    if (c === ' ' || c === '\t') continue;
    if (/[A-Za-z0-9_$]/.test(c)) {
      let w = c;
      while (/[A-Za-z0-9_$]/.test(src[i + 1] ?? '')) { i++; w += src[i]; cur += src[i]; }
      word = w; prev = 'v'; continue;
    }
    word = '';
    if (c === '{' || c === '(' || c === '[') { stack.push(c); prev = 'o'; continue; }
    if (c === '}') {
      if (!stack.length) { broken = true; continue; }
      if (stack.pop() === '${') { mode = 'tpl'; continue; }
      prev = 'o'; continue;
    }
    if (c === ')' || c === ']') { if (!stack.length) broken = true; else stack.pop(); prev = 'v'; continue; }
    if ((c === '+' || c === '-') && n === c) { cur += n; i++; continue; }
    prev = 'o';
  }
  if (line < lines.length) info[line].code = cur;
  return { lines, info, balanced: !broken && stack.length === 0 && (mode === 'code' || mode === 'line') };
}

const uniq = a => [...new Set(a)];
const cell = a => (a && a.length ? a.join(', ') : '-');
const esc = s => String(s).replace(/\|/g, '\\|').replace(/`/g, "'");
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const isComment = (src, inf) => inf.state === 'block' || (inf.code.trim() === '' && src.trim() !== '');
const cleanComment = s => s.replace(/^\s*(\/\*+|\/\/+|\*+(?!\/))\s?/, '').replace(/\*+\/\s*$/, '').trim();

function kindOf(code) {
  const t = code.trim();
  if (/^[;!]?\(\s*(async\s*)?(\(\s*[\w$,\s]*\)\s*=>|function\b)/.test(t)) return 'IIFE';
  if (/^window\.[\w$]+\s*=/.test(t)) return 'window 할당';
  if (/^(export\s+)?(async\s+)?function\b/.test(t)) return '함수';
  return '선언·문장';
}

function attrs(codeText, sectionIds) {
  const win = uniq([...codeText.matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)].map(m => m[1]));
  const emit = uniq([...codeText.matchAll(/dispatchEvent\(\s*new\s+CustomEvent\(\s*['"]([\w-]+:[\w-]+)['"]/g)].map(m => m[1]));
  const listen = uniq([...codeText.matchAll(/addEventListener\(\s*['"]([\w-]+:[\w-]+)['"]/g)].map(m => m[1]));
  const ls = uniq([...codeText.matchAll(/['"`](house-[\w-]+)['"`]/g)].map(m => m[1]));
  const ids = uniq([...codeText.matchAll(/(?:getElementById|\$)\(\s*['"]([\w-]+)['"]\s*\)|querySelector(?:All)?\(\s*['"]#([\w-]+)['"]/g)].map(m => m[1] || m[2]))
    .filter(id => sectionIds.has(id));
  return { win, emit, listen, ls, ids };
}

// 최상위 영역(괄호 깊이 0에서 시작하는 문장) 목록
export function regionsOf(text) {
  const { lines, info, balanced } = scanJs(text);
  const starts = [];
  for (let i = 0; i < lines.length; i++) {
    const inf = info[i];
    if (inf.depth !== 0 || inf.state !== 'code') continue;
    const t = inf.code.trim();
    if (!t || /^;+$/.test(t)) continue;
    starts.push(i);
  }
  const regs = [];
  for (const s of starts) {
    const kind = kindOf(info[s].code);
    const last = regs[regs.length - 1];
    if (last && last.kind === '선언·문장' && kind === '선언·문장' && !headerAbove(lines, info, s).length) continue; // 연속된 일반 문장은 하나로
    let h = s; const hdr = headerAbove(lines, info, s);
    if (hdr.length) h = hdr[0];
    regs.push({ start: s, head: h, kind, header: hdr.map(k => cleanComment(lines[k])).filter(Boolean) });
  }
  for (let r = 0; r < regs.length; r++) {
    let end = r + 1 < regs.length ? regs[r + 1].head - 1 : lines.length - 1;
    while (end > regs[r].start && (lines[end].trim() === '' || /^;+$/.test(lines[end].trim()) || isComment(lines[end], info[end]) && info[end].depth === 0)) end--;
    regs[r].end = end;
  }
  return { lines, info, regs, balanced };
}

function headerAbove(lines, info, s) {
  const out = [];
  let k = s - 1;
  while (k >= 0 && info[k].depth === 0 && isComment(lines[k], info[k])) { out.unshift(k); k--; }
  return out;
}

function markersIn(lines, info, from, to) {
  const out = [];
  for (let i = from; i <= to; i++) {
    if (!isComment(lines[i], info[i]) && !/(\/\*|\/\/)\s*-{3,}/.test(lines[i])) continue;
    const m = lines[i].match(/(?:\/\*|\/\/)\s*(-{3,}|={3,})\s*(.+?)\s*\1?-*\s*(\*\/)?\s*$/);
    if (m) out.push({ line: i + 1, text: m[2].replace(/[-=\s]+$/, '').trim() });
  }
  return out;
}

function fileSection(rel, text, sectionIds, { innerIndex = false } = {}) {
  const { lines, info, regs, balanced } = regionsOf(text);
  const out = [];
  out.push(`## ${rel} (${lines.length}줄, 최상위 영역 ${regs.length}개)`, '');
  if (!balanced) out.push('> 주의: 괄호 짝 분석이 끝까지 맞지 않았다. 영역 경계가 틀릴 수 있다.', '');
  out.push('| 줄 범위 | 종류 | 설명(머리 주석 첫 줄) | window 공개 | 이벤트 발생 | 이벤트 수신 | localStorage | 화면 섹션 |');
  out.push('|---|---|---|---|---|---|---|---|');
  const marks = [];
  for (const r of regs) {
    const code = info.slice(r.start, r.end + 1).map(x => x.code).join('\n');
    const a = attrs(code, sectionIds);
    const desc = r.header[0] || info[r.start].code.trim();
    out.push(`| ${r.head + 1}-${r.end + 1} | ${r.kind} | ${esc(cut(desc, 70))} | ${cell(a.win)} | ${cell(a.emit)} | ${cell(a.listen)} | ${cell(a.ls)} | ${cell(a.ids.map(x => '#' + x))} |`);
    for (const m of markersIn(lines, info, r.start + 1, r.end)) marks.push({ ...m, region: `${r.head + 1}-${r.end + 1}` });
  }
  out.push('');
  if (marks.length) {
    out.push(`### ${rel} 영역 안 표식 주석`, '', '| 줄 | 영역 | 표식 |', '|---|---|---|');
    for (const m of marks) out.push(`| ${m.line} | ${m.region} | ${esc(cut(m.text, 80))} |`);
    out.push('');
  }
  if (innerIndex) {
    // 한 IIFE 안에 모든 코드가 든 파일: IIFE 바로 안쪽 깊이의 함수 선언 목록
    const rows = [];
    for (const r of regs) {
      if (r.kind !== 'IIFE' || r.start + 1 > r.end) continue;
      const d = info[r.start + 1].depth;
      const fn = [];
      for (let i = r.start + 1; i <= r.end; i++) {
        if (info[i].depth !== d || info[i].state !== 'code') continue;
        const t = info[i].code.trim();
        if (!t) continue;
        const m = t.match(/^(?:async\s+)?function\s*\*?\s*([\w$]+)/);
        fn.push({ i, name: m ? m[1] : null });
      }
      for (let k = 0; k < fn.length; k++) {
        if (!fn[k].name) continue;
        let end = k + 1 < fn.length ? fn[k + 1].i - 1 : r.end - 1;
        while (end > fn[k].i && (lines[end].trim() === '' || isComment(lines[end], info[end]))) end--;
        rows.push(`| ${fn[k].i + 1}-${end + 1} | ${fn[k].name} |`);
      }
    }
    if (rows.length) out.push(`### ${rel} 함수 목록(IIFE 바로 안쪽)`, '', '| 줄 범위 | 함수 |', '|---|---|', ...rows, '');
  }
  return out;
}

function htmlSections(html) {
  const lines = html.split(/\r?\n/);
  const rows = [];
  lines.forEach((l, i) => {
    for (const m of l.matchAll(/<section\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
      const rest = l.slice(m.index + m[0].length) + '\n' + lines.slice(i + 1, i + 4).join('\n');
      const stop = rest.search(/<section\b/);
      const scope = stop >= 0 ? rest.slice(0, stop) : rest;
      const h = scope.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/);
      const title = h ? h[1].replace(/<span\b[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';
      rows.push({ line: i + 1, id: m[1], title });
    }
  });
  const scripts = [];
  lines.forEach((l, i) => { for (const m of l.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) scripts.push({ line: i + 1, src: m[1] }); });
  return { rows, scripts, count: lines.length };
}

export function buildCodemap(root) {
  const read = rel => (existsSync(join(root, rel)) ? readFileSync(join(root, rel), 'utf8') : null);
  const html = read('index.html');
  const hs = html ? htmlSections(html) : { rows: [], scripts: [], count: 0 };
  const ids = new Set(hs.rows.map(r => r.id));
  const out = [
    '<!-- 자동 생성 파일. 손으로 고치지 말 것. 갱신: npm run codemap (scripts/gen-codemap.mjs) -->',
    '# 코드 지도 (codemap)',
    '',
    '> 자동 생성, 손으로 고치지 말 것, `npm run codemap` 으로 다시 만든다.',
    '> 줄 번호는 생성 시점 기준이다. 코드를 고친 뒤에는 다시 생성한다(`npm run check` 가 다르면 WARN).',
    '> 영역 = 괄호 깊이 0에서 시작하는 최상위 문장(대부분 IIFE) + 바로 위 머리 주석. "화면 섹션"은 그 영역이 getElementById/$()로 직접 찾는 index.html 섹션 id.',
    '',
  ];
  if (html) {
    out.push(`## index.html 섹션 (${hs.count}줄, section id ${hs.rows.length}개)`, '', '| 줄 | section id | 제목(h2) |', '|---|---|---|');
    for (const r of hs.rows) out.push(`| ${r.line} | #${r.id} | ${esc(cut(r.title || '-', 60))} |`);
    out.push('');
    if (hs.scripts.length) {
      out.push('정적 script 태그: ' + hs.scripts.map(s => `${s.line}줄 ${s.src}`).join(', '), '');
    }
  }
  const mods = reportModules(root);
  if (mods.length) {
    // M-24: 예전 report.js를 나눈 화면 모듈. '이어 붙인 줄' = 로드 순서대로 이어 붙였을 때의 줄(분리 직후에는 예전 report.js 줄 번호와 같음)
    out.push(`## 화면 모듈 (report-loader.js REPORT_MODULES 로드 순서, ${mods.length}개)`, '', '| 순서 | 파일 | 줄 수 | 이어 붙인 줄 | window 공개 |', '|---|---|---|---|---|');
    let at = 1;
    mods.forEach((rel, i) => {
      const t = read(rel);
      if (t == null) { out.push(`| ${i + 1} | ${rel} | (파일 없음) | - | - |`); return; }
      const n = t.split(/\r?\n/).length - (/\n$/.test(t) ? 1 : 0);
      const win = uniq([...scanJs(t).info.map(x => x.code).join('\n').matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)].map(m => m[1]));
      out.push(`| ${i + 1} | ${rel} | ${n} | ${at}-${at + n - 1} | ${cell(win)} |`);
      at += n;
    });
    out.push('');
  }
  const files = [
    ...(mods.length ? mods : ['report.js']).map(rel => [rel, {}]),
    ['market-stats.js', { innerIndex: true }],
    ['report-loader.js', { innerIndex: true }],
  ];
  for (const [rel, opt] of files) {
    const t = read(rel);
    if (t == null) { out.push(`## ${rel}`, '', '(파일 없음)', ''); continue; }
    out.push(...fileSection(rel, t, ids, opt));
  }
  return out.join('\n').replace(/\n+$/, '') + '\n';
}

const samePath = (a, b) => { try { return realpathSync(a) === realpathSync(b); } catch { return resolve(a) === resolve(b); } };
const isMain = process.argv[1] && samePath(process.argv[1], fileURLToPath(import.meta.url));
if (isMain) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const md = buildCodemap(root);
  if (process.argv.includes('--stdout')) process.stdout.write(md);
  else {
    const target = join(root, OUT_REL);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, md);
    console.log(`작성: ${OUT_REL} (${md.split('\n').length - 1}줄)`);
  }
}
