# STATUS: 현재 통합 현황

- 이 파일은 A1(오케스트레이터)만 갱신한다. 다른 에이전트는 자기 브랜치 인계 파일(`docs/status/branches/`)에 쓰고 A1에 알린다.
- 지난 내용은 지우지 말고 맨 아래 '지난 기록'으로 옮긴다(최근 4주만 유지, 그 이전은 주간 보고로 요약).
- 숫자는 실행한 명령과 함께 쓴다. 확인하지 않은 것은 '미확인'으로 쓴다.

## 템플릿
```
## YYYY-MM-DD HH:MM KST 기준 (작성: A1)
- main: <최근 커밋 해시> (<봇/사람>), Pages 배포: <성공/실패, 시각>
- dev: <최근 커밋 해시>, main 대비 <앞섬 n / 뒤짐 n>, 마지막 main→dev 병합: <날짜>
- 검사: `npm run check` <통과/실패>, `npm test` pass <n> fail <n>
- 진행 중 브랜치:
  | 브랜치 | 작업(M-xx) | 레인 | 상태(작업/리뷰/병합 대기/막힘) | 인계 파일 |
- 이번 주 릴리스(G0) 후보: <PR 번호와 한 줄 요약>
- 승인 대기(사람): <게이트, 무엇을, 누구에게>
- 막힘: <무엇 때문에, 다음 행동>
- 다음 할 일(우선순위 순): 1. 2. 3.
```

