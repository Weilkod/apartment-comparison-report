# 0006 운영 체계 축소(사용 규모에 맞춤)

- 날짜: 2026-12-15
- 상태: active(2026-12-15 사용자 승인, WO-20261215-12). 이 ADR을 담은 PR이 dev에 병합되는 시점부터 효력이 있다.
- 관련: 0005(레인 표 위치만 바뀜), 0003(브랜치·릴리스 흐름은 그대로)

## 맥락
이 사이트는 본인과 지인 3~5명이 쓴다. 1~2주차에 만든 운영 체계(계측 준비, Lighthouse CI, E2E 5개 x 2기기, 108줄 AGENTS.md와 141줄 STATUS.md를 세션마다 읽는 하네스)는 이 규모에 비해 크다. 기능은 규모에 맞으므로 운영 체계만 줄인다.

## 결정
1. 계측(M-02, GA4·Clarity, PR #6)은 접는다. 병합하지 않는다. 이벤트 수집 관련 진행 작업과 계획(M-02, G1·G1+ 게이트의 계측 부분)은 중단으로 표기한다. PR #6은 기록용으로 남기되, 닫는 것을 사람에게 제안한다(브랜치는 닫아도 남아 다시 열 수 있다).
2. Lighthouse CI(`quality-report.yml`의 lighthouse 모바일·PC 잡, `lighthouserc.js`)를 제거한다. 근거: 임계값이 모두 warn이라 PR을 막은 적이 없고, 실행마다 PC 성능이 64~78로 흔들려 재보정 작업만 생겼다(LESSONS L-008). PR마다 약 2.5분(잡 2개 평균 72초·81초)이 든다.
3. E2E는 핵심 사용자 흐름 2개만 남긴다(`tests/e2e/core.spec.mjs`): T1 추천 후보 목록이 뜬다, T2 단지 비교 담기 → 비교 바·`?c=` 반영 → 공유 주소로 복원. 기기는 PC 1280·모바일 390 그대로. 뺀 시나리오: S1 자금 재계산(점수·자금 식은 score-snapshot이 지킴), S5 결과 0건 안내(화면 문구 검사), S3의 6개 한도·캡처.
4. 점수 스냅샷 검사(`quality-report.yml`의 score-snapshot), `agent-check.yml`, 데이터 수집(`update-*.yml`), `publish-pages.yml`, 경계 압축은 그대로 둔다.
5. 하네스 문서: `AGENTS.md`에는 핵심 규칙과 인덱스만 둔다. 레인 표와 `report.js` 영역 표는 `docs/agents/lanes.md`, 명령 전체·완료 기준 세부·인계 형식·메모리 위치·알려진 문제는 `docs/agents/reference.md`로 옮긴다(삭제 없이 이동). `docs/status/STATUS.md`는 현재 섹션만 두고 지난 기록은 `docs/status/STATUS-history.md`로 옮긴다. 0005의 "표는 AGENTS.md 5절이 원본"은 "표는 `docs/agents/lanes.md`가 원본"으로 읽는다.
6. 원칙: 이후 작업은 데이터·추천 품질에 집중한다. 체계 확장 작업(새 CI·하네스·분석·자동화 체계)은 사용자 승인 없이 새로 만들지 않는다(AGENTS.md 0절).
7. 완료 기준(DoD)에서 LHCI 항목을 뺀다. E2E 항목은 "PR CI e2e(핵심 흐름 2개) 통과"로 바꾼다. PC·모바일 캡처는 화면이 바뀌는 PR에만 붙인다.
8. STATUS 보관: 옛 규칙 "최근 4주만 유지, 그 이전은 주간 보고로 요약" 대신 `docs/status/STATUS-history.md`에 그대로 쌓는다(세션이 매번 읽지 않으므로 길이 제한 없음).

## 결과
- 좋은 점: PR마다 러너 시간 약 2.5분이 줄고(잡이 병렬이라 대기 시간은 크게 줄지 않음) warn 잡음이 사라진다. 세션마다 읽는 문서가 252줄에서 90줄로 준다(CLAUDE.md 3 + AGENTS.md 48 + STATUS.md 39). 접은 계측 때문에 남아 있던 G1 대기가 없어진다.
- 비용: 성능 회귀(무거운 스크립트·레이아웃 흔들림)를 자동으로 보지 않는다. 필요하면 PageSpeed Insights 웹으로 수동 측정한다(`tests/baseline/baseline.json` 기준선). 자금 입력·결과 0건 화면은 자동 검사가 없다.
- 되돌리기: 이 PR을 되돌리면 워크플로·설정·시나리오가 그대로 돌아온다. 다시 켜려면 사용자 승인이 필요하다(결정 6).

## 확인 방법
- PR CI에 lighthouse 잡이 없고 e2e가 4개(2개 x 2기기) 통과
- `npm run check`의 AGENTS.md 크기·문서 경로 검사 통과
