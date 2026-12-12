# STATUS: 현재 통합 현황

- 이 파일은 A1(오케스트레이터)만 갱신한다. 다른 에이전트는 자기 브랜치 인계 파일(`docs/status/branches/`)에 쓰고 A1에 알린다.
- 지난 내용은 지우지 말고 맨 아래 '지난 기록'으로 옮긴다(최근 4주만 유지, 그 이전은 주간 보고로 요약).
- 숫자는 실행한 명령과 함께 쓴다. 확인하지 않은 것은 '미확인'으로 쓴다.

## 템플릿
```
## YYYY-MM-DD HH:MM KST 기준 (작성: A1)
- main: <최근 커밋 해시> (<봇/사람>), Pages 배포: <성공/실패, 시각>
- dev: <최근 커밋 해시>, main 대비 <앞섬 n / 뒤짐 n>, 마지막 main→dev 병합: <날짜>
- 검사: `npm run check` <통과/실패>, `npm test` pass <n> fail <n>
- 진행 중 브랜치:
  | 브랜치 | 작업(M-xx) | 레인 | 상태(작업/리뷰/병합 대기/막힘) | 인계 파일 |
- 이번 주 릴리스(G0) 후보: <PR 번호와 한 줄 요약>
- 승인 대기(사람): <게이트, 무엇을, 누구에게>
- 막힘: <무엇 때문에, 다음 행동>
- 다음 할 일(우선순위 순): 1. 2. 3.
```

## 2026-12-12 KST 기준 (작성: 하네스 초안, A1이 확인 후 갱신)
- main: 최근 커밋 `a12614b`(2026-12-11, 봇 'data: refresh the report bundle'). 사람 커밋 마지막은 `2f17fb2`(2026-12-09, 서울 시장 통계 메뉴 복구).
- 브랜치: `main`, `dev`, `monthly-floor-area-csv` 존재. main 보호 규칙 미설정(GitHub API `protected: false`). dev와 main의 차이는 미확인.
- 하네스: AGENTS.md·ARCHITECTURE.md·docs/status·docs/decisions·docs/plans 초안 작성 단계, 아직 저장소에 없음. `package.json`이 없어 `npm run check`·`npm test`는 D2 산출물 반영 뒤 사용 가능.
- 테스트: `scripts/*.test.mjs` 6개 파일, test 60개. 수집 워크플로에서 도는 것은 40개(update_childcare 23, market_history 10, market_periods 7). 전체 실행 결과는 미확인.
- 데이터(2026-12-11 meta.json): 후보 1,242개, 네이버 통근 실측 1,239개 단지, 수집 가격 범위 1억~100억(config.json).
- 점수 진단(`docs/reports/score-diff-2026-12-12.md`): 화면·서버 점수 식은 같고 기본 조건 1,242개 차이 0, 통과 379/379. 차이는 입력 경로(PREFS 자금·생애최초·최근 실거래 기준가·가격 범위)와 화면 안 `autoScore` 최소 면적 59 고정에서 생김. 서버 점수는 `meta.json` `defaultPass`에만 쓰임. 처리 방향은 ADR 0004(proposed), 사람 결정 질문 4개 대기.
- 그 밖의 알려진 문제: README 낡은 사실(수정본 초안 있음).
- 다음 할 일: 1. 사람이 main 보호 규칙 설정 2. 하네스 PR(dev) 3. ADR 0004의 질문 4개에 사람 답변 받기(특히 생애최초 15억 초과 한도 정책) 4. M-04 착수

## 지난 기록
(없음)