## 2026-12-13 12:30 KST 기준, 1주차 마감 (작성: A1)
- main: 최근 커밋 `1e843ca`(2026-12-12 20:43 KST, 봇 'data: refresh the report bundle'). 1주차에 사람·에이전트의 main 변경 없음.
- dev: 최근 커밋 `0ce04ba`(PR #8 병합). main 대비 앞섬 43 / 뒤짐 5(GitHub compare, main의 봇 데이터 커밋 5개 미반영). 마지막 main→dev 병합: 없음.
- 검사: dev push agent-check 성공(https://github.com/Weilkod/apartment-comparison-report/actions/runs/49058084747). E2E 10 passed / 0 skipped(5개 시나리오 x PC 1280·모바일 390, 커밋 b332cd4, https://github.com/Weilkod/apartment-comparison-report/actions/runs/49055619326). score-snapshot S0 1,242개 차이 0, 통과 379/379(PR #4 실행 https://github.com/Weilkod/apartment-comparison-report/actions/runs/49054087962). `npm test` 개수는 이번에 로그를 열지 못해 미확인.

### 1주차 병합(→ dev)
| PR | 작업 | 레인 | 결과 |
|---|---|---|---|
| #2 | 하네스(규칙·메모리·인덱스·검사·CI) + 점수 차이 진단 + README 정정 | A1 | 병합 12-13 10:41 |
| #3 | M-03 UX 기준선(계측 설치 전) + 재측정 스크립트 | A1(대행) | 병합 12-13 11:23 |
| #4 | M-04 일부: 점수 스냅샷 차이 0 검사 + LHCI 보고 전용 워크플로 | A3(A1 대행) | 병합 12-13 11:11 |
| #5 | M-09 Playwright E2E 5개 시나리오 x PC·모바일 + e2e 워크플로 | A7(A1 대행) | 병합 12-13 11:23 |
| #7 | M-00 준비: 지도 로딩 방식 확인(지연 로딩, 정상) + NCP 콘솔 체크리스트 | A1 | 병합 12-13 11:12 |
| #8 | M-00 콘솔 확인 결과 | A1 | 병합 12-13 11:46 |

### 진행 중 브랜치
| 브랜치 | 작업(M-xx) | 레인 | 상태 | 인계 파일 |
|---|---|---|---|---|
| agent/M-02-analytics (PR #6) | M-02 준비: analytics.js(ID 없으면 무동작) + 이벤트 사전·마스킹·고지 초안 | A4(A1 대행) | 막힘(G1 대기, 병합 금지) | PR #6 브랜치 안 |
| agent/M-24-modules | M-24 report.js 모듈 분리(2주차) | A4 | 작업 | 그 브랜치 안 |
| agent/W1-close | 1주차 마감: STATUS, LHCI 재보정, E2E S4 단언 보강 | A1 | 리뷰 | `docs/status/branches/agent-W1-close.md` |

### 1주차 결과 숫자
- 기준선(M-03, 운영 사이트, `docs/reports/baseline-2026-12-13.md`): PSI 3회 중앙값 성능 모바일 87 / PC 72, 접근성 93 / 86. data.json 전송량 gzip 907KB(원본 5,718KB). 첫 화면 조작요소 PC 35 / 모바일 23. axe 위반 PC 5규칙 395노드(모바일 141노드). T5(결과 0건)는 가격 범위 0~0.5억으로 재현(M-09 S5).
- LHCI(M-04, GitHub 러너 localhost): PSI와 환경이 달라 따로 본다. 완료 6회 중앙값 성능 모바일 67.5 / PC 72, TBT 모바일 909ms / PC 210ms. 임계값을 이 값 기준으로 재보정 제안(`docs/reports/lhci-calibration-2026-12-13.md`, warn 유지).
- M-00 지도(`docs/agents/map-check.md`): 운영 사이트 지도는 지연 로딩, 실패 없음. NCP 새 Maps 상품, 이 계정이 대표 계정(무료 이용량 적용 대상), 키 일치. 사용량 2026-12-13 기준 당월 90회. 한도 일 200,000 / 월 5,000,000, 초과 사용 허용 안 함으로 변경.
- M-02 계정: GA4 속성·Clarity 프로젝트 준비 완료. 측정 ID와 프로젝트 ID는 PR #6의 docs/analytics.md에 있다(공개 가능 값). 내부 IP 제외 설정 완료(IP 값은 저장소에 쓰지 않는다). PR #6 문서의 'IP 차단 아직 안 함' 문구는 갱신 필요. index.html 연결은 G1 승인 뒤.

### 이번 주 릴리스(G0) 후보
- dev의 #2~#5, #7, #8(문서·검사·테스트만, 화면 코드 변경 없음). main→dev 병합(봇 커밋 5개) 뒤 dev→main 릴리스 PR.

### 승인 대기(사람)
1. ADR 0004 질문 4개 답변(`docs/decisions/0004-score-single-source.md`, 특히 생애최초 15억 초과 한도 정책). 답변 전 점수 결과를 바꾸는 작업 금지.
2. G1 승인: PR #6(M-02 계측) index.html 연결, LHCI·점수 검사를 warn에서 error로 올리기.
3. 대표 상담 동석(M-01): 관찰 양식·과업 초안은 준비됨(저장소 밖). 과업 정의 확정 뒤 기준선 T1~T5 재확인.
4. dev→main 릴리스(G0).

### 막힘
- M-02: G1 대기. 다음 행동: 사람 승인 뒤 A4가 index.html 연결 PR.
- A8(다른 제공사 모델 리뷰어) 상시 운영이 안 돼 리뷰가 A1 판단에 기대고 있다.

### 다음 할 일(우선순위 순)
1. M-24 모듈 분리(A4, 진행 중). 끝나면 `npm run codemap`, score-diff 차이 0, E2E 10개 통과 확인
2. main→dev 병합(봇 데이터 커밋 5개)
3. 이 PR(agent/W1-close) 리뷰·병합 뒤 LHCI warn 추이 2주 관찰
4. 사람 답변 받는 대로 ADR 0004, G1, M-01 진행

## 지난 기록

### 2026-12-12 KST 기준 (작성: 하네스 초안, A1이 확인 후 갱신)
- main: 최근 커밋 `a12614b`(2026-12-11, 봇 'data: refresh the report bundle'). 사람 커밋 마지막은 `2f17fb2`(2026-12-09, 서울 시장 통계 메뉴 복구).
- 브랜치: `main`, `dev`, `monthly-floor-area-csv` 존재. main 보호 규칙 미설정(GitHub API `protected: false`). dev와 main의 차이는 미확인.
- 하네스: AGENTS.md·ARCHITECTURE.md·docs/status·docs/decisions·docs/plans 초안 작성 단계, 아직 저장소에 없음. `package.json`이 없어 `npm run check`·`npm test`는 D2 산출물 반영 뒤 사용 가능.
- 테스트: `scripts/*.test.mjs` 6개 파일, test 60개. 수집 워크플로에서 도는 것은 40개(update_childcare 23, market_history 10, market_periods 7). 전체 실행 결과는 미확인.
- 데이터(2026-12-11 meta.json): 후보 1,242개, 네이버 통근 실측 1,239개 단지, 수집 가격 범위 1억~100억(config.json).
- 점수 진단(`docs/reports/score-diff-2026-12-12.md`): 화면·서버 점수 식은 같고 기본 조건 1,242개 차이 0, 통과 379/379. 차이는 입력 경로(PREFS 자금·생애최초·최근 실거래 기준가·가격 범위)와 화면 안 `autoScore` 최소 면적 59 고정에서 생김. 서버 점수는 `meta.json` `defaultPass`에만 쓰임. 처리 방향은 ADR 0004(proposed), 사람 결정 질문 4개 대기.
- 그 밖의 알려진 문제: README 낡은 사실(수정본 초안 있음).
- 다음 할 일: 1. 사람이 main 보호 규칙 설정 2. 하네스 PR(dev) 3. ADR 0004의 질문 4개에 사람 답변 받기(특히 생애최초 15억 초과 한도 정책) 4. M-04 착수
