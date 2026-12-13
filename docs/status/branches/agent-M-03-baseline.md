# agent/M-03-baseline 인계

- 목표: 계측 설치 전 운영 사이트 기준선(PSI 3회 중앙값, 과업 5개 클릭·스크롤, 첫 화면 조작요소, data.json 전송량, axe) 기록과 재측정 스크립트
- 변경 파일: `scripts/ux-baseline.mjs`, `tests/baseline/baseline.json`, `docs/reports/baseline-2026-12-13.md`, 이 파일
- 마지막 테스트: agent-check PASS(7/7). `scripts/ux-baseline.mjs`는 node --check(문법)만 확인했고 실제 실행은 안 함. 측정 자체는 2026-12-13 10:45~10:58 KST 운영 사이트에서 수동 실행
- 다음 테스트: `npm i --no-save playwright@1.49.1` → `npx playwright install chromium` → `node scripts/ux-baseline.mjs`를 1회 실행해 `tests/baseline/run-<날짜>.json`과 `baseline.json` 값 비교(baseline.json은 덮어쓰지 않음)
- 수정 금지 범위: 제품 코드 전부, `data.json`, `data/`, `archive/`
- 남은 문제: T5(결과 0건)는 가격 범위 0~0.5억으로 재현(M-09 S5), 회선·기기 미고정, PSI API 키 없음(할당량 429)
- 갱신 시각: 2026-12-13 KST (A8 리뷰 반영: 기본 출력 run-<날짜>.json, 재측정 순서, 테스트 숫자). 2026-12-13 12:30 KST A1(agent/W1-close): T5 재현 경로 갱신
