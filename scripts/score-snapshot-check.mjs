#!/usr/bin/env node
// M-04: 1,242개 점수 스냅샷 검사(보고용). scripts/diag/score-diff.mjs --json 결과를 읽어
// 기본 시나리오(S0)에서 화면(report.js sdScore) vs 서버(scripts/seoul_score.mjs) 점수·통과 여부 차이가 0인지 본다.
// 점수 식·입력 경로는 바꾸지 않는다(ADR 0004 결정 전). 데이터 파일은 CI가 고정 커밋에서 git show로 꺼내 넘긴다.
// 사용: node scripts/score-snapshot-check.mjs <score-diff 결과 JSON> [--expect-items 1242]
import { readFileSync, appendFileSync } from 'node:fs';

export function evaluate(res, expectItems) {
  const s0 = (res.results || []).find(r => r.id === 'S0');
  const problems = [];
  if (!s0) problems.push('S0 시나리오 결과 없음');
  if (expectItems && res.items !== expectItems) problems.push(`후보 수 ${res.items} (기대 ${expectItems})`);
  const rows = [];
  if (s0) for (const k of ['fixed', 'same']) {
    const v = s0.vs[k];
    rows.push({ k, scoredA: v.scoredA, scoredB: v.scoredB, dispDiff: v.dispDiff, passA: v.passA, passB: v.passB, passDiff: v.passDiff, sizeDiff: v.sizeDiff });
    if (v.dispDiff !== 0) problems.push(`${k}: 표시 점수 차이 ${v.dispDiff}개`);
    if (v.passDiff !== 0) problems.push(`${k}: 통과 여부 차이 ${v.passDiff}개`);
    if (v.scoredA !== v.scoredB) problems.push(`${k}: 점수 있음 개수 다름 ${v.scoredA}/${v.scoredB}`);
  }
  return { ok: problems.length === 0, problems, rows };
}

const isMain = process.argv[1] && process.argv[1].endsWith('score-snapshot-check.mjs');
if (isMain) {
  const file = process.argv[2];
  const i = process.argv.indexOf('--expect-items');
  const expect = i > 0 ? Number(process.argv[i + 1]) : null;
  if (!file) { console.error('사용: node scripts/score-snapshot-check.mjs <score-diff.json> [--expect-items N]'); process.exit(2); }
  const res = JSON.parse(readFileSync(file, 'utf8'));
  const r = evaluate(res, expect);
  const lines = [`### 점수 스냅샷(S0 기본 조건) 후보 ${res.items}개`, '', '| 비교 | 점수 있음(화면/서버) | 표시 점수 차이 | 통과(화면/서버) | 통과 여부 차이 | 면적대 다름 |', '|---|---|---|---|---|---|',
    ...r.rows.map(x => `| ${x.k} | ${x.scoredA}/${x.scoredB} | ${x.dispDiff} | ${x.passA}/${x.passB} | ${x.passDiff} | ${x.sizeDiff} |`), '',
    r.ok ? '결과: 차이 0' : '결과: 차이 있음 - ' + r.problems.join('; ')];
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
  process.exit(r.ok ? 0 : 1);
}
