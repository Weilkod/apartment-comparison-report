# STATUS: 현재 통합 현황

- 이 파일은 A1(오케스트레이터)만 갱신한다. 다른 에이전트는 자기 브랜치 인계 파일(`docs/status/branches/`)에 쓰고 A1에 알린다.
- 현재 섹션 하나만 둔다. 갱신할 때 이전 섹션은 지우지 말고 `docs/status/STATUS-history.md` 맨 위로 옮긴다(ADR 0006).
- 숫자는 실행한 명령과 함께 쓴다. 확인하지 않은 것은 '미확인'으로 쓴다.
- 템플릿: main(커밋, Pages 배포) / dev(커밋, main 대비 앞섬·뒤짐, 마지막 main→dev 병합) / 검사 숫자 / 진행 중 브랜치 표 / 릴리스 후보 / 승인 대기(사람) / 막힘 / 다음 할 일

## 2026-12-15 22:15 KST 기준, 운영 체계 축소 병합·PR #6 닫음 (작성: A1 대행, WO-20261215-12)
- main: `14429c7`(봇 'data: refresh the report bundle', 2026-12-14). Pages 배포 마지막 성공 2026-12-14 09:51 UTC(schedule). 사람·에이전트 변경 없음.
- dev: `b3cb652`(PR #15 병합). main 대비 앞섬 75 / 뒤짐 0(`git rev-list --left-right --count origin/main...origin/dev`). 마지막 main→dev 병합: 2026-12-14(`60bbd37`).
- 검사: 병합 뒤 dev push agent-check 성공(`b3cb652`, https://github.com/Weilkod/apartment-comparison-report/actions/runs/49548212170). PR #15 최종 head `7709f32`에서 CI 3종 통과(check, e2e 4 passed, score-snapshot), 로컬 `npm run check` PASS 7 FAIL 0(tests 70 pass 70 fail 0).
- PR #15(운영 체계 축소, ADR 0006): 사용자 결정 DC-20261215-19 A(출시 전 병합)로 병합. A8 리뷰 APPROVE_WITH_NITS(blocking 0, 반영 후 PR 코멘트).
- PR #6(M-02 계측): 사용자 결정 DC-20261215-20 A로 닫음. 브랜치 `agent/M-02-analytics`는 남김(다시 열 수 있음).

### 진행 중 브랜치
| 브랜치 | 작업 | 레인 | 상태 | 인계 파일 |
|---|---|---|---|---|
| agent/A1-status-1215 | 이 STATUS 갱신, ADR 0006 상태 확정 | A1 | 리뷰 | `docs/status/branches/agent-A1-status-1215.md` |
| agent/M-24-modules (PR #10) | M-24 report.js → js/ 모듈 19개 | A4 | 리뷰. DC-23대로 12-18 출시 뒤 병합, 그때 최신 dev 반영(`report-loader.js`, `decodeBoundaries:start/end` 표시 유지). AGENTS.md가 바뀌었으므로 report.js 언급 갱신은 `docs/agents/lanes.md` 기준 | agent/M-24-modules 브랜치의 `docs/status/branches/agent-M-24-modules.md` <!-- path-check: ignore --> |

### 이번 주 릴리스(G0, 2026-12-18) 후보
- dev의 #2~#5, #7~#9, #11~#15 + main→dev 병합. 화면 변화는 PR #12뿐(정비구역 경계 압축, 모양 변화 0, `report-loader.js?v=2`). PR #15는 CI·문서·E2E만 바꿈(Lighthouse 제거, E2E 핵심 2개, 하네스 문서 축소).
- 출시 확인: dev→main PR의 agent-check, 출시 직전 dev 최신 PR의 e2e(핵심 2개)·score-snapshot, 배포 뒤 운영 주소에서 후보 목록·비교 담기·`#projects` 정비구역 지도를 PC·모바일로 직접 확인. LHCI 수치는 쓰지 않는다(ADR 0006).

### 승인 대기(사람)
1. G0 dev→main 릴리스(2026-12-18 금요일)
2. PR #10 병합(DC-23, 출시 뒤)
3. ADR 0004 질문 4개

### 발견(A1 확인 필요)
- 2026-12-14 main 데이터 score-diff에서 '화면 vs 서버(같은 입력)' 838개가 1점 이하 차이(통과 여부 차이 0). DC-36 A대로 출시 뒤 조사.
- Windows에서 `core.autocrlf=true`면 score-diff가 'report.js 끝 표지 없음'으로 멈춘다(LF 체크아웃에서는 정상).

### 다음 할 일(우선순위 순)
1. 금요일 G0: dev→main 릴리스 PR(사람 승인)
2. 출시 뒤 PR #10 병합(DC-23)
3. 출시 뒤 A3 후속: `report-loader.js` decodeBoundaries 실패 시 지도만 비게 try/catch(DC-20261214-40 A)
4. 출시 뒤 score-diff 838개 차이 원인 확인(DC-36 A)
