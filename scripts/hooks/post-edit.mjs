#!/usr/bin/env node
// Claude Code PostToolUse 훅(.claude/settings.json, matcher Edit|Write|MultiEdit).
// 표준 입력 JSON 의 tool_input.file_path 를 받아
//   .js/.mjs/.cjs -> node --check,  .json -> JSON.parse,  금지 경로(생성물·캐시·archive) -> 경고
// 규약(https://code.claude.com/docs/en/hooks): PostToolUse 는 이미 실행된 도구를 막을 수 없고,
// exit 2 이면 stderr 가 Claude 에게 전달된다. 문제가 없으면 아무것도 출력하지 않고 exit 0.
// 입력을 읽지 못하는 등 훅 자체 문제는 exit 0 으로 넘긴다(편집 흐름을 막지 않음).
import { readFileSync, existsSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { forbiddenReason, syntaxCheck } from '../agent-check.mjs';

function readStdin() {
  try { return readFileSync(0, 'utf8'); } catch { return ''; }
}

// 편집한 파일이 속한 저장소 루트: 위로 올라가며 .git(폴더 또는 worktree 파일) 또는 package.json 을 찾는다
function repoRoot(file, fallback) {
  let d = dirname(file);
  for (;;) {
    if (existsSync(join(d, '.git')) || existsSync(join(d, 'package.json'))) return d;
    const up = dirname(d);
    if (up === d) return fallback;
    d = up;
  }
}

let input;
try { input = JSON.parse(readStdin() || '{}'); } catch { process.exit(0); }
const fp = input?.tool_input?.file_path;
if (typeof fp !== 'string' || !fp) process.exit(0);

const base = input.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
const abs = isAbsolute(fp) ? fp : resolve(base, fp);
const root = repoRoot(abs, process.env.CLAUDE_PROJECT_DIR || base);
const rel = relative(root, abs).replace(/\\/g, '/');
const inside = rel && !rel.startsWith('..') && !isAbsolute(rel);

const problems = [];
if (inside) {
  const why = forbiddenReason(rel);
  if (why) problems.push(`금지 경로를 편집했다: ${rel} (${why}). 이 파일은 손으로 고치지 않는다. 변경을 되돌리고(git restore -- ${rel}) 생성 스크립트나 설정 쪽을 고칠 것. 근거: AGENTS.md 절대 규칙 3.`);
}
if (existsSync(abs)) {
  const ext = extname(abs).toLowerCase();
  if (ext === '.js' || ext === '.mjs' || ext === '.cjs') {
    const r = syntaxCheck(abs);
    if (!r.ok) problems.push(`문법 오류(node --check): ${inside ? rel : abs}\n${r.msg}`);
  } else if (ext === '.json') {
    try { JSON.parse(readFileSync(abs, 'utf8')); } catch (e) { problems.push(`JSON 파싱 오류: ${inside ? rel : abs}: ${e.message}`); }
  }
}

if (problems.length) {
  process.stderr.write('[post-edit] ' + problems.join('\n[post-edit] ') + '\n');
  process.exit(2);
}
process.exit(0);
