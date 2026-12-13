# agent/M-24-modules

- 작업: M-24 report.js 모듈 분리(동작 불변) / 레인: A4 / 계획: 없음(A1 지시)
- 갱신 시각: 2026-12-13 12:55 KST / 작성: A4(Claude)

## 현재
### 목표
`report.js`(2,173줄)를 내용 변경 없이 `js/` 아래 영역별 파일 19개로 나누고, 로드 순서·전역·이벤트·저장 키·`?c=` `?p=` 동작을 그대로 둔다. 끝 조건: 모듈을 로드 순서대로 이어 붙인 글 = 예전 `report.js`, PR의 agent-check·e2e(10개)·quality-report(점수 1,242개 차이 0) 통과.

### 변경 파일
- `js/10-prefs.js` ~ `js/95-nvmap.js`(19개): 예전 `report.js`를 최상위 블록 경계(`;` 구분 줄 뒤)에서 잘라 글자 그대로 옮김. 목록·영역은 `ARCHITECTURE.md` 코드맵 표 <!-- path-check: ignore -->
- `report.js`: 삭제(비워 두지 않음. 두 벌이 생기면 어느 쪽이 진짜인지 헷갈리고 score-diff가 옛 파일을 읽을 수 있어서) <!-- path-check: ignore -->
- `report-loader.js`(A3 레인): `REPORT_MODULES` 목록 추가, `report.js` 한 개 대신 목록을 전부 받아 같은 작업 안에서 순서대로 `<script>`로 실행. 파일 사이에 Promise 콜백·타이머가 끼지 않게 해 예전 한 파일과 실행 시점이 같고, 잡히지 않은 오류가 나면 뒤 파일을 실행하지 않음(예전과 같음). 파일마다 `sourceURL`을 붙여 개발자 도구 오류 위치가 모듈 파일로 보임
- `scripts/report-modules.mjs`(새 파일, A3 레인): 로더 목록 읽기, 이어 붙인 화면 코드. agent-check·gen-codemap·score-diff 공용
- `scripts/report-modules.test.mjs`(새 파일, A3 레인): 목록 = `js/` 파일, 번호 순서 = 로드 순서, 파일별 문법, 점수 진단 표지 순서(테스트 4개)
- `scripts/agent-check.mjs`(A3 레인): [a]가 `report.js` 대신 로더 목록의 모듈을 검사, 목록 밖 `js/` 파일이 있으면 FAIL
- `scripts/gen-codemap.mjs`(A3 레인): 모듈 표(순서·파일·줄·이어 붙인 줄·window 공개) + 모듈별 영역 표
- `scripts/diag/score-diff.mjs`(A3 레인): 원본을 `reportSource(repo).text`로 읽음(이어 붙인 글 = 예전 report.js 글자). 목록 없는 예전 커밋은 report.js
- `.github/workflows/publish-pages.yml`(A3 레인): `node --check js/*.js`, `cp -R js _site/js`. 빠지면 릴리스 뒤 운영 화면이 모듈 404로 멈춤
- `ARCHITECTURE.md`(A1 소유, 지시로 수정안 반영): 로드 순서, 코드맵을 모듈 표로, 화면 모듈 규칙, 불변 조건 5
- `docs/generated/codemap.md`: `node scripts/gen-codemap.mjs`로 재생성
- `index.html`: 바꾸지 않음. `report.js`는 index.html 태그가 아니라 `report-loader.js`가 data.json을 읽은 뒤 넣으므로 바꿀 태그가 없었다 <!-- path-check: ignore -->

### 마지막 테스트
- 이어 붙인 글 비교(로컬): 모듈 19개 이어 붙임 = 원본 report.js, 229,695자, 2,173줄, sha256 앞 16자리 `ca74b94e2c8590ee` 양쪽 같음 <!-- path-check: ignore -->
- `node --check js/*.js`(로컬): 19개 통과. 로더·스크립트 4개 `node --check` 통과
- `node scripts/report-modules.test.mjs`(로컬): tests 4, pass 4, fail 0
- `node scripts/gen-codemap.mjs`(로컬): 생성 312줄
- PR #10 CI(헤드 ef6012c, 모두 성공):
  - agent-check: PASS 6, WARN 1, FAIL 0. [a] 51개 파일(화면 모듈 19) 오류 0, [b] 파일 8개 tests 69 pass 69 fail 0(report-modules.test.mjs 4개 포함), [f] 변경 30개 금지 0, [g] codemap 최신. [e] WARN 9건 = AGENTS.md 6곳·docs/status/LESSONS.md 3곳이 지운 `report.js`를 가리킴(A1 문서, 아래 남은 일) <!-- path-check: ignore -->
  - e2e: 10 passed(24.5초)
  - quality-report score-snapshot: 후보 1,242개, fixed·same 모두 점수 있음 1,242/1,242, 표시 점수 차이 0, 통과 379/379, 통과 여부 차이 0, 면적대 다름 0. 결과 차이 0
  - lighthouse 대표 실행: 모바일 성능 83·접근성 93, PC 성능 72·접근성 86(임계값 모바일 83·PC 70·접근성 85 모두 충족, warn 전용)
