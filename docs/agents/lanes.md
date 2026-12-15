# 파일 소유 레인과 report.js 영역(상세)

AGENTS.md 4절 규칙 7("남의 레인 파일은 고치지 않는다")의 상세다. 2026-12-15 WO-20261215-12로 AGENTS.md에서 옮겼다(내용 그대로, 단 A3 행 `lighthouserc.js` 삭제 표기와 A7 행 E2E 축소 표기만 추가, ADR 0006). 파일을 고치기 전에 자기 레인인지 여기서 확인한다.

## 파일 소유 레인 (파일마다 쓰기 담당 1명, ADR 0005)
| 레인 | 역할 | 쓰기 허용 | 금지 |
|---|---|---|---|
| A1 | 오케스트레이터 | `AGENTS.md`, `CLAUDE.md`, `.gemini/settings.json`, `ARCHITECTURE.md`, `docs/status/STATUS.md`, `docs/decisions/`, `docs/plans/README.md`, 하네스 설정(`.claude/settings.json`, `.geminiignore`, `.aiderignore`, `.cursorignore`, `paseo.json`, `.gitattributes`) | 제품 코드, main push |
| A2 | 리서치·라이팅 | `docs/research/`(익명 요약만), `docs/copy/` | 제품 코드, 개인정보 | <!-- path-check: ignore -->
| A3 | 데이터·성능 | `scripts/`(`agent-check.mjs`, `gen-codemap.mjs`, `hooks/` 포함), `update-report-data.mjs`, `report-loader.js`, `.github/workflows/`, `lighthouserc.js`(2026-12-15 삭제, ADR 0006), 예외 데이터(4-3), M-04 동안 `report.js` 점수 블록 | 화면 모듈·CSS, `data.json` 커밋, Actions 비밀값 | <!-- path-check: ignore -->
| A4 | FE 구조·입력 | `index.html`, `*.css`, `analytics.js`, `lab/`, `report.js`(M-24 완료 전 단독), 이후 공통·조건·공유 모듈 | 데이터 스크립트, 점수 계산 | <!-- path-check: ignore -->
| A5 | FE 목록·표 | M-24 이후 후보표·비교표 모듈 | M-24 전 `report.js`, `index.html` 골격, 점수 계산 |
| A6 | FE 지도·시각화 | 새 지도·차트 모듈 파일, `vendor/` | M-24 전 `report.js`, `index.html` 골격(로딩 태그는 A4에 요청), 데이터 스크립트 | <!-- path-check: ignore -->
| A7 | QA·테스트 | `tests/`(E2E는 핵심 흐름 2개만), `playwright.config.*`, `package.json`(devDependencies만), `scripts/ux-baseline.mjs` | 제품 코드(버그는 보고만) | <!-- path-check: ignore -->
| A8 | 리뷰어 | 없음(PR 리뷰만, 만든 쪽과 다른 제공사 모델) | 파일 수정 |
| 봇 | GitHub Actions | 4-3의 생성물 | - |

모든 레인 공통: 자기 브랜치 인계 파일, 자기 ExecPlan(`docs/plans/active/`), `docs/status/LESSONS.md`에 noted 항목 추가.

`report.js`는 아직 단일 파일이다. M-24(모듈 분리) 전에는 A4만 쓰고, 아래 영역은 분리 뒤 넘겨받을 레인이다. 줄 범위는 2026-12-12 기준 근사값이며 정확한 값은 `docs/generated/codemap.md`가 우선한다.
| 영역 | 줄(근사) | 분리 후 레인 |
|---|---|---|
| PREFS(내 조건 상태), 메뉴, TS·COMMUTE·BLDREF·CLX 공용, CMP(비교 단지 상태·선택 UI) | 2-387 | A4 |
| #recommend, CHILDCARE | 388-536 | A4 |
| 점수 SD(식은 scripts/seoul_score.mjs와 같음, 입력 경로는 화면 전용, ADR 0004) | 537-637 | A3 |
| #seoul 후보 목록·가격 범위·구 선택 | 638-834 | A5 |
| #evaluate·#summary·CMPV(공용 도우미) | 836-957 | A4 |
| CMPMAP(SVG 위치도)·#explore | 958-1067 | A6 |
| #price·#map·#life 등 섹션 자동 표·내용 | 1068-1167 | A4(표 부분은 A1이 A5와 조정) |
| #prefs 입력·브리지 | 1168-1278 | A4 |
| MX·#matrix 비교표·결론 카드 | 1279-1482 | A5 |
| TS 리스크·#upgrade·섹션 보강·결정 카드 | 1483-1689 | A4 |
| TREND 차트, PJ 정비구역, NVL 지도 로더, #projects 지도·표 | 1690-2001 | A6 |
| #poBar 상단 단지 바·표 고정 열 | 2002-2059 | A4 |
| NVMAP(#nvMap 네이버 지도) | 2060-2173 | A6 |
