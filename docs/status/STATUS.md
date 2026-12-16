# STATUS: 현재 통합 현황

- 이 파일은 A1(오케스트레이터)만 갱신한다. 다른 에이전트는 자기 브랜치 인계 파일(`docs/status/branches/`)에 쓰고 A1에 알린다.
- 현재 섹션 하나만 둔다. 갱신할 때 이전 섹션은 지우지 말고 `docs/status/STATUS-history.md` 맨 위로 옮긴다(ADR 0006).
- 숫자는 실행한 명령과 함께 쓴다. 확인하지 않은 것은 '미확인'으로 쓴다.
- 템플릿: main(커밋, Pages 배포) / dev(커밋, main 대비 앞섬·뒤짐, 마지막 main→dev 병합) / 검사 숫자 / 진행 중 브랜치 표 / 릴리스 후보 / 승인 대기(사람) / 막힘 / 다음 할 일

## 2026-12-16 10:25 KST 기준, 출시 전 main→dev 동기화·브랜치 정리 (작성: A1 대행, WO-20261216-08)
- main: `8acf680`(봇 'data: refresh the report bundle', 2026-12-15). Pages 배포 마지막 성공 2026-12-15 15:55 UTC(schedule). 사람·에이전트 변경 없음.
- dev: `30794cc`(main→dev 직접 병합, DC-20261216-13 A). main 대비 앞섬 78 / 뒤짐 0(`git rev-list --left-right --count origin/main...origin/dev`). 마지막 main→dev 병합: 2026-12-16(`30794cc`, 봇 데이터 커밋 5개 `bc90eaa`~`8acf680`).
- 검사: dev push agent-check 성공(`30794cc`, https://github.com/Weilkod/apartment-comparison-report/actions/runs/49691313814). 병합 직전 로컬 `npm run check` PASS 6 FAIL 1(tests 70 pass 70 fail 0, FAIL은 [f] 금지 경로: 봇 생성물 16개, main→dev 동기화 예외가 없는 알려진 구조 문제).
- 2026-12-16: PR #16(STATUS 12-15) 병합 `724d15d`. 동기화 PR #17은 agent-check [f] 실패(score-snapshot·e2e 통과)로 DC-20261216-13 A에 따라 닫고 dev 직접 병합으로 대체.
- 브랜치 정리(DC-20261216-12 A): dev에 병합된 로컬 5개·원격 14개 삭제. 끝 커밋은 `docs/status/branches/agent-A1-status-1216.md`에 기록.

### 진행 중 브랜치
| 브랜치 | 작업 | 레인 | 상태 | 인계 파일 |
|---|---|---|---|---|
| agent/A1-status-1216 | 이 STATUS 갱신(DC-20261216-11 A) | A1 | 리뷰(사람 병합) | `docs/status/branches/agent-A1-status-1216.md` |
| agent/M-24-modules (PR #10) | M-24 report.js → js/ 모듈 19개 | A4 | 리뷰. DC-23대로 12-18 출시 뒤 병합, 그때 최신 dev 반영(`report-loader.js`, `decodeBoundaries:start/end` 표시 유지). AGENTS.md가 바뀌었으므로 report.js 언급 갱신은 `docs/agents/lanes.md` 기준 | agent/M-24-modules 브랜치의 `docs/status/branches/agent-M-24-modules.md` <!-- path-check: ignore --> |

### 이번 주 릴리스(G0, 2026-12-18) 후보
- dev의 #2~#5, #7~#9, #11~#16 + main→dev 병합. 화면 변화는 PR #12뿐(정비구역 경계 압축, 모양 변화 0, `report-loader.js?v=2`). PR #15는 CI·문서·E2E만 바꿈(Lighthouse 제거, E2E 핵심 2개, 하네스 문서 축소).
- 출시 확인: dev→main PR의 agent-check, 출시 직전 dev 최신 PR의 e2e(핵심 2개)·score-snapshot, 배포 뒤 운영 주소에서 후보 목록·비교 담기·`#projects` 정비구역 지도를 PC·모바일로 직접 확인. LHCI 수치는 쓰지 않는다(ADR 0006).
- 출시 직후 main `data.json`의 경계는 압축 전 형식일 수 있다. `report-loader.js`의 decodeBoundaries는 압축 형식이 아니면 그대로 넘기므로 화면은 같아야 한다. `#projects` 지도를 직접 확인한다.

### 승인 대기(사람)
1. G0 dev→main 릴리스(2026-12-18 금요일)
2. PR #10 병합(DC-23, 출시 뒤)
3. ADR 0004 질문 4개

### 발견(A1 확인 필요)
- 2026-12-14 main 데이터 score-diff에서 '화면 vs 서버(같은 입력)' 838개가 1점 이하 차이(통과 여부 차이 0). DC-36 A대로 출시 뒤 조사.
- Windows에서 `core.autocrlf=true`면 score-diff가 'report.js 끝 표지 없음'으로 멈춘다(LF 체크아웃에서는 정상).
- agent-check [f]에 main→dev 동기화 예외가 없어 동기화 PR은 항상 실패한다. 출시 뒤 예외 추가 예정(DC-20261216-13, 검사 변경이라 사용자 승인 필요).

### 다음 할 일(우선순위 순)
1. 금요일 G0: dev→main 릴리스 PR(사람 승인)
2. 출시 뒤 PR #10 병합(DC-23)
3. 출시 뒤 A3 후속: `report-loader.js` decodeBoundaries 실패 시 지도만 비게 try/catch(DC-20261214-40 A)
4. 출시 뒤 score-diff 838개 차이 원인 확인(DC-36 A)
5. 출시 뒤 agent-check [f] main→dev 동기화 예외 추가(DC-20261216-13, 사용자 승인 뒤)
