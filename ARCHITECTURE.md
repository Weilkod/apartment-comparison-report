# ARCHITECTURE.md

잘 안 바뀌는 구조와 불변 조건만 적는다. 줄 번호는 쓰지 않는다. 영역별 줄 범위는 `docs/generated/codemap.md`(`npm run codemap` 생성)를 본다.
규칙은 `AGENTS.md`, 현재 진행은 `docs/status/STATUS.md`.

## 한눈에
GitHub Actions가 공공 API(국토부 실거래, 건축HUB, 카카오, 서울 열린데이터, UPIS 등)에서 자료를 모아 `data/` 아래 원천 파일을 만들고, 매일 07:00 KST에 그것을 `data.json` 하나로 묶어 GitHub Pages에 배포한다.
브라우저는 `index.html`을 받고 `report-loader.js`가 `data.json`을 읽은 뒤 화면 모듈 `js/*.js`(예전 `report.js`), `market-stats.js`를 순서대로 붙인다. 서버도 빌드 도구도 없다. <!-- path-check: ignore -->
화면 계산(자금·점수·필터)은 모두 브라우저에서 사용자의 조건(`window.PREFS`)과 비교 단지 선택(`window.CMP`)으로 한다.

## 로드 순서
1. `index.html`: 화면 틀(섹션·입력칸·빈 슬롯). 인라인 스크립트 없음. 마지막에 `<script src="report-loader.js?v=1" defer>` 하나.
2. `report-loader.js`: `./data.json?v=<시각>`을 `cache: 'no-store'`로 fetch(20초 제한) → 형식 검사(`validate`) → `legacy.fragments`를 `[data-report-fragment]` 슬롯에 정화 후 삽입 → `window.REPORT_DATA`·`SEOUL_DATA`·`PJ_DATA` 설정 → 화면 모듈(`REPORT_MODULES` 목록)을 모두 받아 같은 작업 안에서 순서대로 실행 → `market-stats.js` 삽입. 실패하면 `#report-load`에 '다시 불러오기' 버튼.
3. 화면 모듈 `js/*.js`: 각 파일의 즉시 실행 함수(IIFE) 블록이 목록 순서대로 실행된다. 앞 블록이 만든 전역을 뒤 블록이 읽으므로 파일·블록 순서가 곧 의존 순서다. 로더는 파일마다 `<script>`를 만들어 넣되, 전부 받은 뒤 한 작업 안에서 연달아 넣어 예전 한 파일일 때처럼 파일 사이에 Promise 콜백·타이머가 끼지 않게 한다. 잡히지 않은 오류가 나면 뒤 파일은 실행하지 않는다(예전 한 파일과 같음).
4. `market-stats.js`: `#market-stats` 섹션(서울 시장 통계). `window.REPORT_DATA`만 읽는다.

