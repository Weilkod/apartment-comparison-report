# agent/A1-ops-slim

- 작업: 운영 체계 축소(WO-20261215-12) / 레인: A1(A3 워크플로·A7 테스트 파일은 지시서에 따라 A1 대행) / 계획: `docs/decisions/0006-scale-down-operations.md`
- 갱신 시각: 2026-12-15 22:15 KST / 작성: Claude Opus 5.5

## 현재
### 목표
사용 규모(본인+지인 3~5명)에 맞게 운영 체계를 줄인다. Lighthouse CI 제거, E2E 핵심 흐름 2개, AGENTS.md는 핵심 규칙과 인덱스만, STATUS.md는 현재 섹션만, M-02 계측 접음 기록, 체계 확장 금지 원칙 기록. 데이터 수집·배포·경계 압축·점수 스냅샷은 그대로. 끝 조건: `npm run check` FAIL 0, PR CI(check·e2e·score-snapshot) 통과, 사람 병합 결정.

### 변경 파일
- `.github/workflows/quality-report.yml`: lighthouse 잡 삭제(score-snapshot 잡 그대로)
- `lighthouserc.js`: 삭제
- `.github/workflows/e2e.yml`: 머리 주석만(실행 단계 그대로)
- `tests/e2e/core.spec.mjs`: 시나리오 5개 → 2개(T1 추천 후보 목록, T2 비교 담기·공유 주소 복원)
- `AGENTS.md`: 108줄 → 핵심 규칙·인덱스. 0절 작업 원칙 추가
- `docs/agents/lanes.md`(새 파일): AGENTS.md 5절 레인 표·`report.js` 영역 표 이동
- `docs/agents/reference.md`(새 파일): AGENTS.md 3·6·7·8·9절 상세 이동(DoD는 LHCI 뺀 새 기준, 옛 기준 한 줄 남김)
- `docs/status/STATUS.md`: 현재 섹션(2026-12-15)만
- `docs/status/STATUS-history.md`(새 파일): STATUS 지난 기록 이동(2026-12-14 섹션 포함, 내용 그대로)
- `docs/decisions/0006-scale-down-operations.md`(새 파일), `docs/decisions/README.md`: ADR 0006
- `docs/plans/active/ROADMAP-v2.md`: M-02·G1·G1+ 중단, M-04 LHCI 중단, M-09 축소, H-2·H-4 중단, H-5 보류 표기
- `docs/status/branches/agent-A1-ops-slim.md`: 이 파일

### 마지막 테스트
- `npm run check`: PR 본문 HANDOFF와 같음(커밋 직전 실행)
- 로컬 E2E(`git show a12614b:data.json`, `npx http-server -p 5177`, `CI=1 npx playwright test`, Playwright 1.66.0): 4 passed(21.3초). python http.server로는 Windows에서 data.json 로딩이 10초를 넘겨 실패(환경 문제, 기존 도우미 `openReport`에서 멈춤)

### 다음 테스트
- PR CI: agent-check, e2e 4 passed, score-snapshot 차이 0. lighthouse 잡이 없어야 한다

### 수정 금지 범위
- `update-*.yml`, `publish-pages.yml`, `scripts/projects_lite.mjs`·`report-loader.js`(경계 압축), score-snapshot 잡, 제품 코드, PR #10·#6 브랜치

### 남은 문제·질문
- PR #6: 닫기 제안(브랜치는 남음). 사람 결정
- `docs/plans/active/HANDOFF-code-env.md`: 본문(LHCI·G1·E2E 10 passed 지시)은 그대로 두고 맨 위에 중단 안내 한 줄만 넣었다. 완료 이동은 A1 판단
- ADR 0005 본문의 "표는 AGENTS.md 5절이 원본"은 ADR 규칙상 고쳐 쓰지 않고 0006에서 위치 변경을 적었다

## 기록
- 2026-12-15 21:54 브랜치 시작(커밋 b83b3dc. 처음 적은 22:20은 잘못된 시각), 변경 작성, 로컬 E2E 4 passed
- 2026-12-15 21:56 PR #15 CI(커밋 7709f32. 처음 적은 22:40은 잘못된 시각) 3종 통과(e2e 4 passed). A8 APPROVE_WITH_NITS 반영: AGENTS.md 규칙 1·2·7·8·DoD 빠진 문구 복원, 이동 문서 머리말 정정, ADR 0006에 캡처 범위·STATUS 보관 규칙 추가, HANDOFF-code-env.md에 중단 안내
- 2026-12-15 22:10 사용자 결정 DC-20261215-19 A로 PR #15 dev 병합(`b3cb652`), dev agent-check 성공. PR #6은 DC-20261215-20 A로 닫음(브랜치 유지)
