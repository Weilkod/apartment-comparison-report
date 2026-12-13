# LHCI 임계값 재보정 (2026-12-13)

- 작성: A1(agent/W1-close). 대상 설정: `lighthouserc.js`, 워크플로 `.github/workflows/quality-report.yml`
- 왜: M-04 1차 임계값(모바일 성능 83, PC 70, TBT 250ms)은 PSI 기준선(`docs/reports/baseline-2026-12-13.md`, 운영 사이트, 모바일 87/PC 72)에서 왔다. 리뷰 지적대로 LHCI는 다른 환경(GitHub 러너, localhost 정적 서버, 시뮬레이션 제한)이라 첫 실행 대표값이 모바일 65·PC 78로 PSI와 달랐다. PSI 값으로 LHCI를 판정하면 모바일은 매번 warn이 떠서 회귀를 알아볼 수 없다.
- 결론: LHCI 임계값은 LHCI 자체 실행의 중앙값에서 잡는다(회귀 감지용). PSI 값(모바일 83·PC 70·TBT 250ms)은 운영 사이트 개선 목표로 따로 두고 M-03 재측정(PSI)으로 본다. 여전히 모두 warn(보고 전용)이다.

## 1. 표본
- 아래 '실행 n'은 quality-report 워크플로 실행 번호(run number)다. 링크는 각 실행 화면.
- quality-report 워크플로 실행 9회 중 완료(success) 6회. 3회(실행 2, 3, 6)는 같은 브랜치 새 커밋으로 취소(concurrency)돼 LHCI 결과가 없다.
- 6회 모두 dev 대상 PR(pull_request) 실행이다. 2026-12-13 11:00~11:44 KST. dev에서 직접(workflow_dispatch) 돈 실행은 없다. 표본이 3개 이상이라 추가 실행은 하지 않았다.
- 6회 동안 화면 코드(`index.html`, `report.js`, `market-stats.js`, `market-stats.css`, `report-loader.js`)는 같다. PR #6의 analytics.js는 새 파일이지만 index.html에 연결되지 않아 측정에 영향이 없다. LHCI는 작업 트리 그대로(`staticDistDir: '.'`) 서빙한다.
- 숫자 출처: 각 실행의 아티팩트 `lhci-mobile`·`lhci-desktop`(Lighthouse 12.1.0, 실행당 3회 JSON)에서 직접 읽었다. 워크플로 요약 줄('대표 실행')은 LHCI가 고른 대표 실행 1회 값이라 중앙값과 다를 수 있다(실행 8 모바일: 대표 73, 중앙값 68).

