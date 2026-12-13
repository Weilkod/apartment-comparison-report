# agent/M-04-safety

- 작업: M-04 일부(점수 스냅샷 검사 + Lighthouse CI 보고 전용) / 레인: A3 (A1 대행)
- 갱신 시각: 2026-12-13 KST

## 현재
### 목표
1,242개 점수 차이 0을 PR마다 보고하고, Lighthouse 3회 중앙값을 1차 임계값과 비교해 보고한다. PR을 막지 않는다.

### 변경 파일
- `scripts/score-snapshot-check.mjs`: score-diff JSON에서 S0(기본 조건) 화면·서버 차이 0 판정
- `scripts/score-snapshot-check.test.mjs`: 판정 함수 단위 테스트 5개
- `lighthouserc.js`: 3회 중앙값, 모바일 83·PC 70·접근성 85·TBT 250ms·CLS 0.35 (모두 warn)
- `.github/workflows/quality-report.yml`: 새 워크플로. 고정 커밋 a12614b의 data.json을 git show로 임시 폴더에 꺼냄(커밋 안 함)

### 하지 않은 것
- 점수 코드 단일화(1단계): ADR 0004 답변 전
- publish-pages.yml 앞 검사 job 연결: G1 승인 필요. 초안은 아래, 별도 PR로만

### publish-pages.yml 연결 초안(적용 안 함)
배포 job 앞에 `needs: quality` 로 같은 score-snapshot job을 두고, G1 승인 뒤 continue-on-error를 뺀다. 매일 07:00 데이터 배포도 검사 대상이 되므로 첫 2주는 warn 유지 권장.

### 마지막 테스트
- 이 PR의 agent-check와 quality-report 실행 결과(PR 페이지)

### 남은 문제
- LHCI 정적 서버는 로컬 경로라 네이버 지도 인증이 실패할 수 있음(지도는 스크롤 시 지연 로딩이라 첫 화면 측정 영향은 작다고 봄, 미확인)
