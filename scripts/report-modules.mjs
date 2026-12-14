// M-24: 화면 코드(예전 report.js)는 js/ 아래 영역별 파일로 나뉘어 있다. 로드 순서의 단일 원본은
// report-loader.js 의 REPORT_MODULES 목록이다. Node 도구(agent-check, gen-codemap, diag/score-diff)가 같은 목록을 쓰도록 여기서 읽는다.
// 의존성 없음(Node 20+).
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// report-loader.js 의 REPORT_MODULES 배열에 적힌 'js/....js' 경로를 순서대로 돌려준다. 목록이 없으면 [].
export function reportModules(root) {
  const p = join(root, 'report-loader.js');
  if (!existsSync(p)) return [];
  const m = readFileSync(p, 'utf8').match(/const REPORT_MODULES = \[([\s\S]*?)\];/);
  return m ? [...m[1].matchAll(/'(js\/[\w.-]+\.js)'/g)].map(x => x[1]) : [];
}

// js/ 폴더에 실제로 있는 .js 파일(이름순)
export function moduleFilesOnDisk(root) {
  const d = join(root, 'js');
  return existsSync(d) ? readdirSync(d).filter(f => f.endsWith('.js')).sort().map(f => 'js/' + f) : [];
}

// 화면 코드 전체 = 모듈을 로드 순서대로 이어 붙인 글. 모듈 목록이 없으면 예전 report.js(분리 전 커밋 진단용).
export function reportSource(root) {
  const files = reportModules(root);
  if (files.length) return { files, text: files.map(f => readFileSync(join(root, f), 'utf8')).join('') };
  const old = join(root, 'report.js');
  if (existsSync(old)) return { files: ['report.js'], text: readFileSync(old, 'utf8') };
  throw new Error('화면 코드 없음: report-loader.js 의 REPORT_MODULES 목록도 report.js 도 없음');
}
