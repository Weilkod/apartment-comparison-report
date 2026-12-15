# 에이전트 작업 참고(상세)

AGENTS.md에서 옮긴 상세 규칙이다(2026-12-15 WO-20261215-12, ADR 0006). 내용은 그대로이고, 완료 기준 세부(LHCI 삭제, E2E 축소, 옛 기준 한 줄 보존)와 인계 형식의 캡처 범위(화면이 바뀌는 PR만)만 바꿨다. 명령 전체·완료 기준 세부·인계 형식·메모리 위치·알려진 문제가 필요할 때 읽는다.

## 명령(전체)
| 명령 | 하는 일 |
|---|---|
| `npm run check` | `node scripts/agent-check.mjs`: 브라우저 JS `node --check`, 전체 `node --test`, 작은 JSON 파싱, AGENTS.md 줄 수·문서 속 경로 실재 검사, 금지 경로 변경 검사. 커밋·PR 전 필수 |
| `npm test` | `node --test scripts/*.test.mjs` 전체 |
| `npm run codemap` | `node scripts/gen-codemap.mjs` → `docs/generated/codemap.md` 재생성. 손으로 고치지 않는다 |
| `node scripts/diag/score-diff.mjs <data.json> --repo .` | 화면(`report.js`)과 서버(`scripts/seoul_score.mjs`) 점수를 시나리오별로 비교. 점수 식·입력 경로(PREFS 자금, 기준가, 가격 범위, 최소 면적)를 건드리는 변경 전후에 실행 |
| 로컬 미리보기 | `python -m http.server <포트>`(A4 5174, A5 5175, A6 5176, A7 5177). `file://`로 열지 않는다 |
| 데이터 묶음 확인 | `node update-report-data.mjs`는 로컬 확인용. 결과 `data.json`은 커밋하지 않는다 |

Claude는 편집 뒤 `scripts/hooks/post-edit.mjs`가 자동 실행되고 권한은 `.claude/settings.json`을 따른다. PR(→ dev, → main)마다 `.github/workflows/agent-check.yml`이 `npm run check`를 돌린다.

## 완료 기준(DoD, 모든 PR) 세부
AGENTS.md 5절이 원본이다. 2026-12-15 WO-20261215-12로 LHCI 항목을 뺐고 E2E는 핵심 흐름 2개(`tests/e2e/core.spec.mjs`)만 본다(ADR 0006).
1. `npm run check` 통과(`node --check`, `node --test` 전체), PR CI의 score-snapshot 차이 0
2. PR CI e2e 통과(핵심 흐름 2개 x PC·모바일)
3. 개인정보 검사: 금액 원값·`?c=`·`?p=` 외부 전송 0
4. 인계 파일 갱신 + PR 본문 HANDOFF
5. A8 리뷰 승인, 해당 승인 게이트 통과
하나라도 빠지면 '리뷰' 상태로 두고 병합하지 않는다. "완료"라고 쓸 때는 실행한 명령과 결과 숫자를 함께 쓴다(예: `npm test` pass 60, fail 0).
- 옛 기준(2026-12-15 이전): 2번이 "Playwright E2E 통과, 시각 회귀는 의도한 변경만(M-09 이후)", 별도로 "LHCI 현재 단계 임계값 통과(M-04 이후)"가 있었다.

## 인계 형식
PR 본문 HANDOFF와 `docs/status/branches/<브랜치>.md`에 같은 항목을 쓴다(템플릿: `docs/status/branches/README.md`).
목표 / 변경 파일 / 마지막 테스트(명령과 숫자) / 다음 테스트 / 수정 금지 범위 / 남은 문제·질문 / 갱신 시각(KST). 화면이 바뀌는 PR에는 PC·모바일 캡처를 붙인다.
이어받는 쪽은 `git status`, `git log -5`, 인계 파일의 마지막 테스트를 먼저 다시 돌려 확인한 뒤 시작한다.

## 메모리 위치와 쓰는 규칙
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


## 알려진 문제
- 점수 코드 두 본: `scripts/seoul_score.mjs`(서버, `meta.json`의 `defaultPass` 계산에만 쓰임)와 `report.js` 점수 블록(화면). 진단(`docs/reports/score-diff-2026-12-12.md`) 결과 점수 식은 같고 기본 조건에서 1,242개 모두 차이 0(통과 379/379)이었다. 차이는 입력 경로에서 생긴다: 화면은 `PREFS.money`로 사용자 조건·생애최초·최근 실거래 기준가·가격 범위를 반영하고 서버는 늘 기본값이다. 화면 안에서도 `autoScore`(비교표·매수 평가)는 최소 면적 59 고정이라 #seoul 목록과 점수가 다를 수 있다. 두 파일의 "같은 코드" 주석은 현재 코드와 맞지 않는다. 처리 방향 미정(`docs/decisions/0004-score-single-source.md`, proposed). 결정 전에는 어느 쪽도 점수 결과를 바꾸지 않는다.
- `report.js` 주석이 저장소에 없는 파일을 참조한다: `CONTRACTS.md`, `lanes/v65/L65-data/SCORE_RULE.md`, `nm_map.js`, `mx_risk.js`, `patch.mjs`. 찾지 말 것(이전 작업 환경 파일). <!-- path-check: ignore -->
- 수집 워크플로는 테스트 파일 6개 중 3개만 돌린다. `floor_area`·`manual_bld`·`market_stats` 테스트는 `npm test`·`npm run check`로 돌린다.
