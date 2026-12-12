# LESSONS: 반복 실수 기록

같은 실수를 두 번 하지 않으려고 적는다. 규칙이 아니라 사례 모음이다. 굳어진 교훈만 A1이 AGENTS.md 규칙으로 올린다.

## 쓰는 규칙
- 누구나 `noted` 상태로 추가한다. 항목마다 실제 사례 1개(파일:줄, 커밋, 명령 결과 중 하나)를 반드시 붙인다. 사례 없는 일반론은 쓰지 않는다.
- A1이 같은 실수가 다시 나왔거나 사례를 직접 확인하면 `verified`로 바꾸고 확인 날짜를 쓴다.
- `verified` 항목이 AGENTS.md 규칙이 되면 `promoted(AGENTS.md 4-n)`으로 표시하고 남겨 둔다.
- 틀린 항목은 지우지 말고 `withdrawn`과 이유를 쓴다.
- 형식: `### L-번호 제목` / 상태 / 사례 / 교훈(한 문장) / 기록일

## 항목

### L-001 "같은 코드" 주석은 검증 없이는 믿지 않는다
- 상태: noted (2026-12-12)
- 사례: `scripts/seoul_score.mjs` 1-2줄은 "index.html에 export만 뺀 사본"이 있다고 적지만 사본은 `report.js` #seoul 블록에 있다(`report.js` 538줄). 사전 진단은 이를 보고 두 점수가 "이미 달라짐"이라고 적었으나, 실제로 돌려 보니 식은 같고 기본 조건에서 1,242개 차이 0이었다. 차이는 입력 경로(`PREFS.money`, 기준가, 가격 범위, `autoScore` 최소 면적 59 고정)에서만 생긴다(`docs/reports/score-diff-2026-12-12.md`).
- 교훈: 코드 두 본의 같음·다름은 주석이나 코드 읽기로 단정하지 말고 같은 데이터로 돌려 비교한다(`node scripts/diag/score-diff.mjs <data.json> --repo .`, ADR 0004).

### L-002 문서 속 숫자와 버전은 코드 변경을 따라가지 않는다
- 상태: noted (2026-12-12)
- 사례: README는 수집 가격 범위를 "9억~12억", 현재 운영본을 "v6-5", 네이버 통근 실측을 "154개 단지"로 적었지만, `data/seoul/config.json`은 `priceFloorManwon` 10000·`priceCeilingManwon` 1000000(1억~100억, 커밋 c0b16f0 v7), `commute_naver.json`은 1,250개 단지였다.
- 교훈: 문서의 숫자는 출처 파일을 함께 적고, 바꿀 때 같은 PR에서 문서도 고친다. 경로는 `npm run check`가 검사한다.

### L-003 없는 파일을 가리키는 주석
- 상태: noted (2026-12-12)
- 사례: `report.js` 2줄 `CONTRACTS.md`, 599줄 `lanes/v65/L65-data/SCORE_RULE.md`, 1061줄 `nm_map.js` 참조. 저장소에 없다(이전 작업 환경의 파일). <!-- path-check: ignore -->
- 교훈: 저장소 밖 작업 파일을 주석에 참조하지 않는다. 규칙·계약은 저장소 안 문서(ARCHITECTURE.md, ADR)에 둔다.

### L-004 진단 수치도 다시 재야 한다
- 상태: noted (2026-12-12)
- 사례: 사전 진단은 `report.js`를 2,099줄로 적었으나 다시 세어 보니 2,173줄이었다(파일 끝 줄바꿈 기준). 영역 경계도 몇 줄씩 달랐다.
- 교훈: 줄 수·줄 범위는 손으로 옮겨 적지 말고 `npm run codemap` 결과를 참조한다.

### L-005 테스트가 있어도 CI에서 안 돌면 없는 것과 같다
- 상태: noted (2026-12-12)
- 사례: `scripts/*.test.mjs` 6개 파일 60개 test 중 `floor_area`(6)·`manual_bld`(9)·`market_stats`(5) 20개는 어떤 워크플로에서도 실행되지 않는다(`.github/workflows/*.yml` 확인).
- 교훈: 새 테스트 파일은 `npm test` 전체 실행 경로에 들어가는지 확인한다.
