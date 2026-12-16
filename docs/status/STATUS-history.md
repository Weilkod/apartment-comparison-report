# STATUS 지난 기록

`docs/status/STATUS.md`에서 옮긴 지난 현황이다(최신이 위). 2026-12-15 WO-20261215-12로 STATUS.md에는 현재 섹션만 남기고 지난 기록은 이 파일로 옮긴다(ADR 0006). 내용은 고치지 않는다.

### 2026-12-15 22:15 KST 기준, 운영 체계 축소 병합·PR #6 닫음 (작성: A1 대행, WO-20261215-12)
- main: `14429c7`(봇 'data: refresh the report bundle', 2026-12-14). Pages 배포 마지막 성공 2026-12-14 09:51 UTC(schedule). 사람·에이전트 변경 없음.
- dev: `b3cb652`(PR #15 병합). main 대비 앞섬 75 / 뒤짐 0(`git rev-list --left-right --count origin/main...origin/dev`). 마지막 main→dev 병합: 2026-12-14(`60bbd37`).
- 검사: 병합 뒤 dev push agent-check 성공(`b3cb652`, https://github.com/Weilkod/apartment-comparison-report/actions/runs/49548212170). PR #15 최종 head `7709f32`에서 CI 3종 통과(check, e2e 4 passed, score-snapshot), 로컬 `npm run check` PASS 7 FAIL 0(tests 70 pass 70 fail 0).
- PR #15(운영 체계 축소, ADR 0006): 사용자 결정 DC-20261215-19 A(출시 전 병합)로 병합. A8 리뷰 APPROVE_WITH_NITS(blocking 0, 반영 후 PR 코멘트).
- PR #6(M-02 계측): 사용자 결정 DC-20261215-20 A로 닫음. 브랜치 `agent/M-02-analytics`는 남김(다시 열 수 있음).

#### 진행 중 브랜치
| 브랜치 | 작업 | 레인 | 상태 | 인계 파일 |
|---|---|---|---|---|
| agent/A1-status-1215 | 이 STATUS 갱신, ADR 0006 상태 확정 | A1 | 리뷰 | `docs/status/branches/agent-A1-status-1215.md` |
| agent/M-24-modules (PR #10) | M-24 report.js → js/ 모듈 19개 | A4 | 리뷰. DC-23대로 12-18 출시 뒤 병합, 그때 최신 dev 반영(`report-loader.js`, `decodeBoundaries:start/end` 표시 유지). AGENTS.md가 바뀌었으므로 report.js 언급 갱신은 `docs/agents/lanes.md` 기준 | agent/M-24-modules 브랜치의 `docs/status/branches/agent-M-24-modules.md` <!-- path-check: ignore --> |

#### 이번 주 릴리스(G0, 2026-12-18) 후보
- dev의 #2~#5, #7~#9, #11~#15 + main→dev 병합. 화면 변화는 PR #12뿐(정비구역 경계 압축, 모양 변화 0, `report-loader.js?v=2`). PR #15는 CI·문서·E2E만 바꿈(Lighthouse 제거, E2E 핵심 2개, 하네스 문서 축소).
- 출시 확인: dev→main PR의 agent-check, 출시 직전 dev 최신 PR의 e2e(핵심 2개)·score-snapshot, 배포 뒤 운영 주소에서 후보 목록·비교 담기·`#projects` 정비구역 지도를 PC·모바일로 직접 확인. LHCI 수치는 쓰지 않는다(ADR 0006).

#### 승인 대기(사람)
1. G0 dev→main 릴리스(2026-12-18 금요일)
2. PR #10 병합(DC-23, 출시 뒤)
3. ADR 0004 질문 4개

#### 발견(A1 확인 필요)
- 2026-12-14 main 데이터 score-diff에서 '화면 vs 서버(같은 입력)' 838개가 1점 이하 차이(통과 여부 차이 0). DC-36 A대로 출시 뒤 조사.
- Windows에서 `core.autocrlf=true`면 score-diff가 'report.js 끝 표지 없음'으로 멈춘다(LF 체크아웃에서는 정상).

#### 다음 할 일(우선순위 순)
1. 금요일 G0: dev→main 릴리스 PR(사람 승인)
2. 출시 뒤 PR #10 병합(DC-23)
3. 출시 뒤 A3 후속: `report-loader.js` decodeBoundaries 실패 시 지도만 비게 try/catch(DC-20261214-40 A)
4. 출시 뒤 score-diff 838개 차이 원인 확인(DC-36 A)

### 2026-12-15 21:55 KST 기준, 운영 체계 축소 PR 준비 (작성: A1 대행, WO-20261215-12)
- main: `14429c7`(봇 'data: refresh the report bundle', 2026-12-14). Pages 배포 마지막 성공 2026-12-14 09:51 UTC(schedule). 2026-12-15 수집·배포 예약 실행은 이 시각까지 아직 없음(평소 09~11시 UTC에 실행됨).
- dev: `1506a13`(PR #14 병합). main 대비 앞섬 71 / 뒤짐 0(`git rev-list --left-right --count origin/main...origin/dev`). 마지막 main→dev 병합: 2026-12-14(`60bbd37`).
- 검사: dev push agent-check 성공(`1506a13`, https://github.com/Weilkod/apartment-comparison-report/actions/runs/49296123335). `npm test` 파일 8개 tests 70 pass 70 fail 0(PR #14 브랜치 `npm run check`).
- 2026-12-14 병합: PR #12(M-07 경계 압축, `2d0af89`), PR #13(STATUS, `61d6ed4`), PR #14(ARCHITECTURE `?v=2`, `1506a13`). 각 PR에 A8 리뷰(APPROVE_WITH_NITS, blocking 0)와 대표 승인 기록.

#### 진행 중 브랜치
| 브랜치 | 작업 | 레인 | 상태 | 인계 파일 |
|---|---|---|---|---|
| agent/A1-ops-slim | 운영 체계 축소: Lighthouse CI 제거, E2E 5개 → 핵심 2개, AGENTS.md 축소·상세 이동, M-02 접음(ADR 0006) | A1 | 리뷰(사람 병합 결정) | `docs/status/branches/agent-A1-ops-slim.md` |
| agent/M-24-modules (PR #10) | M-24 report.js → js/ 모듈 19개 | A4 | 리뷰. DC-23대로 12-18 출시 뒤 병합, 그때 최신 dev 반영(`report-loader.js`, `decodeBoundaries:start/end` 표시 유지) | agent/M-24-modules 브랜치의 `docs/status/branches/agent-M-24-modules.md` <!-- path-check: ignore --> |
| agent/M-02-analytics (PR #6) | M-02 계측 준비 | A4(A1 대행) | 접음(사용 규모상 불필요, WO-20261215-12, ADR 0006). 병합 금지 유지 | PR #6 브랜치 안 |

#### 이번 주 릴리스(G0, 2026-12-18) 후보
- dev의 #2~#5, #7~#9, #11~#14 + main→dev 병합. 화면 변화는 PR #12뿐(정비구역 경계 압축, 모양 변화 0, `report-loader.js?v=2`).
- 출시 확인(LHCI 제거 뒤): dev→main PR의 agent-check, 배포 뒤 운영 주소에서 후보 목록·비교 담기·`#projects` 정비구역 지도를 PC·모바일로 직접 확인. dev→main PR에는 e2e·score-snapshot이 돌지 않으므로(`pull_request: dev`만) 출시 직전 dev 최신 PR의 결과를 근거로 쓴다.

#### 승인 대기(사람)
1. 운영 체계 축소 PR 병합(WO-20261215-12)
2. PR #10 병합(DC-23, 출시 뒤)
3. PR #6 닫기 여부(제안: 닫기. 브랜치는 남아 다시 열 수 있음)
4. ADR 0004 질문 4개, G0 릴리스(금요일)

#### 발견(A1 확인 필요)
- 2026-12-14 main 데이터 score-diff에서 '화면 vs 서버(같은 입력)' 838개가 1점 이하 차이(통과 여부 차이 0). DC-36 A대로 출시 뒤 조사.
- Windows에서 `core.autocrlf=true`면 score-diff가 'report.js 끝 표지 없음'으로 멈춘다(LF 체크아웃에서는 정상).

#### 다음 할 일(우선순위 순)
1. 금요일 G0: dev→main 릴리스 PR(사람 승인)
2. 출시 뒤 PR #10 병합(DC-23)
3. 출시 뒤 A3 후속: `report-loader.js` decodeBoundaries 실패 시 지도만 비게 try/catch(DC-20261214-40 A)
4. 출시 뒤 score-diff 838개 차이 원인 확인(DC-36 A)

### 2026-12-14 20:40 KST 기준, 2주차 main→dev 병합·M-07 시작 (작성: A1 대행, 코디네이터 배정 실행 세션 WO-20261214-26)
- main: `14429c7`(봇 'data: refresh the report bundle', 2026-12-14). 사람·에이전트 변경 없음.
- dev: `60bbd37`(main→dev 병합, 2026-12-14). 봇 데이터 커밋 15개(2026-12-12~14, 작성자 전부 github-actions[bot], 변경 파일 16개 모두 `data/seoul/`·`data/projects/` 생성물)를 충돌 없이 받았다. 병합 뒤 main 대비 뒤짐 0. 마지막 main→dev 병합: 2026-12-14.
- 검사: dev push agent-check 성공(https://github.com/Weilkod/apartment-comparison-report/actions/runs/49270714461). 병합 커밋 로컬 `npm run check`는 [f] 금지 경로 FAIL(병합으로 들어온 봇 생성물 16개, main→dev 병합에서는 예상된 결과)이고 나머지 PASS, `npm test` 파일 7개 tests 65 pass 65 fail 0.

#### 진행 중 브랜치
| 브랜치 | 작업 | 레인 | 상태 | 인계 파일 |
|---|---|---|---|---|
| agent/M-07-geo (PR #12) | M-07 정비구역 경계 무손실 압축(boundaries 1,917,181B → 274,016B, 구역 2,016 누락 0) | A3 | 병합 완료(2026-12-14 22:00 KST 갱신). 대표 육안 승인(DC-20261214-34 A), A8 리뷰 APPROVE_WITH_NITS(blocking 0, PR #12 코멘트), 병합 전 CI 5종 통과 → dev `2d0af89`. 병합 뒤 dev agent-check 성공(https://github.com/Weilkod/apartment-comparison-report/actions/runs/49291059392). 확인용 worktree·브랜치 정리 | agent/M-07-geo 브랜치의 `docs/status/branches/agent-M-07-geo.md` <!-- path-check: ignore --> |
| agent/A1-arch-loader-v2 (PR #14) | ARCHITECTURE.md 로드 순서의 `report-loader.js?v=1` → `?v=2`(M-07 뒷정리) | A1 | 리뷰 대기(DC-20261214-41). `npm run check` PASS 7·tests 70 pass, CI 5종 통과 | agent/A1-arch-loader-v2 브랜치의 `docs/status/branches/agent-A1-arch-loader-v2.md` <!-- path-check: ignore --> |
| agent/M-24-modules (PR #10) | M-24 report.js → js/ 모듈 19개 | A4 | 리뷰. 변경 없음(DC-23 미정, 병합·리베이스 보류) | agent/M-24-modules 브랜치의 `docs/status/branches/agent-M-24-modules.md` <!-- path-check: ignore --> |
| agent/M-02-analytics (PR #6) | M-02 계측 준비 | A4(A1 대행) | 막힘(G1 대기, 병합 금지) | PR #6 브랜치 안 |

#### 이번 주 릴리스(G0, 2026-12-18) 후보
- dev의 #2~#5, #7~#9, #11(문서·검사·테스트, 화면 변경 없음) + main→dev 병합 + PR #12(M-07, dev `2d0af89`, 화면 모양 변화 0, data.json 전송량 감소, `report-loader.js?v=2`).

#### 승인 대기(사람)
1. PR #10 병합 결정(DC-23)
2. PR #14 리뷰·병합(DC-20261214-41)
3. PR #12 A8 nit의 `report-loader.js` decodeBoundaries try/catch 적용 시점(DC-20261214-40, A3)
4. ADR 0004 질문 4개, G1(PR #6), M-01 동석, G0 릴리스(금요일)

#### 발견(A1 확인 필요)
- 2026-12-14 main 데이터로 score-diff를 돌리면 '화면 vs 서버(같은 입력)' 838개가 1점 이하 차이(미래가치 +0.15~0.23)다. 통과 여부 차이 0(377/377). 2026-12-12 진단(1,242개 차이 0)과 다르다. M-07과 무관(압축 전 묶음에서도 같음).
- Windows에서 전역 `core.autocrlf=true`면 score-diff가 'report.js 끝 표지 없음'으로 멈춘다(LF 체크아웃에서는 정상).
- `index.html`의 `report-loader.js?v=1` 고정: 로더를 바꾸는 릴리스(M-07, M-24) 때 캐시된 예전 로더가 남을 수 있다. → PR #12에서 `?v=2`로 올려 dev에 병합(DC-35). M-24 병합 때 다시 올릴지 확인.

#### 다음 할 일(우선순위 순)
1. PR #14 리뷰·병합(DC-20261214-41)
2. DC-23대로 출시 뒤 PR #10 처리(PR #12가 먼저 병합됐으므로 #10이 최신 dev로 `report-loader.js` rebase, 줄 겹침 없음. `decodeBoundaries:start/end` 표시 유지)
3. 금요일 G0: dev→main 릴리스 PR
4. score-diff 838개 차이 원인 확인

### 2026-12-13 12:46 KST 기준, 2주차 중간·코드 환경 인계 (작성: A1)
- main: `1e843ca`(봇 데이터 커밋), 사람·에이전트 변경 없음.
- dev: `9a8a258`(PR #9 병합) + 이 인계 PR. main의 봇 데이터 커밋 5개 이상 미반영(main→dev 병합 아직).
- 검사: PR #9 최종 커밋 545c964에서 agent-check(PASS 7, WARN 0, FAIL 0, tests 65 pass), e2e 10 passed, quality-report 경고 0.
- 작업 환경: 이 시점까지는 git push가 안 되는 브라우저 환경(GitHub 웹 업로드)에서 작업했다. 이후는 git이 되는 코드 환경에서 이어간다. 시작은 `docs/plans/active/HANDOFF-code-env.md`, 작업 목록은 `docs/plans/active/ROADMAP-v2.md`.

#### 진행 중 브랜치
| 브랜치 | 작업 | 레인 | 상태 | 인계 파일 |
|---|---|---|---|---|
| agent/M-24-modules (PR #10) | M-24 report.js → js/ 모듈 19개(글자 그대로) | A4 | 리뷰. CI 성공(agent-check FAIL 0·WARN 1, e2e 10 passed, 점수 1,242개 차이 0, LHCI 모바일 83·PC 72). 남음: A8 리뷰, AGENTS.md 경로 갱신(사람 승인), 캡처, 사람 병합 결정 | agent/M-24-modules 브랜치의 `docs/status/branches/agent-M-24-modules.md` <!-- path-check: ignore --> |
| agent/M-02-analytics (PR #6) | M-02 계측 준비 | A4(A1 대행) | 막힘(G1 대기, 병합 금지). Clarity IP 차단·GA4 내부 트래픽 필터 설정 완료 반영 | PR #6 브랜치 안 |
| agent/A1-handoff | 이 인계 문서 | A1 | 리뷰 | `docs/status/branches/agent-A1-handoff.md` |

#### 1주차 이후 끝난 일
- PR #9 병합(2026-12-13): STATUS 1주차 마감, LHCI 임계값 재보정(warn 유지, `docs/reports/lhci-calibration-2026-12-13.md`), E2E S4 단언 보강. 검증 실행 1회에서 PC warn 2건(성능 0.64, TBT 343ms), 병합 코멘트에 기록.

#### 승인 대기(사람)
1. ADR 0004 질문 4개 답변(`docs/decisions/0004-score-single-source.md`)
2. G1: PR #6 연결, CI 게이트 단계
3. M-01 대표 상담 동석
4. G0 dev→main 릴리스(금요일)
5. PR #10 병합 결정(화면 로딩 방식, publish-pages.yml 변경 포함)

#### 다음 할 일(우선순위 순)
1. PR #10 마무리(HANDOFF-code-env.md 2-1)
2. main→dev 병합
3. M-24 병합 뒤 M-05, M-15a, M-06(G2), M-07 병렬 시작
4. 사람 답 받는 대로 G1(PR #6), ADR 0004(M-04 1단계)

### 2026-12-13 12:30 KST 기준, 1주차 마감 (작성: A1)
- main: 최근 커밋 `1e843ca`(2026-12-12 20:43 KST, 봇 'data: refresh the report bundle'). 1주차에 사람·에이전트의 main 변경 없음.
- dev: 최근 커밋 `0ce04ba`(PR #8 병합). main 대비 앞섬 43 / 뒤짐 5(GitHub compare, main의 봇 데이터 커밋 5개 미반영). 마지막 main→dev 병합: 없음.
- 검사: dev push agent-check 성공(https://github.com/Weilkod/apartment-comparison-report/actions/runs/49058084747). E2E 10 passed / 0 skipped(5개 시나리오 x PC 1280·모바일 390, 커밋 b332cd4, https://github.com/Weilkod/apartment-comparison-report/actions/runs/49055619326). score-snapshot S0 1,242개 차이 0, 통과 379/379(PR #4 실행 https://github.com/Weilkod/apartment-comparison-report/actions/runs/49054087962). `npm test` 개수는 이번에 로그를 열지 못해 미확인.

#### 1주차 병합(→ dev)
| PR | 작업 | 레인 | 결과 |
|---|---|---|---|
| #2 | 하네스(규칙·메모리·인덱스·검사·CI) + 점수 차이 진단 + README 정정 | A1 | 병합 12-13 10:41 |
| #3 | M-03 UX 기준선(계측 설치 전) + 재측정 스크립트 | A1(대행) | 병합 12-13 11:23 |
| #4 | M-04 일부: 점수 스냅샷 차이 0 검사 + LHCI 보고 전용 워크플로 | A3(A1 대행) | 병합 12-13 11:11 |
| #5 | M-09 Playwright E2E 5개 시나리오 x PC·모바일 + e2e 워크플로 | A7(A1 대행) | 병합 12-13 11:23 |
| #7 | M-00 준비: 지도 로딩 방식 확인(지연 로딩, 정상) + NCP 콘솔 체크리스트 | A1 | 병합 12-13 11:12 |
| #8 | M-00 콘솔 확인 결과 | A1 | 병합 12-13 11:46 |

#### 진행 중 브랜치
| 브랜치 | 작업(M-xx) | 레인 | 상태 | 인계 파일 |
|---|---|---|---|---|
| agent/M-02-analytics (PR #6) | M-02 준비: analytics.js(ID 없으면 무동작) + 이벤트 사전·마스킹·고지 초안 | A4(A1 대행) | 막힘(G1 대기, 병합 금지) | PR #6 브랜치 안 |
| agent/M-24-modules | M-24 report.js 모듈 분리(2주차) | A4 | 작업 | 그 브랜치 안 |
| agent/W1-close | 1주차 마감: STATUS, LHCI 재보정, E2E S4 단언 보강 | A1 | 리뷰 | `docs/status/branches/agent-W1-close.md` |

#### 1주차 결과 숫자
- 기준선(M-03, 운영 사이트, `docs/reports/baseline-2026-12-13.md`): PSI 3회 중앙값 성능 모바일 87 / PC 72, 접근성 93 / 86. data.json 전송량 gzip 907KB(원본 5,718KB). 첫 화면 조작요소 PC 35 / 모바일 23. axe 위반 PC 5규칙 395노드(모바일 141노드). T5(결과 0건)는 가격 범위 0~0.5억으로 재현(M-09 S5).
- LHCI(M-04, GitHub 러너 localhost): PSI와 환경이 달라 따로 본다. 완료 6회 중앙값 성능 모바일 67.5 / PC 72, TBT 모바일 909ms / PC 210ms. 임계값을 이 값 기준으로 재보정 제안(`docs/reports/lhci-calibration-2026-12-13.md`, warn 유지).
- M-00 지도(`docs/agents/map-check.md`): 운영 사이트 지도는 지연 로딩, 실패 없음. NCP 새 Maps 상품, 이 계정이 대표 계정(무료 이용량 적용 대상), 키 일치. 사용량 2026-12-13 기준 당월 90회. 한도 일 200,000 / 월 5,000,000, 초과 사용 허용 안 함으로 변경.
- M-02 계정: GA4 속성·Clarity 프로젝트 준비 완료. 측정 ID와 프로젝트 ID는 PR #6의 docs/analytics.md에 있다(공개 가능 값). 내부 IP 제외 설정 완료(IP 값은 저장소에 쓰지 않는다). PR #6 문서의 'IP 차단 아직 안 함' 문구는 갱신 필요. index.html 연결은 G1 승인 뒤.

#### 이번 주 릴리스(G0) 후보
- dev의 #2~#5, #7, #8(문서·검사·테스트만, 화면 코드 변경 없음). main→dev 병합(봇 커밋 5개) 뒤 dev→main 릴리스 PR.

#### 승인 대기(사람)
1. ADR 0004 질문 4개 답변(`docs/decisions/0004-score-single-source.md`, 특히 생애최초 15억 초과 한도 정책). 답변 전 점수 결과를 바꾸는 작업 금지.
2. G1 승인: PR #6(M-02 계측) index.html 연결, LHCI·점수 검사를 warn에서 error로 올리기.
3. 대표 상담 동석(M-01): 관찰 양식·과업 초안은 준비됨(저장소 밖). 과업 정의 확정 뒤 기준선 T1~T5 재확인.
4. dev→main 릴리스(G0).

#### 막힘
- M-02: G1 대기. 다음 행동: 사람 승인 뒤 A4가 index.html 연결 PR.
- A8(다른 제공사 모델 리뷰어) 상시 운영이 안 돼 리뷰가 A1 판단에 기대고 있다.

#### 다음 할 일(우선순위 순)
1. M-24 모듈 분리(A4, 진행 중). 끝나면 `npm run codemap`, score-diff 차이 0, E2E 10개 통과 확인
2. main→dev 병합(봇 데이터 커밋 5개)
3. 이 PR(agent/W1-close) 리뷰·병합 뒤 LHCI warn 추이 2주 관찰
4. 사람 답변 받는 대로 ADR 0004, G1, M-01 진행


### 2026-12-12 KST 기준 (작성: 하네스 초안, A1이 확인 후 갱신)
- main: 최근 커밋 `a12614b`(2026-12-11, 봇 'data: refresh the report bundle'). 사람 커밋 마지막은 `2f17fb2`(2026-12-09, 서울 시장 통계 메뉴 복구).
- 브랜치: `main`, `dev`, `monthly-floor-area-csv` 존재. main 보호 규칙 미설정(GitHub API `protected: false`). dev와 main의 차이는 미확인.
- 하네스: AGENTS.md·ARCHITECTURE.md·docs/status·docs/decisions·docs/plans 초안 작성 단계, 아직 저장소에 없음. `package.json`이 없어 `npm run check`·`npm test`는 D2 산출물 반영 뒤 사용 가능.
- 테스트: `scripts/*.test.mjs` 6개 파일, test 60개. 수집 워크플로에서 도는 것은 40개(update_childcare 23, market_history 10, market_periods 7). 전체 실행 결과는 미확인.
- 데이터(2026-12-11 meta.json): 후보 1,242개, 네이버 통근 실측 1,239개 단지, 수집 가격 범위 1억~100억(config.json).
- 점수 진단(`docs/reports/score-diff-2026-12-12.md`): 화면·서버 점수 식은 같고 기본 조건 1,242개 차이 0, 통과 379/379. 차이는 입력 경로(PREFS 자금·생애최초·최근 실거래 기준가·가격 범위)와 화면 안 `autoScore` 최소 면적 59 고정에서 생김. 서버 점수는 `meta.json` `defaultPass`에만 쓰임. 처리 방향은 ADR 0004(proposed), 사람 결정 질문 4개 대기.
- 그 밖의 알려진 문제: README 낡은 사실(수정본 초안 있음).
- 다음 할 일: 1. 사람이 main 보호 규칙 설정 2. 하네스 PR(dev) 3. ADR 0004의 질문 4개에 사람 답변 받기(특히 생애최초 15억 초과 한도 정책) 4. M-04 착수
