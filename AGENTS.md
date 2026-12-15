# AGENTS.md

이 저장소에서 일하는 모든 AI 에이전트(Claude, Codex, Gemini 등)의 규칙 단일 원본이다(ADR 0001).
핵심 규칙만 둔다. 상세는 6절 인덱스의 파일을 필요할 때 읽는다. 진행 상황은 쓰지 않는다(`docs/status/STATUS.md`).

## 0. 작업 원칙
- 이후 작업은 데이터·추천 품질에 집중한다. 체계 확장 작업(새 CI·하네스·분석·자동화 체계)은 사용자 승인 없이 새로 만들지 않는다(WO-20261215-12, 2026-12-15 사용자 승인, ADR 0006).
- 사용 규모는 본인과 지인 3~5명이다. 검사·문서·절차도 그 규모에 맞춘다.

## 1. 이 저장소
- 서울 아파트 매수 후보를 내 조건(자금·통근·가중치)으로 거르고 최대 6개 단지를 비교하는 공개 정적 리포트. GitHub Pages: https://weilkod.github.io/apartment-comparison-report/
- 바닐라 JS, 번들러 없음. 화면은 `index.html` + `report-loader.js` + `report.js` + `market-stats.js`(+ `market-stats.css`). 브라우저는 `data.json` 하나를 읽는다.
- 데이터는 GitHub Actions 수집 워크플로(`update-*.yml`)와 `publish-pages.yml`이 매일 수집·묶음 생성해 main에 직접 커밋한다(`scripts/*.mjs`, `update-report-data.mjs`).

## 2. 시작 순서
1. 이 파일 → `docs/status/STATUS.md`(현재 섹션만) → 자기 브랜치 인계 파일 `docs/status/branches/<브랜치명의 /를 -로>.md`(없으면 `docs/status/branches/README.md` 템플릿으로 만든다)
2. 큰 파일은 통째로 읽지 않는다. `rg -n '찾을말' report.js`로 찾고 줄 범위만 읽는다(`docs/generated/codemap.md`). 큰 파일: `report.js`(약 2,170줄), `index.html`(약 1,000줄), `market-stats.js`(약 1,260줄)
3. 열지 말 것: `data.json`(약 5.8MB), `data/seoul/cache_*`, `data/seoul/cache_trades/`, `data/seoul/market-daily/`, `data/projects/boundaries.geojson`, `archive/`

## 3. 명령
- `npm run check`: 문법·전체 테스트·JSON·문서 경로·금지 경로 검사. 커밋·PR 전 필수
- `npm test`: `node --test scripts/*.test.mjs`
- `node scripts/diag/score-diff.mjs <data.json> --repo .`: 점수 식·입력 경로를 건드리는 변경 전후 화면·서버 점수 비교
- 로컬 미리보기는 `python -m http.server <포트>`(`file://` 금지). 나머지 명령은 `docs/agents/reference.md`

## 4. 절대 규칙
1. main에 직접 push 금지(main push = Pages 배포). 흐름: 작업 브랜치 `agent/M-xx-이름` → dev로 PR → 매주 금요일 dev→main 릴리스 PR(사람 승인, 게이트 G0). (ADR 0003)
2. dev는 main의 봇 데이터 커밋을 주기적으로 받는다(A1이 main→dev 병합). 작업 브랜치는 PR 전에 최신 dev를 반영한다(rebase, 이미 push한 브랜치는 force-push 금지라 merge).
3. 생성물·데이터 수정·커밋 금지: `data.json`, `data/seoul/`의 생성 파일(`candidates.json`, `meta.json`, `trend.json`, `childcare.json`, `market.json`, `market-history.json`, `market-periods.json`, `market-daily/`, `cache_*`, `cache_trades/`), `data/projects/`, `archive/`, `docs/generated/`(`npm run codemap`만). 예외: `data/seoul/config.json`, `data/seoul/manual_bld.json`, `data/seoul/commute_naver.json`은 A3만, 사람 승인 후. (ADR 0002)
4. 비밀값(API 키, 토큰, 비밀번호)과 고객 개인정보(실명, 연락처, 실제 금액, 녹화)를 코드·문서·로그·PR·프롬프트에 넣지 않는다. 공개 가능 값은 네이버 지도 `ncpKeyId`, GA4 측정 ID, Clarity 프로젝트 ID뿐. Actions 비밀값은 사용자만 바꾼다.
5. 점수 결과를 바꾸는 변경 금지(명시 승인 없이): `sdScore`·`sdPass`·`sdMoney`·`sdPickSize`와 입력 경로(`PREFS.money`, 기준가, 가격 범위, 최소 면적), 후보 점수·통과 여부. 구조 변경 PR은 score-diff로 차이 0을 보인다.
6. 공개 계약은 바꾸지 않는다: 전역 이름(`window.PREFS`, `window.CMP` 등), 이벤트(`prefs:change`, `cmp:change`), localStorage 키(`house-*-v1`), URL 파라미터(`?p=`, `?c=`), `data.json` 최상위 구조. 바꿔야 하면 ADR + 변환 함수 + 테스트.
7. 남의 레인 파일은 고치지 않는다(레인 표: `docs/agents/lanes.md`, ADR 0005). 필요하면 A1에 요청하고 소유 레인이 반영한다. 에이전트끼리 직접 수정 요청 금지.
8. 같은 작업이 2회 연속 실패하면 멈추고 인계 파일에 기록한 뒤 A1에 보고한다(무한 재시도 금지).

## 5. 완료 기준(모든 PR)
`npm run check` 통과, PR CI(agent-check·e2e 핵심 흐름 2개·score-snapshot 차이 0) 통과, 개인정보 외부 전송 0, 인계 파일 + PR 본문 HANDOFF, A8 리뷰 승인, 해당 승인 게이트 통과. 하나라도 빠지면 병합하지 않는다. "완료"라고 쓸 때는 명령과 결과 숫자를 함께 쓴다. 세부: `docs/agents/reference.md`

## 6. 필요할 때 읽는 문서(인덱스)
| 언제 | 파일 |
|---|---|
| 파일을 고치기 전 레인 확인, `report.js` 영역별 담당 | `docs/agents/lanes.md` |
| 명령 전체, 완료 기준 세부, 인계 형식, 메모리 위치, 알려진 문제(점수 코드 두 본 등) | `docs/agents/reference.md` |
| 구조·로드 순서·불변 조건(작업할 영역만) | `ARCHITECTURE.md` |
| 결정 기록 | `docs/decisions/README.md` |
| 반복 실수 | `docs/status/LESSONS.md` |
| 지난 현황 기록 | `docs/status/STATUS-history.md` |
| 큰 작업 계획 | `docs/plans/README.md`, `docs/plans/active/` |