## 2. 성능 점수(실행당 3회와 그 중앙값)
| 실행 | 시작(KST) | 커밋(브랜치, PR) | 모바일 성능 3회 | 모바일 중앙값 | 모바일 대표 실행(요약 표시) | PC 성능 3회 | PC 중앙값 | PC 대표 실행(요약 표시) |
|---|---|---|---|---|---|---|---|---|
| [실행 1](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49054087962) | 12-13 11:00 | 2b5c381 (agent/M-04-safety, PR #4) | 63/65/65 | 65 | 65 | 66/78/78 | 78 | 78 |
| [실행 4](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49055619321) | 12-13 11:18 | b332cd4 (agent/M-09-e2e, PR #5) | 50/72/66 | 66 | 66 | 62/69/67 | 67 | 67 |
| [실행 5](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49055629239) | 12-13 11:18 | 9431f3b (agent/M-03-baseline, PR #3) | 60/72/67 | 67 | 67 | 77/78/78 | 78 | 78 |
| [실행 7](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49055809338) | 12-13 11:20 | 7871bc1 (agent/M-09-e2e, PR #5) | 68/47/68 | 68 | 68 | 68/78/69 | 69 | 69 |
| [실행 8](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49057819555) | 12-13 11:43 | d23db6b (agent/M-02-analytics, PR #6) | 68/45/73 | 68 | 73 | 70/72/72 | 72 | 72 |
| [실행 9](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49057895438) | 12-13 11:44 | 66db9d1 (agent/M-00-console-result, PR #8) | 70/49/70 | 70 | 70 | 72/72/69 | 72 | 69 |

| 집계 | 모바일 | PC |
|---|---|---|
| 실행별 중앙값 6개 | 65, 66, 67, 68, 68, 70 | 67, 69, 72, 72, 78, 78 |
| **중앙값(실행별 중앙값의 중앙값)** | **67.5** | **72** |
| 18회 전체 중앙값 / 최소~최대 | 66.5 / 45~73 | 72 / 62~78 |
| 대표 실행 6개 중앙값(참고) | 67.5 | 70.5 |
| PSI 운영 사이트(M-03, 참고) | 87 | 72 |

모바일 단일 측정은 45~73으로 흔들린다(LCP 6초대 이상치 3회). 실행당 3회 중앙값을 쓰면 65~70 범위로 좁아진다. PC는 TBT가 200ms대로 뜨는 회차(62~70점)와 20ms대 회차(77~78점)로 갈린다.

## 3. TBT·CLS·LCP·접근성(실행별 3회 중앙값)
| 실행 | 모바일 TBT(ms) | 모바일 CLS | 모바일 LCP(초) | PC TBT(ms) | PC CLS | PC LCP(초) | 접근성 모바일/PC |
|---|---|---|---|---|---|---|---|
| [실행 1](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49054087962) | 1038 | 0.111 | 2.86 | 26 | 0.297 | 1.64 | 93/86 |
| [실행 4](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49055619321) | 10 | 0.111 | 4.25 | 288 | 0.297 | 1.69 | 93/86 |
| [실행 5](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49055629239) | 867 | 0.111 | 2.89 | 18 | 0.297 | 1.66 | 93/86 |
| [실행 7](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49055809338) | 950 | 0.204 | 1.62 | 261 | 0.297 | 1.65 | 93/86 |
| [실행 8](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49057819555) | 1060 | 0.204 | 1.64 | 216 | 0.297 | 1.66 | 93/86 |
| [실행 9](https://github.com/Weilkod/apartment-comparison-report/actions/runs/49057895438) | 815 | 0.204 | 1.65 | 203 | 0.297 | 1.67 | 93/86 |

| 집계(실행별 중앙값의 중앙값) | 모바일 | PC |
|---|---|---|
| TBT(ms) | 909 (908.5) | 210 (209.5) |
| CLS | 0.158 | 0.297 |
| LCP(초) | 2.26 | 1.66 |
| 접근성 | 93 (6회 모두 같음) | 86 (6회 모두 같음) |

모바일 TBT는 LHCI 시뮬레이션(CPU 4배 감속)에서 800~1,060ms가 일반적이다(실행 4만 10ms). PSI 모바일 TBT(230ms)와 단위가 다르게 나오므로 250ms 기준은 LHCI 모바일에 맞지 않는다.

## 4. 제안 임계값(이 PR에서 `lighthouserc.js`에 반영, 모두 warn)
규칙: 점수는 중앙값에서 5점 아래를 정수로 올림, 시간(TBT)은 중앙값 x1.2를 50ms 단위로 올림. 변동이 없는 접근성과 여유가 큰 CLS는 그대로 둔다.

| 항목 | 이전(PSI 기준) | 중앙값(LHCI) | 제안 | 이전 기준 warn 수(6회 중) | 제안 기준 warn 수(6회 중) |
|---|---|---|---|---|---|
| 성능 모바일 | 0.83 | 67.5 | **0.63** (-4.5) | 6 | 0 |
| 성능 PC | 0.70 | 72 | **0.67** (-5) | 2 (실행 4: 67, 실행 7: 69) | 0 |
| 접근성(공통) | 0.85 | 93 / 86 | 0.85 그대로 | 0 | 0 |
| TBT 모바일 | 250ms | 909ms | **1100ms** | 5 | 0 |
| TBT PC | 250ms | 210ms | **300ms** | 2 (실행 4: 288, 실행 7: 261) | 0 |
| CLS(공통) | 0.35 | 0.158 / 0.297 | 0.35 그대로 | 0 | 0 |

- warn 수는 실행별 3회 중앙값(LHCI `aggregationMethod: 'median'`과 같은 계산)으로 셌다.
- PC 성능 0.67은 표본 최솟값(67)과 같아 여유가 없다. 2주 동안 warn이 잦으면 0.65로 낮추는 것을 검토한다.
- G1 승인 뒤 error로 올릴 때는 그때까지 쌓인 실행(10회 이상)으로 다시 계산한다.

## 5. 남은 일(이 PR 범위 밖)
- 워크플로 요약 줄이 대표 실행 값을 보여 중앙값과 다를 수 있다. 요약에 3회 값과 중앙값을 같이 찍도록 `.github/workflows/quality-report.yml` 수정 검토(A3).
- LHCI 모바일 TBT가 큰 원인(초기 스크립트 실행 시간)은 M-24 모듈 분리 뒤 다시 본다.

## 6. 이 PR 검증 실행(실행 10, 새 임계값 적용)
- 링크: https://github.com/Weilkod/apartment-comparison-report/actions/runs/49061298087 (커밋 9a4dfb1, PR #9)
- 모바일: 성능 68/73/68 → 중앙값 68, TBT 중앙값 791ms, CLS 0.204, 접근성 93. 경고 0
- PC: 성능 57/70/64 → 중앙값 64, TBT 중앙값 343ms, CLS 0.297, 접근성 86. 경고 2(성능 기대 >=0.67 실제 0.64, TBT 기대 <=300 실제 343)
- 7회로 다시 세면 성능 중앙값은 모바일 68, PC 72로 거의 같아(규칙 적용 값 63·67 그대로) 임계값은 바꾸지 않았다. PC는 3회 중앙값만으로도 64~78로 흔들려 warn이 가끔 뜰 수 있다. 10회 이상 쌓이면 다시 계산하고, PC만 numberOfRuns 5로 늘리는 방안도 함께 본다(A3).
