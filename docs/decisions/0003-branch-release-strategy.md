# 0003 브랜치·릴리스 전략

- 날짜: 2026-12-12
- 상태: active

## 맥락
main에 push하면 `publish-pages.yml`이 바로 Pages에 배포한다. 여러 에이전트가 worktree를 나눠 동시에 작업한다. main에는 봇 데이터 커밋이 매일 쌓인다. 2026-12-12 기준 브랜치는 `main`, `dev`, `monthly-floor-area-csv`이고 main 보호 규칙은 없다.

## 결정
- 작업 브랜치: `agent/M-xx-이름`(예: `agent/M-04-safety`). 작업 하나에 브랜치 하나, worktree 하나.
- 작업 브랜치 → dev로 PR. 병합 조건은 AGENTS.md 6절 DoD.
- dev → main 릴리스 PR은 매주 금요일 한 번, 사람 승인(게이트 G0) 뒤 병합. A1이 주간 보고(바뀐 점, 테스트 숫자, PC·모바일 캡처, 되돌리기 방법)를 붙인다.
- dev는 main의 봇 데이터 커밋을 주기적으로(최소 릴리스 전, 권장 매일) 받아온다. 방법: A1이 main → dev 병합. 작업 브랜치는 PR 전에 최신 dev로 rebase.
- 에이전트는 main에 직접 push하지 않는다. 긴급 수정도 dev를 거치고, 사람이 승인하면 당일 릴리스 PR로 올린다.
- 사람(H1)이 main 보호 규칙(PR 필수, `agent-check` 검사 통과 필수)을 한 번 설정한다. 봇 데이터 커밋은 보호 규칙의 예외가 필요하다(설정 방법은 사람이 결정).

## 결과
- 좋은 점: 운영 배포가 주 1회 사람 승인으로만 일어난다. 브랜치별 인계 파일과 함께 쓰면 worktree 사이 충돌이 줄어든다.
- 비용: 고친 내용이 운영에 반영되기까지 최대 1주. main 보호 규칙과 봇 push의 충돌을 따로 풀어야 한다.

## 확인 방법
GitHub 브랜치 보호 설정, `.github/workflows/agent-check.yml` 실행 기록, 주간 보고.
