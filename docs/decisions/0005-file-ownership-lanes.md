# 0005 파일 소유 레인

- 날짜: 2026-12-12
- 상태: active

## 맥락
에이전트 8개 역할(A1~A8)이 동시에 일한다(실행 계획 '에이전트팀'·'운영규칙' 시트). 같은 파일을 여러 에이전트가 고치면 worktree 병합 충돌과 의도하지 않은 회귀가 생긴다. 특히 `report.js`(2,173줄, 2026-12-12)는 화면 거의 전부를 담은 단일 파일이다.

## 결정
- 파일마다 쓰기 담당 레인 1개. 표는 AGENTS.md 5절이 원본이다.
- 남의 레인 파일 수정이 필요하면 A1에 요청하고 소유 레인이 반영한다. 에이전트끼리 직접 요청하지 않는다.
- `index.html` 골격은 A4만 고친다. A6이 로딩 태그를 추가해야 하면 A4에 요청한다.
- `report.js`는 M-24(모듈 분리, A4) 완료 전까지 A4만 쓴다. 예외: M-04 동안 점수 SD 영역은 A3. A5·A6은 새 파일로 작업한다.
- M-24 뒤 영역별 모듈이 생기면 A1이 AGENTS.md 5절 표를 파일 단위로 갱신한다. 그 전에는 영역 줄 범위(근사, `docs/generated/codemap.md` 우선)로 표시한다.
- 하네스 파일: 문서·설정(AGENTS.md, CLAUDE.md, `.gemini/`, `.claude/settings.json`, 무시 파일, `paseo.json`, `.gitattributes`, `docs/status/STATUS.md`, `docs/decisions/`)은 A1, 검사 스크립트(`scripts/agent-check.mjs`, `scripts/gen-codemap.mjs`, `scripts/hooks/`)와 `.github/workflows/agent-check.yml`은 A3.
- 리뷰어 A8은 파일을 고치지 않는다. 소유 레인 위반은 리뷰 체크리스트 항목이다.

## 결과
- 좋은 점: 병합 충돌과 책임 공백이 줄어든다.
- 비용: M-24 전에는 `report.js` 작업이 A4에 몰린다. 작은 수정도 요청을 거쳐야 한다.

## 확인 방법
`npm run check`의 금지 경로 변경 검사(브랜치 레인 정보가 있을 때), A8 리뷰.
