# agent/M-07-geo

- 작업: M-07 정비구역 경계 경량화 / 레인: A3 / 계획: `docs/plans/active/ROADMAP-v2.md`(M-07 행)
- 갱신 시각: 2026-12-14 20:20 KST / 작성: Claude Opus 5.5(코디네이터 배정 실행 세션, WO-20261214-26)

## 현재
### 목표
화면이 받는 정비구역 경계(`data.json`의 `projects.boundaries`)를 400KB 이하로 줄인다. 구역 누락 0, 화면 모양 변화 0, 원본 `data/projects/boundaries.geojson`은 그대로 둔다. 끝 조건: 아래 검사 숫자 + 대표 육안 승인.

### 방법
- 단순화(Douglas-Peucker)는 쓰지 않았다. GeoJSON 그대로는 허용 오차 8m에서도 약 1MB이고 구역 26개가 사라졌다(측정값은 아래).
- 대신 무손실 압축: 좌표(이미 소수 5자리 격자)를 1e5배 정수 차이값으로 바꿔 Google polyline 방식 문자열로 적고, 닫는 점과 화면이 안 쓰는 속성(name·type·stage·areaM2, 같은 값이 `projects.zones`에 있음)은 뺀다. 형식 이름 `polyline5`.
- 압축은 묶음을 만들 때(`update-report-data.mjs`)만 하고, 브라우저는 `report-loader.js`가 받은 직후 예전과 같은 GeoJSON으로 푼다. `report.js`(A4)·수집 스크립트·원본 파일은 바꾸지 않았다.
- 안전장치: 압축 뒤 다시 풀어 원본과 zoneId·도형 종류·좌표를 모두 비교하고, 하나라도 다르면 원본 GeoJSON을 그대로 넣는다(경고만 출력). 압축 형식이 아닌 값은 디코더가 그대로 통과시켜 예전 `data.json`과도 호환된다.

### 변경 파일
- `scripts/projects_lite.mjs`(새 파일): 인코더·디코더·비교·`liteBoundaries`(검증 후 압축본 또는 원본)
- `scripts/projects_lite.test.mjs`(새 파일): 테스트 5개. 무손실, 압축 불가 입력 4종은 원본 유지, 예전 형식 통과, 로더 디코더와 scripts 디코더 결과 일치, 실데이터 400KB 이하·구역 누락 0·좌표 무손실
- `update-report-data.mjs`: `projects.boundaries`에 압축본 저장. digest 뒤에 `:polyline5`를 붙여 원본이 그대로여도 첫 실행에서 형식을 바꿔 넣는다(되돌리면 digest가 달라져 원본 GeoJSON으로 다시 들어간다)
- `report-loader.js`: `decodeBoundaries` 추가(`// decodeBoundaries:start/end` 표시 사이, 테스트가 이 부분을 꺼내 실행), `res.json()` 직후 한 줄로 풀기
- `docs/generated/codemap.md`: `npm run codemap` 재생성(report-loader.js 줄 범위)

### 측정(2026-12-14 main 데이터, `14429c7`)
| 대상 | 원본 | 압축 후 |
|---|---|---|
| boundaries(원본 JSON 바이트) | 1,917,181 | 274,016(-86%) |
| boundaries(gzip -9) | 308,939 | 123,387(-60%) |
| data.json 전체(바이트) | 5,840,507 | 4,197,352(-28%) |
| data.json 전체(gzip -6) | 885,851 | 698,433(-21%) |
| 구역 수 / 좌표 점 | 2,016 / 70,529 | 2,016 / 70,529(같음) |

참고(쓰지 않은 방법, 단순화 + 일반 GeoJSON): 허용 오차 3m 1,473,444B(구역 1개 사라짐), 5m 1,214,616B(3개), 8m 1,015,460B(26개).

