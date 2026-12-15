# 결정 기록(ADR)

되돌리기 어렵거나 여러 레인에 걸친 결정을 남긴다. 파일 하나에 결정 하나.

## 규칙
- 파일 이름: `NNNN-짧은-영문-이름.md`(번호는 이어서, 재사용 금지)
- 상태: `proposed`(제안) → `active`(시행) → `superseded`(다른 ADR로 대체, 대체 번호를 적음). 채택하지 않으면 `rejected`.
- 누구나 `proposed`로 제출할 수 있다. `active`·`superseded`로 바꾸는 것은 A1이 사람 승인을 받은 뒤 한다.
- 내용을 고쳐 쓰지 않는다. 결정이 바뀌면 새 ADR을 만들고 예전 것을 `superseded`로 바꾼다.
- 형식: 제목 / 날짜 / 상태 / 맥락 / 결정 / 결과(좋은 점·치를 비용) / 확인 방법

## 목록
| 번호 | 제목 | 상태 | 날짜 |
|---|---|---|---|
| [0001](0001-agents-md-single-source.md) | 에이전트 규칙 원본은 AGENTS.md 하나 | active | 2026-12-12 |
| [0002](0002-generated-data-actions-only.md) | 생성물·데이터는 GitHub Actions만 커밋 | active | 2026-12-12 |
| [0003](0003-branch-release-strategy.md) | 브랜치·릴리스 전략(agent/* → dev → 주간 main) | active | 2026-12-12 |
| [0004](0004-score-single-source.md) | 점수 계산: 같은 식, 다른 입력 경로 처리(근거 `docs/reports/score-diff-2026-12-12.md`) | proposed | 2026-12-12 |
| [0005](0005-file-ownership-lanes.md) | 파일 소유 레인(표 위치는 0006으로 `docs/agents/lanes.md`) | active | 2026-12-12 |
| [0006](0006-scale-down-operations.md) | 운영 체계 축소: 계측 접음, LHCI 제거, E2E 핵심 2개, 하네스 문서 축소 | active(PR 병합 시점부터) | 2026-12-15 |

초안 단계라 0001~0003, 0005의 `active`는 하네스 PR이 사람 승인으로 병합되는 시점부터 효력이 있다.
