# AGENTS.md

이 저장소에서 일하는 모든 AI 에이전트(Claude, Codex, Gemini 등)의 규칙 단일 원본이다(ADR 0001).
이 파일은 지도와 규칙만 담는다. 진행 상황은 쓰지 않는다(docs/status/).

## 1. 이 저장소
- 서울 아파트 매수 후보를 내 조건(자금·통근·가중치)으로 거르고 최대 6개 단지를 비교하는 공개 정적 리포트. GitHub Pages: https://weilkod.github.io/apartment-comparison-report/
- 바닐라 JS, 번들러 없음. 화면은 `index.html` + `report-loader.js` + `report.js` + `market-stats.js`(+ `market-stats.css`). 브라우저는 `data.json` 하나를 읽는다.
- 데이터는 GitHub Actions 워크플로 5개가 매일 수집·묶음 생성해 main에 직접 커밋한다(`scripts/*.mjs`, `update-report-data.mjs`).

## 2. 먼저 읽을 순서
1. `AGENTS.md`(이 파일)
2. `docs/status/STATUS.md`: 현재 통합 현황(A1만 갱신)
3. 자기 브랜치 인계 파일 `docs/status/branches/<브랜치명의 /를 -로>.md`. 없으면 `docs/status/branches/README.md` 템플릿으로 만든다.
4. `ARCHITECTURE.md`: 작업할 영역만
5. 큰 파일은 통째로 읽지 않는다. `rg -n '찾을말' report.js`로 위치를 찾고 줄 범위로만 읽는다. 영역별 줄 범위는 `docs/generated/codemap.md`.
   - 큰 파일: `report.js`(약 2,170줄), `index.html`(약 1,000줄), `market-stats.js`(약 1,260줄)
   - 열지 말 것: `data.json`(약 5.8MB), `data/seoul/cache_*`, `data/seoul/cache_trades/`, `data/seoul/market-daily/`, `data/projects/boundaries.geojson`, `archive/`
6. 필요할 때: 결정 `docs/decisions/`, 반복 실수 `docs/status/LESSONS.md`, 큰 작업 계획 `docs/plans/`

## 3. 명령
| 명령 | 하는 일 |
|---|---|
| `npm run check` | `node scripts/agent-check.mjs`: 브라우저 JS `node --check`, 전체 `node --test`, 작은 JSON 파싱, AGENTS.md 줄 수·문서 속 경로 실재 검사, 금지 경로 변경 검사. 커밋·PR 전 필수 |
| `npm test` | `node --test scripts/*.test.mjs` 전체 |
| `npm run codemap` | `node scripts/gen-codemap.mjs` → `docs/generated/codemap.md` 재생성. 손으로 고치지 않는다 |
| `node scripts/diag/score-diff.mjs <data.json> --repo .` | 화면(`report.js`)과 서버(`scripts/seoul_score.mjs`) 점수를 시나리오별로 비교. 점수 식·입력 경로(PREFS 자금, 기준가, 가격 범위, 최소 면적)를 건드리는 변경 전후에 실행 |
| 로컬 미리보기 | `python -m http.server <포트>`(A4 5174, A5 5175, A6 5176, A7 5177). `file://`로 열지 않는다 |
| 데이터 묶음 확인 | `node update-report-data.mjs`는 로컬 확인용. 결과 `data.json`은 커밋하지 않는다 |

Claude는 편집 뒤 `scripts/hooks/post-edit.mjs`가 자동 실행되고 권한은 `.claude/settings.json`을 따른다. PR(→ dev, → main)마다 `.github/workflows/agent-check.yml`이 `npm run check`를 돌린다.

## 4. 절대 규칙
1. main에 직접 push 금지. main push는 곧 Pages 배포다(`publish-pages.yml`). 흐름: 작업 브랜치 `agent/M-xx-이름` → dev로 PR → 매주 금요일 dev→main 릴리스 PR(사람 승인, 게이트 G0). (ADR 0003)
2. dev는 main의 봇 데이터 커밋을 주기적으로 받아온다(A1이 main→dev 병합). 작업 브랜치는 PR 전에 최신 dev로 rebase한다.
3. 생성물·데이터 수정·커밋 금지: `data.json`, `data/seoul/`의 생성 파일(`candidates.json`, `meta.json`, `trend.json`, `childcare.json`, `market.json`, `market-history.json`, `market-periods.json`, `market-daily/`, `cache_*`, `cache_trades/`), `data/projects/`, `archive/`, `docs/generated/`(`npm run codemap`만). (ADR 0002)
   - 예외: 수동 설정·조사값 `data/seoul/config.json`, `data/seoul/manual_bld.json`, `data/seoul/commute_naver.json`은 A3만, 사람 승인 후.