- 로컬 `npm run check` 전체는 자식 프로세스 실행이 막혀 돌리지 못함(CI 결과로 대신)

### 로컬 git 환경에서 이어가기
```
git fetch origin
git checkout agent/M-24-modules
git log -5 --oneline            # 마지막 ef6012c 또는 이 인계 커밋
npm run check                   # 기대: FAIL 0, [a] 화면 모듈 19, [b] pass 69 fail 0, [e] WARN 9(AGENTS.md·LESSONS.md의 report.js)
node --test scripts/report-modules.test.mjs   # 기대: pass 4
npm run codemap && git diff --stat docs/generated/   # 기대: 변경 없음
git show a12614b:data.json > /tmp/data.json && node scripts/diag/score-diff.mjs /tmp/data.json --repo . --json /tmp/sd.json && node scripts/score-snapshot-check.mjs /tmp/sd.json --expect-items 1242   # 기대: 차이 0
git show a12614b:data.json > data.json && python -m http.server 5174 &   # 미리보기·E2E용(data.json은 커밋하지 않음, 끝나면 git checkout -- data.json)
E2E_BASE_URL=http://127.0.0.1:5174/ npx playwright test --config=playwright.config.mjs   # 기대: 10 passed
```
- PR 전에 최신 dev로 rebase(AGENTS.md 4-2). 이어 붙임 확인: `cat js/*.js`(이름순 = 로드 순서)가 `git show 9a8a258:report.js`와 같아야 한다 <!-- path-check: ignore -->

### 남은 일
- A8 리뷰, A3 검토(아래 A3 레인 파일), 사람 승인 뒤 A1이 dev 병합. 이 브랜치는 병합하지 않았다
- A1: AGENTS.md의 `report.js` 언급 갱신(1절, 2-5, 5절 레인 표·영역 줄 표, 9절), docs/status/LESSONS.md 16·31줄. agent-check [e] WARN 9건이 없어지면 끝 <!-- path-check: ignore -->
- PR에 PC·모바일 캡처 첨부(AGENTS.md 7절). 이 세션에서는 못 함(화면 변경이 없는 구조 PR이라 e2e 첨부 스크린샷으로 대신 가능)
- 릴리스 뒤 운영 확인: 개발자 도구 Network에 `js/*.js` 19개 200, 콘솔 오류 0

### 다음 테스트
- PR에서 agent-check [a] PASS(화면 모듈 19), [b] report-modules.test.mjs 포함 fail 0, [g] PASS
- e2e 10개 통과, quality-report score-snapshot S0 차이 0(후보 1,242개)
- 릴리스 전(사람·A1): 미리보기에서 `#seoul`·비교 6개·`?c=`·`?p=`·지도 확인, 개발자 도구 Network에 `js/*.js` 19개 200

### 수정 금지 범위
- `js/*.js` 내용(특히 `js/40-seoul.js`의 점수 블록): 이 PR에서는 글자 하나 바꾸지 않는다(ADR 0004)
- 전역 이름, `prefs:change`·`cmp:change`·`pj:*` 이벤트, `house-*-v1` 키, `?c=`·`?p=`, 섹션 id
- `data.json`, `data/**`, `archive/**`

### 남은 문제·질문
- A3 레인 파일 6개(`report-loader.js`, `scripts/agent-check.mjs`, `scripts/gen-codemap.mjs`, `scripts/diag/score-diff.mjs`, `.github/workflows/publish-pages.yml`, 새 `scripts/report-modules.mjs`·테스트)를 A4가 고쳤다. report.js를 지우면 이 파일들이 깨지므로 M-24와 한 PR에 넣었다. A3 검토 또는 A1 승인 필요
- `AGENTS.md`(A1)는 아직 `report.js`를 가리킨다(1절 화면 파일, 2-5 큰 파일, 5절 레인 표·영역 줄 표, 9절 알려진 문제). agent-check [e]가 WARN만 낸다. A1이 `js/` 모듈과 ARCHITECTURE.md 코드맵 표 기준으로 고쳐야 함. 레인 표는 ARCHITECTURE.md 표의 '쓰기 레인' 열 참고
- `js/40-seoul.js`는 점수 블록(A3)과 후보 목록(A5)이 한 IIFE라 한 파일이다. 더 나누려면 코드 변경이 필요해 이 PR 범위 밖
- 모듈 19개 요청이 생겨 첫 화면 요청 수가 18개 늘었다(병렬 요청, 실행은 다 받은 뒤 한 번에). LHCI 수치 변화는 PR 결과로 확인
- 브라우저 캐시: 모듈 주소는 `?v=1` 고정(예전 report.js와 같은 방식). 다음 모듈 수정 때 같은 주소면 캐시된 옛 모듈을 받을 수 있는 위험은 예전과 같다

## 기록
- 2026-12-13 12:55 PR #10 열림, CI 전부 성공(agent-check FAIL 0·e2e 10 passed·점수 차이 0). A1 지시로 이 지점에서 마무리, 인계 갱신
- 2026-12-13 12:40 dev 9a8a258에서 브랜치 생성, 모듈 8개 커밋 + 로더 전환 + report.js 삭제 + 스크립트 3개 커밋 + 워크플로 1개 커밋