## 코드맵 (화면 모듈 `js/`, 로드 순서)
예전 `report.js`(한 파일)를 M-24에서 영역별 파일로 나눴다. 내용은 한 글자도 바꾸지 않았고, 아래 순서대로 이어 붙이면 예전 `report.js`와 같다. <!-- path-check: ignore -->
| 파일 | 영역 | 하는 일 | 만드는 전역 | 쓰기 레인(M-24 이후) |
|---|---|---|---|---|
| `js/10-prefs.js` | 내 조건 상태 | 자금·조건·가중치 상태, 저장·공유 링크, 자금 계산 한 식 | `PREFS` | A4 |
| `js/15-legacy.js` | 예전 4개 단지 표 | `legacy.salesRows`로 고정 조사 표·평가 | `REPORT_ASSESS` | A4 |
| `js/20-nav.js` | 메뉴 | 2단 메뉴 강조·펼침 | - | A4 |
| `js/25-shared.js` | 신뢰·통근 공용 | 통근(네이버 실측 → 직선거리 추정), 근거 표시, 화면 도우미 | `TS`, `COMMUTE`, `BLDREF`, `CLX` | A4 |
| `js/30-cmp.js` | 비교 단지 | 선택 상태(최대 6, 최소 1), 선택 UI | `CMP` | A4 |
| `js/35-recommend.js` | 집중 비교 | `#recommend`, 내 매물 | `CMP_REC` | A4 |
| `js/38-childcare.js` | 어린이집 | 서울 어린이집 공시 | `CHILDCARE` | A4 |
| `js/40-seoul.js` | 점수 SD + 서울 후보 목록 | 후보 점수·필터·자금 계산(식은 `scripts/seoul_score.mjs`와 같고 입력은 PREFS 경로, ADR 0004), `#seoul` 표·카드, 가격 범위, 구 선택. 점수 블록과 목록이 한 IIFE라 한 파일 | `SD`, `SD_LIST`, `SD_GU` | 목록 A5, 점수 블록 A3 |
| `js/50-evaluate.js` | 평가·결론 | `#evaluate`, `#summary` | `CMP_EVAL` | A4 |
| `js/55-cmpv.js` | 섹션 공용 도우미 | 선택 단지 공용 도우미 | `CMPV` | A4 |
| `js/60-cmpmap.js` | 위치도 | SVG 개념 위치도, `#explore` | `CMPMAP` | A6 |
| `js/65-sections.js` | 섹션 자동 표 | `#price`·`#map`·`#life`·`#money` 등 선택 단지 표 | `CMP_MONEY` | A4(표는 A1이 A5와 조정) |
| `js/70-prefs-ui.js` | 조건 입력 | `#prefs` 입력 ↔ PREFS, 기존 입력칸 브리지 | - | A4 |
| `js/75-matrix.js` | 비교표 | 공용 계산·경고 규칙, `#matrix`, 결론 카드 | `MX` | A5 |
| `js/80-trust.js` | 리스크·갈아타기·결정 | 경고 배지, `#upgrade`, 섹션 보강, 결정 카드 | `TSR`, `TSUP`, `TSSEC`, `TSCARD` | A4 |
| `js/85-trend.js` | 시세 추세 | `#trendChart` | `TREND` | A6 |
| `js/88-projects.js` | 정비구역·지도 로더 | 레이어, 네이버 지도 스크립트 한 번만 로드(인증 실패 감지), `#projects` 지도·표 | `PJ`, `NVL`, `PJMAP` | A6 |
| `js/90-pobar.js` | 상단 단지 바 | 고정 비교 단지 바, 표 첫 열 고정 | `PO` | A4 |
| `js/95-nvmap.js` | 한눈에 지도 | `#nvMap` 네이버 Dynamic Map, 실패 시 SVG | `NVMAP` | A6 |

화면 모듈 규칙(M-24):
- 위치는 `js/`, 이름은 `두 자리 번호-영역.js`. 번호 순서 = 로드 순서. 새 모듈은 의존하는 전역을 만드는 파일보다 큰 번호로 넣고, 기존 번호 사이에 빈 번호를 쓴다.
- 로드 순서의 단일 원본은 `report-loader.js`의 `REPORT_MODULES` 목록. 파일을 더하거나 빼면 목록도 고친다(`scripts/report-modules.test.mjs`와 `npm run check` [a]가 목록과 `js/` 폴더가 다르면 실패).
- 모듈은 일반 스크립트(ES 모듈·번들러 아님)다. 최상위 `const`(예: `js/15-legacy.js`의 `rows`, `fmt`)는 뒤 모듈에서도 보이는 전역 이름이므로 다른 모듈에서 같은 이름을 최상위에 다시 선언하지 않는다.
- 파일은 `;` 줄과 빈 줄로 끝나고 다음 파일은 머리 주석부터 시작한다. 이어 붙인 글은 `scripts/diag/score-diff.mjs`가 점수 블록을 잘라 읽는 원본이다(`scripts/report-modules.mjs`).