4. 비밀값(API 키, 토큰, 비밀번호)과 고객 개인정보(실명, 연락처, 실제 금액, 녹화)를 코드·문서·로그·PR·프롬프트에 넣지 않는다. 공개 가능 값은 네이버 지도 `ncpKeyId`, GA4 측정 ID, Clarity 프로젝트 ID뿐. Actions 비밀값은 사용자만 바꾼다.
5. 점수 결과를 바꾸는 변경 금지(명시 승인 없이). 대상: `sdScore`·`sdPass`·`sdMoney`·`sdPickSize`와 그 입력 경로(`PREFS.money`, 기준가, 가격 범위, 최소 면적), 후보 점수·통과 여부. 구조 변경 PR은 score-diff로 점수 차이 0을 보인다.
6. 공개 계약은 바꾸지 않는다: 전역 이름(`window.PREFS`, `window.CMP` 등), 이벤트(`prefs:change`, `cmp:change`), localStorage 키(`house-*-v1`), URL 파라미터(`?p=`, `?c=`), `data.json` 최상위 구조. 바꿔야 하면 ADR + 변환 함수 + 테스트.
7. 남의 레인 파일은 고치지 않는다. 필요하면 A1에 요청하고 소유 레인이 반영한다. 에이전트끼리 직접 수정 요청 금지.
8. 같은 작업이 2회 연속 실패하면 멈추고 인계 파일에 기록한 뒤 A1에 보고한다(무한 재시도 금지).

## 5. 파일 소유 레인 (파일마다 쓰기 담당 1명, ADR 0005)
| 레인 | 역할 | 쓰기 허용 | 금지 |
|---|---|---|---|
| A1 | 오케스트레이터 | `AGENTS.md`, `CLAUDE.md`, `.gemini/settings.json`, `ARCHITECTURE.md`, `docs/status/STATUS.md`, `docs/decisions/`, `docs/plans/README.md`, 하네스 설정(`.claude/settings.json`, `.geminiignore`, `.aiderignore`, `.cursorignore`, `paseo.json`, `.gitattributes`) | 제품 코드, main push |
| A2 | 리서치·라이팅 | `docs/research/`(익명 요약만), `docs/copy/` | 제품 코드, 개인정보 | <!-- path-check: ignore -->
| A3 | 데이터·성능 | `scripts/`(`agent-check.mjs`, `gen-codemap.mjs`, `hooks/` 포함), `update-report-data.mjs`, `report-loader.js`, `.github/workflows/`, `lighthouserc.js`, 예외 데이터(4-3), M-04 동안 `report.js` 점수 블록 | 화면 모듈·CSS, `data.json` 커밋, Actions 비밀값 | <!-- path-check: ignore -->
| A4 | FE 구조·입력 | `index.html`, `*.css`, `analytics.js`, `lab/`, `report.js`(M-24 완료 전 단독), 이후 공통·조건·공유 모듈 | 데이터 스크립트, 점수 계산 | <!-- path-check: ignore -->
| A5 | FE 목록·표 | M-24 이후 후보표·비교표 모듈 | M-24 전 `report.js`, `index.html` 골격, 점수 계산 |
| A6 | FE 지도·시각화 | 새 지도·차트 모듈 파일, `vendor/` | M-24 전 `report.js`, `index.html` 골격(로딩 태그는 A4에 요청), 데이터 스크립트 | <!-- path-check: ignore -->
| A7 | QA·테스트 | `tests/`, `playwright.config.*`, `package.json`(devDependencies만), `scripts/ux-baseline.mjs` | 제품 코드(버그는 보고만) | <!-- path-check: ignore -->
| A8 | 리뷰어 | 없음(PR 리뷰만, 만든 쪽과 다른 제공사 모델) | 파일 수정 |
| 봇 | GitHub Actions | 4-3의 생성물 | - |

모든 레인 공통: 자기 브랜치 인계 파일, 자기 ExecPlan(`docs/plans/active/`), `docs/status/LESSONS.md`에 noted 항목 추가.

