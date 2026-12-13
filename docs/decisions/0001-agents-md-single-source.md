# 0001 에이전트 규칙 원본은 AGENTS.md 하나

- 날짜: 2026-12-12
- 상태: active

## 맥락
Claude, Codex, Gemini 등 여러 도구가 이 저장소에서 일한다. 도구마다 읽는 규칙 파일 이름이 다르다(Claude `CLAUDE.md`, Codex `AGENTS.md`, Gemini `GEMINI.md`). 파일마다 규칙을 따로 쓰면 내용이 갈라진다(`docs/status/LESSONS.md` L-001과 같은 문제).
규칙 파일은 매 세션 문맥에 들어가므로 길면 비용이 들고 핵심이 묻힌다.

## 결정
- 규칙의 단일 원본은 루트 `AGENTS.md`다. 150줄 이하, 32KiB 훨씬 아래로 유지하고 지도 역할만 한다.
- `CLAUDE.md`는 `@AGENTS.md` 가져오기 한 줄(+ 안내 1~2줄)만 둔다.
- Gemini는 `.gemini/settings.json`의 `{"context":{"fileName":["AGENTS.md"]}}`로 같은 파일을 읽는다.
- 진행 상황은 규칙 파일에 넣지 않는다: 통합 현황 `docs/status/STATUS.md`, 브랜치별 인계 `docs/status/branches/`, 결정 `docs/decisions/`, 반복 실수 `docs/status/LESSONS.md`.
- 자세한 구조는 `ARCHITECTURE.md`, 줄 범위는 자동 생성 `docs/generated/codemap.md`에 둔다.

## 결과
- 좋은 점: 규칙 수정이 한 곳에서 끝난다. 세션 시작 문맥이 짧다.
- 비용: 도구별 특수 설정은 AGENTS.md 밖(`.claude/settings.json` 등)에 둬야 한다.

## 확인 방법
`npm run check`가 AGENTS.md 줄 수와 문서 속 경로 실재를 검사한다. `CLAUDE.md`에 규칙 문장이 늘어나면 리뷰(A8)에서 반려한다.