데이터 스크립트(`scripts/`, Node 20~22, 의존 패키지 없음):
- `update_data.mjs`: 후보 수집. `seoul_score.mjs`, `trend.mjs`, `market_stats.mjs`, `manual_bld.mjs`, `floor_area.mjs`, `ps3_near.mjs`를 import.
- `market_history.mjs`, `market_periods.mjs`: 시장 장기·기간 집계. `update_childcare.mjs`: 어린이집. `update_projects.mjs`(+ `projects_lib.mjs`, `projects_shp.mjs`): 정비구역.
- `update-report-data.mjs`(루트): 원천 파일 → `data.json` 묶음. 원천별 sha256을 `sourceDigests`에 두고 바뀐 필드만 교체.
- `report-modules.mjs`: 화면 모듈 목록(`report-loader.js`의 `REPORT_MODULES`)과 이어 붙인 화면 코드. `agent-check.mjs`, `gen-codemap.mjs`, `diag/score-diff.mjs`가 같이 쓴다.

## 전역 객체 (공개 계약)
- 로더가 설정: `REPORT_DATA`(data.json 전체), `SEOUL_DATA`(= `.seoul`), `PJ_DATA`(= `.projects`)
- 다른 블록이 의존하는 핵심: `PREFS`(`get`, `set`, `reset`, `onChange`, `money(P)`, `budget()`), `CMP`(`ids`, `items()`, `add`, `remove`, `set`, `has`, `reset`, `onChange`, `ready`), `SD`, `MX`, `COMMUTE`, `CMPV`
- 나머지는 위 코드맵의 '만드는 전역'. 이름을 바꾸거나 지우지 않는다(M-24 모듈 분리 뒤에도 유지).

## 이벤트 (document에 발행)
| 이벤트 | 발행 | detail | 주요 구독 |
|---|---|---|---|
| `prefs:change` | PREFS | `{prefs, changed, src}` | 비교표, 결론 카드, 자금·평가 섹션 |
| `cmp:change` | CMP | 선택 id·항목 | 비교 섹션 전체 |
| `pj:data` | PJ | 정비구역 자료 준비됨 | 정비구역 지도·표 |
| `pj:toggle` | PJ | `{on}` | 위치도 레이어 |
그 밖에 기존 입력칸에 `input`·`change` 이벤트를 보내 예전 렌더를 다시 돌린다(브리지 방식).

## 저장 키 (localStorage)
| 키 | 내용 |
|---|---|
| `house-prefs-v1` | 내 조건(PREFS) |
| `house-cmp-v1` | 비교 단지 id 배열 |
| `house-my-listings-v1` | 내가 본 매물 |
| `house-seoul-gu-v1` | 서울 후보 구 선택 |
| `house-inspection-v1` | 임장 점검 |
구조를 바꾸면 이전 값을 읽는 변환 함수와 테스트를 함께 둔다.

## URL 파라미터
- `?p=`: 내 조건 공유(base64, 읽기 전용으로 열림)
- `?c=id1,id2`: 비교 단지(최대 6). localStorage보다 우선
- `#섹션id`: 섹션 이동. 로더가 데이터 로드 뒤 처음 해시로 다시 스크롤

## DOM 앵커
- 로더: `#report-load`, `[data-report-fragment]`(2곳), `#report-default-complexes`, `#report-data-date`
- 섹션 id: `prefs`, `seoul`, `explore`, `summary`, `matrixSec`, `nvMap`, `recommend`, `price`, `money`, `map`, `life`, `rebuild`, `projects`, `upgrade`, `evaluate`, `inspection`, `market-stats`, `sources`, `data`
- 주요 상자: `#sdList`, `#sdPr`, `#sdGu`, `#matrix`, `#autoMap`, `#cmpPick`, `#trendChart`, `#pjTable`. 상단 바 `#poBar`·`#pfBar`는 스크립트가 만든다.
섹션 id와 메뉴 링크(`#price` 등)는 외부 공유 주소에 쓰이므로 바꾸지 않는다.

