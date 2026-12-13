# agent/M-03-baseline 인계

- 목표: 계측 설치 전 운영 사이트 기준선(PSI 3회 중앙값, 과업 5개 클릭·스크롤, 첫 화면 조작요소, data.json 전송량, axe) 기록과 재측정 스크립트
- 변경 파일: `scripts/ux-baseline.mjs`, `tests/baseline/baseline.json`, `docs/reports/baseline-2026-12-13.md`, 이 파일
- 마지막 테스트: PR의 agent-check 결과로 확인(로컬 node 실행 불가 환경). 측정 자체는 2026-12-13 10:45~10:58 KST 운영 사이트에서 실행
- 다음 테스트: `node scripts/ux-baseline.mjs`를 CI 또는 로컬 Playwright 환경에서 1회 실행해 baseline.json과 값 비교
- 수정 금지 범위: 제품 코드 전부, `data.json`, `data/`, `archive/`
- 남은 문제: T5(결과 0건) 재현 경로 미정, 회선·기기 미고정, PSI API 키 없음(할당량 429)
- 갱신 시각: 2026-12-13 11:00 KST (A1이 A7 레인 대행)
