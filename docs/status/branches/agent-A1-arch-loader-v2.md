# agent/A1-arch-loader-v2

- 작업: M-07 뒷정리, ARCHITECTURE 로더 버전 표기 / 레인: A1 / 계획: 없음(WO-20261214-34)
- 갱신 시각: 2026-12-14 KST / 작성: Claude Opus 5.5

## 현재
### 목표
PR #12(M-07) 병합으로 `index.html`이 `report-loader.js?v=2`를 부르므로, `ARCHITECTURE.md` 로드 순서 1번의 `?v=1` 설명을 `?v=2`로 맞춘다. 끝 조건: 문서와 `index.html` 일치, `npm run check` FAIL 0.

### 변경 파일
- `ARCHITECTURE.md`: 12줄 `report-loader.js?v=1` → `?v=2`
- `docs/status/branches/agent-A1-arch-loader-v2.md`: 이 인계 파일

### 마지막 테스트
- `npm run check`: 아래 PR 본문 참고
- `npm run codemap`: dev(2d0af89)의 `docs/generated/codemap.md`와 내용 차이 없음(이미 `?v=2`)

### 다음 테스트
- 병합 뒤 dev agent-check 성공 확인

### 수정 금지 범위
- 제품 코드, `index.html`, `report-loader.js`, 생성물

### 남은 문제·질문
- PR #12 A8 nit(후속 후보, A3): `report-loader.js` decodeBoundaries 실패 시 지도만 비게 try/catch, PR #10 리베이스 때 `decodeBoundaries:start/end` 표시 유지

## 기록
- 2026-12-14 PR #12 dev 병합(2d0af89) 뒤 브랜치 시작