## data.json 최상위 구조
| 키 | 내용 | 원천 |
|---|---|---|
| `version` | 항상 `1`. 로더·배포 검사가 확인 | - |
| `legacy` | 예전 4개 단지 고정 조사: `fragments`(HTML 조각), `salesRows`, `assessment`, `complexes`, `riverCoordinates`, `destinations`, `complexAliases`, `mapNotes`, `matrixNotes`, `volumeNotes` 등 | 수동(자동 갱신 없음) |
| `seoul` | `candidates`, `meta`, `naver`, `trend`, `childcare`, `market`, `marketHistory`, `marketPeriods` | `data/seoul/*.json` |
| `projects` | `zones`, `boundaries`, `meta` | `data/projects/*` |
| `sourceDigests` | 원천별 sha256 | `update-report-data.mjs` |

## 데이터 파이프라인과 워크플로 시간표 (KST, 매일)
| 시각 | 워크플로 | 하는 일 | 커밋 대상(main) |
|---|---|---|---|
| 05:00 | `update-data.yml` | 25개 구 실거래·건축물대장·카카오 위치, 후보·점수·추세·시장 통계 | `data/seoul/` 전체 |
| 05:20 | `update-market-history.yml` | 장기·기간 집계(테스트 먼저) | `market-history.json`, `market-periods.json`, `market-daily/` |
| 05:30 | `update-projects.yml` | 정비구역 경계·목록·단계(실패해도 이전 자료 유지) | `data/projects/` |
| 05:40 | `update-childcare.yml` | 어린이집 수집·좌표·후보별 집계(테스트 먼저) | `childcare.json`, `cache_childcare_geo.json` |
| 07:00 | `publish-pages.yml` | `update-report-data.mjs`로 `data.json` 갱신 커밋 → `node --check`·형식 검사 → Pages 배포. main push 때도 배포 | `data.json` |
수동 데이터: `data/seoul/commute_naver.json`(네이버 대중교통 평일 07:30 출발, 브라우저 조회), `data/seoul/manual_bld.json`(용적률·주차 조사값), `data/seoul/config.json`(수집 설정). 수집 시각은 cron 기준이며 실제 실행은 늦어질 수 있다.

## 불변 조건
1. 브라우저 데이터 입구는 `data.json` 하나다. 화면 코드는 다른 데이터 파일을 직접 fetch하지 않는다(분할은 M-06과 ADR로만).
2. `data.json`과 `data/` 생성물은 GitHub Actions만 커밋한다(ADR 0002).
3. 같은 입력이면 화면과 서버의 점수 결과가 같다(2026-12-12 진단: 기본 조건 1,242개 차이 0, `docs/reports/score-diff-2026-12-12.md`). 식이 두 파일에 있으므로 점수 영향 변경은 `node scripts/diag/score-diff.mjs`로 확인한다. 입력 경로 차이의 처리는 ADR 0004(proposed).
4. 전역 이름, 이벤트 이름, localStorage 키, URL 파라미터, 섹션 id는 공개 계약이다. 바꾸려면 ADR과 변환 함수가 필요하다.
5. 화면 모듈 로드 순서(`REPORT_MODULES`)와 파일 안 블록 순서는 의존 순서다. 전역을 쓰는 블록은 만드는 블록보다 뒤에 있어야 한다.
6. 외부 지도·API가 실패해도 화면은 동작한다(네이버 지도 실패 → SVG, 수집 실패 → 이전 자료 유지).
7. 비밀값은 Actions secrets에만 있다. 브라우저 코드에 있는 키는 공개 `ncpKeyId`뿐이며 등록 주소에서만 동작한다.
8. 로더가 넣는 `legacy.fragments` HTML은 스크립트·이벤트 속성을 지운 뒤 삽입한다. 이 정화를 우회하지 않는다.