### 마지막 테스트
- `npm run check`: 통과(PASS 7, WARN 0, FAIL 0). [b] 파일 8개, tests 70, pass 70, fail 0
- `node --test scripts/projects_lite.test.mjs`: pass 5, fail 0
- 묶음: `git show origin/main:data.json > data.json` 뒤 `node update-report-data.mjs` → Updated, 두 번째 실행 unchanged(멱등). 경계 외 필드(version·legacy·seoul·projects.zones·projects.meta)는 압축 전 묶음과 같음
- 점수: `node scripts/diag/score-diff.mjs <data.json> --repo <LF 체크아웃>`를 압축 전·후 묶음으로 실행, 출력 파일이 바이트 단위로 같음(`cmp` 동일). score-diff·`scripts/seoul_score.mjs`는 `projects`를 읽지 않는다
- 화면(로컬 Playwright, 네이버 지도 차단, 압축 전·후 data.json을 같은 페이지에 주입): PJ 구역 2,016개, 도형 해시 같음, 후보 300개 `PJ.near(it,2)` 결과 해시 같음, `#projects` 캡처 PC 1280·모바일 390 모두 바이트 단위로 같음
- E2E(로컬, 압축된 data.json, `CI=1 npx playwright test`): 10 passed(38.6초). 로컬은 Playwright 1.66.0. CI 고정 버전 1.49.1은 이 PC의 Node 24에서 `--list`조차 끝나지 않고 멈춰 쓰지 못했다(CI는 Node 22라 해당 없음)

### 다음 테스트
- PR CI: agent-check, e2e(고정 스냅샷 data.json이라 압축 경로는 안 탄다. 디코더 통과 경로 확인용), score-snapshot
- 릴리스 뒤 운영: publish-pages 실행 로그에 '정비구역 경계 압축 안 함' 경고가 없는지, Pages의 `data.json`에서 `projects.boundaries.encoding`이 `polyline5`인지, #projects 지도가 그려지는지

### 수정 금지 범위
- `data/projects/`(원본 경계 포함, 봇 생성물), `scripts/update_projects.mjs`(수집 결과 형식 그대로)
- `report.js`(A4 레인, PR #10 진행 중). 화면이 받는 `PJ_DATA.boundaries`의 모양은 예전 GeoJSON 그대로 유지
- `data.json` 최상위 구조(이번 변경은 `projects.boundaries` 내부만)

### 남은 문제·질문
- 대표 육안 승인(ROADMAP 완료 기준). 모양 변화는 0이고 캡처 해시도 같다. 확인 위치는 #projects 정비구역 지도
- PR #10(M-24)과 `report-loader.js`가 겹친다. 이 PR은 함수 하나 추가(validate 앞)와 `res.json()` 직후 한 줄이고, PR #10은 모듈 목록·실행 부분이라 줄은 겹치지 않는다. 늦게 병합되는 쪽이 rebase한다
- 캐시: `index.html`이 `report-loader.js?v=1`로 고정이라 릴리스 직후 예전 로더가 캐시에 남으면 새 data.json의 경계를 못 읽는다. 이 경우 화면은 멈추지 않고 정비구역 지도만 비어 보인다(예전 report.js가 `f.properties` 없는 항목을 건너뜀). 확실히 하려면 A4가 `?v=` 값을 올려야 한다(A1 조정 필요)
- 발견(이 작업과 무관): 이 PC는 전역 `core.autocrlf=true`라 작업 트리가 CRLF다. 그래서 `scripts/diag/score-diff.mjs`가 'report.js 끝 표지 없음'으로 멈춘다. LF 체크아웃 worktree에서는 정상
- 발견(이 작업과 무관): 2026-12-14 main 데이터로 score-diff를 돌리면 '화면 vs 서버(같은 입력)' 838개가 차이 1점 이하(미래가치 +0.15~0.23)다. 압축 전 묶음(dev 코드)에서도 같다. 통과 여부 차이 0(377/377). 2026-12-12 진단(1,242개 차이 0)과 달라졌으므로 A1 확인 필요

## 기록
- 2026-12-14 20:20 M-07 시작·구현. 무손실 polyline5 압축, 테스트 5개, 로컬 화면 비교 동일