`report.js`는 아직 단일 파일이다. M-24(모듈 분리) 전에는 A4만 쓰고, 아래 영역은 분리 뒤 넘겨받을 레인이다. 줄 범위는 2026-12-12 기준 근사값이며 정확한 값은 `docs/generated/codemap.md`가 우선한다.
| 영역 | 줄(근사) | 분리 후 레인 |
|---|---|---|
| PREFS(내 조건 상태), 메뉴, TS·COMMUTE·BLDREF·CLX 공용, CMP(비교 단지 상태·선택 UI) | 2-387 | A4 |
| #recommend, CHILDCARE | 388-536 | A4 |
| 점수 SD(식은 scripts/seoul_score.mjs와 같음, 입력 경로는 화면 전용, ADR 0004) | 537-637 | A3 |
| #seoul 후보 목록·가격 범위·구 선택 | 638-834 | A5 |
| #evaluate·#summary·CMPV(공용 도우미) | 836-957 | A4 |
| CMPMAP(SVG 위치도)·#explore | 958-1067 | A6 |
| #price·#map·#life 등 섹션 자동 표·내용 | 1068-1167 | A4(표 부분은 A1이 A5와 조정) |
| #prefs 입력·브리지 | 1168-1278 | A4 |
| MX·#matrix 비교표·결론 카드 | 1279-1482 | A5 |
| TS 리스크·#upgrade·섹션 보강·결정 카드 | 1483-1689 | A4 |
| TREND 차트, PJ 정비구역, NVL 지도 로더, #projects 지도·표 | 1690-2001 | A6 |
| #poBar 상단 단지 바·표 고정 열 | 2002-2059 | A4 |
| NVMAP(#nvMap 네이버 지도) | 2060-2173 | A6 |

## 6. 완료 기준(DoD, 모든 PR)
1. `npm run check` 통과(`node --check`, `node --test` 전체, 점수 차이 0 포함)
2. Playwright E2E 통과, 시각 회귀는 의도한 변경만(M-09 이후)
3. LHCI 현재 단계 임계값 통과(M-04 이후)
4. 개인정보 검사: 금액 원값·`?c=`·`?p=` 외부 전송 0
5. 인계 파일 갱신 + PR 본문 HANDOFF
6. A8 리뷰 승인, 해당 승인 게이트 통과
하나라도 빠지면 '리뷰' 상태로 두고 병합하지 않는다. "완료"라고 쓸 때는 실행한 명령과 결과 숫자를 함께 쓴다(예: `npm test` pass 60, fail 0).

## 7. 인계 형식
PR 본문 HANDOFF와 `docs/status/branches/<브랜치>.md`에 같은 항목을 쓴다(템플릿: `docs/status/branches/README.md`).
목표 / 변경 파일 / 마지막 테스트(명령과 숫자) / 다음 테스트 / 수정 금지 범위 / 남은 문제·질문 / 갱신 시각(KST). PR에는 PC·모바일 캡처를 붙인다.
이어받는 쪽은 `git status`, `git log -5`, 인계 파일의 마지막 테스트를 먼저 다시 돌려 확인한 뒤 시작한다.

## 8. 메모리 위치와 쓰는 규칙
| 위치 | 내용 | 누가 쓰나 |
|---|---|---|
| `AGENTS.md` | 규칙·지도. 진행 상황 금지 | A1, 사람 승인 |
| `ARCHITECTURE.md` | 잘 안 바뀌는 구조·불변 조건 | A1(구조를 바꾼 레인이 PR에 수정안) |
| `docs/generated/codemap.md` | 줄 범위 코드맵 | `npm run codemap`만 |
| `docs/status/STATUS.md` | 현재 통합 현황 | A1만 |
| `docs/status/branches/*.md` | 브랜치별 인계 | 그 브랜치 담당만 |
| `docs/status/LESSONS.md` | 반복 실수 | 누구나 noted 추가, verified 승격은 A1 |
| `docs/decisions/NNNN-*.md` | ADR | 누구나 proposed 제출, active·superseded 변경은 A1 + 사람 승인 |
| `docs/plans/active/`, `docs/plans/completed/` | ExecPlan | 작업 담당, 완료 이동은 A1 |
| `docs/reports/` | 진단·측정 리포트 | 작성 담당, 사실만 |
- 숫자·경로는 확인한 것만 쓴다. 문서 속 경로는 `npm run check`가 실재 여부를 검사한다.
- 낡은 결정은 지우지 않고 superseded로 바꾸고 대체 ADR 번호를 적는다.

## 9. 알려진 문제
- 점수 코드 두 본: `scripts/seoul_score.mjs`(서버, `meta.json`의 `defaultPass` 계산에만 쓰임)와 `report.js` 점수 블록(화면). 진단(`docs/reports/score-diff-2026-12-12.md`) 결과 점수 식은 같고 기본 조건에서 1,242개 모두 차이 0(통과 379/379)이었다. 차이는 입력 경로에서 생긴다: 화면은 `PREFS.money`로 사용자 조건·생애최초·최근 실거래 기준가·가격 범위를 반영하고 서버는 늘 기본값이다. 화면 안에서도 `autoScore`(비교표·매수 평가)는 최소 면적 59 고정이라 #seoul 목록과 점수가 다를 수 있다. 두 파일의 "같은 코드" 주석은 현재 코드와 맞지 않는다. 처리 방향 미정(`docs/decisions/0004-score-single-source.md`, proposed). 결정 전에는 어느 쪽도 점수 결과를 바꾸지 않는다.
- `report.js` 주석이 저장소에 없는 파일을 참조한다: `CONTRACTS.md`, `lanes/v65/L65-data/SCORE_RULE.md`, `nm_map.js`, `mx_risk.js`, `patch.mjs`. 찾지 말 것(이전 작업 환경 파일). <!-- path-check: ignore -->
- 수집 워크플로는 테스트 파일 6개 중 3개만 돌린다. `floor_area`·`manual_bld`·`market_stats` 테스트는 `npm test`·`npm run check`로 돌린다.
