# agent/M-09-e2e

- 작업: M-09 Playwright E2E / 레인: A7 (A1 대행)
- 갱신 시각: 2026-12-13 KST (A8 리뷰 반영)

## 현재
### 목표
시나리오 5개(조건 입력, 후보, 비교 6개, 공유 주소, 결과 0건) x PC 1280·모바일 390을 PR마다 2분 안에 실행. 지도 요청 차단·캡처 시 가림, 고정 데이터(커밋 a12614b의 data.json).

### 변경 파일
- `playwright.config.mjs`, `tests/e2e/helpers.mjs`, `tests/e2e/core.spec.mjs`, `.github/workflows/e2e.yml`
- package.json은 바꾸지 않음(워크플로에서 `npm install --no-save`로 설치, 잠금 파일 없음)

### 마지막 테스트
- e2e 워크플로 Run #3(커밋 b332cd4, https://github.com/Weilkod/apartment-comparison-report/actions/runs/49055619326): 10 passed / 0 skipped / 0 failed (5개 시나리오 x pc1280·mobile390), 테스트 32.5s, E2E 단계 34s, 잡 전체 1m 10s(Playwright 설치 32s 포함). 로컬 실행 불가 환경
- S5는 가격 범위 최소 0·최대 0.5억 입력으로 실제 0건을 만들어 확인(skip 없음)

### 남은 문제
- 시각 회귀(기준 이미지 비교)는 아직 없음. 첫 실행 캡처를 기준으로 삼을지 A1 결정 필요
- S5는 고정 데이터에서 0개인 구가 없으면 skip
