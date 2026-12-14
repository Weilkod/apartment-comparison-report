<!-- 자동 생성 파일. 손으로 고치지 말 것. 갱신: npm run codemap (scripts/gen-codemap.mjs) -->
# 코드 지도 (codemap)

> 자동 생성, 손으로 고치지 말 것, `npm run codemap` 으로 다시 만든다.
> 줄 번호는 생성 시점 기준이다. 코드를 고친 뒤에는 다시 생성한다(`npm run check` 가 다르면 WARN).
> 영역 = 괄호 깊이 0에서 시작하는 최상위 문장(대부분 IIFE) + 바로 위 머리 주석. "화면 섹션"은 그 영역이 getElementById/$()로 직접 찾는 index.html 섹션 id.

## index.html 섹션 (996줄, section id 19개)

| 줄 | section id | 제목(h2) |
|---|---|---|
| 456 | #prefs | 내 조건 |
| 476 | #seoul | 서울 후보 단지 · 내 조건에 맞는 단지 찾기 |
| 500 | #explore | 비교할 단지 고르기 |
| 505 | #summary | 핵심 결론 |
| 506 | #matrixSec | 한눈에 비교 · 비교표 |
| 506 | #nvMap | 지도 · 선택 단지 위치와 카드 |
| 506 | #recommend | 선택 단지 집중 비교 · 평형별 매수 가능 분류 |
| 519 | #price | 실거래·거래량·추세 · 평형별 실거래가 |
| 520 | #money | 자금·월 부담 · 자기자금 매수 시뮬레이션 |
| 521 | #map | 역·통근 · 위치와 역세권 |
| 522 | #life | 학교·보육·생활 |
| 523 | #rebuild | 재건축 기초·점수 · 신축 입주 가능성 |
| 524 | #projects | 주변 재개발·재건축 진행 현황 |
| 525 | #upgrade | 갈아타기·보유 비용 · 2030 · 2035 신축 |
| 526 | #evaluate | 매수 판단 · 나에게 맞는 단지 |
| 527 | #inspection | 임장 체크 |
| 528 | #market-stats | 서울 시장 통계 |
| 529 | #sources | 자료 출처 및 기준 |
| 530 | #data | 데이터 출처 · 연동 현황 |

정적 script 태그: 994줄 report-loader.js?v=2

## report.js (2174줄, 최상위 영역 37개)

| 줄 범위 | 종류 | 설명(머리 주석 첫 줄) | window 공개 | 이벤트 발생 | 이벤트 수신 | localStorage | 화면 섹션 |
|---|---|---|---|---|---|---|---|
| 2-72 | IIFE | v6 L-prefs: 내 조건 공통 상태 window.PREFS (CONTRACTS.md 1절) | PREFS | prefs:change | - | house-prefs-v1, house-seoul-gu-v1 | - |
| 76-76 | 선언·문장 | const rows=window.REPORT_DATA.legacy.salesRows;const fmt=n=>(Math.rou… | - | - | - | - | - |
| 79-79 | IIFE | (()=>{const $=id=>document.getElementById(id),num=id=>Number($(id).va… | REPORT_ASSESS | - | - | house-inspection-v1 | - |
| 83-168 | IIFE | v6-5 L65-nav R5: 2단 메뉴(v4.2 스크립트 대체). 보이는 섹션의 하위 메뉴를 강조하고 그 상위 메뉴를 펼친다 | - | - | - | - | - |
| 172-232 | IIFE | v6 L-trust 공용(일찍 로드: #recommend·#seoul 스크립트보다 앞). window.TS · window.… | TS, COMMUTE | - | - | - | - |
| 233-268 | IIFE | v6-5 L65-clean R4·C3 공용 | BLDREF | - | - | - | - |
| 269-288 | IIFE | v6-5 L65-clean 화면 도우미 window.CLX (일찍 로드, BLDREF 다음) | CLX | - | - | - | - |
| 292-342 | IIFE | v5-B: 비교 단지 선택 공유 상태 window.CMP | CMP | cmp:change | - | house-cmp-v1 | - |
| 346-384 | IIFE | v5-B: 비교 단지 선택 화면(#cmpPick), 섹션 상단 '비교 중' 바(.cmp-bar), 어디서나 쓰는 [data-… | - | - | - | - | - |
| 388-514 | IIFE | v5-B: 선택 단지 집중 비교 (#recommend). 선택은 window.CMP, 가격은 서울 후보 DB의 면적대(수집 … | CMP_REC | - | - | house-my-listings-v1 | #recommend |
| 518-533 | IIFE | 어린이집 공시 window.CHILDCARE: data/seoul/childcare.json (서울시 어린이집 정보, 서울 … | CHILDCARE | - | - | - | - |
| 537-832 | IIFE | v4: 서울 후보 단지 (#seoul). 데이터 data/seoul/*.json 은 GitHub Actions가 매일 채운다… | SD, SD_LIST, SD_GU | - | - | house-seoul-gu-v1 | #seoul |
| 836-867 | IIFE | v5-B: #evaluate 선택 단지 순위 (자동 점수 = #seoul sdScore 5개 항목 × 매수 평가 가중치). … | CMP_EVAL | - | - | - | - |
| 871-906 | IIFE | v5-B: #summary 선택 단지 자동 결론. 기존 4개 단지 메모는 기존 단지가 선택돼 있을 때만 보임 | - | - | - | - | - |
| 910-954 | IIFE | v5-C: 나머지 메뉴 공용 도우미 window.CMPV | CMPV | - | - | - | - |
| 958-1022 | IIFE | v5-C: 선택 단지 개념 위치도(SVG, 지도 타일 없음). window.CMPMAP.svg(items, opt) -> S… | CMPMAP | - | - | - | - |
| 1026-1064 | IIFE | v5-C: #explore 지도·단지 목록을 선택 단지로. 핀·카드 클릭 -> 상세(#selectedDetails), 필터 … | - | - | - | - | - |
| 1068-1112 | IIFE | v5-C: #price #map #life #childcare 선택 단지 자동 표 (서울 후보 DB, 매일 갱신분) | - | - | - | - | - |
| 1116-1164 | IIFE | v5-C: #projects #rebuild #history #future #money #inspection #decisio… | CMP_MONEY | - | - | - | - |
| 1168-1210 | IIFE | v6 L-prefs: 내 조건 섹션(#prefs) 입력 ↔ window.PREFS, 상단 요약 바(#pfBar) | - | - | - | - | #prefs |
| 1214-1275 | IIFE | v6 L-prefs 브리지: 기존 섹션의 중복 입력칸을 숨기고(삭제 안 함) PREFS 값을 써 넣은 뒤 input 이벤트로… | - | - | - | - | - |
| 1279-1354 | IIFE | v6 L-matrix: 비교표·결론 카드 공용 도우미 + ⚠ 규칙 한 곳(window.MX) | MX | - | cmp:change, prefs:change | - | - |
| 1358-1437 | IIFE | v6 L-matrix T2-2: 비교표(매트릭스) #matrix. 열 = 비교 단지(window.CMP.items(), 최대… | - | - | - | - | - |
| 1441-1479 | IIFE | v6 L-matrix T2-3: 핵심 결론 카드 3장(#summary). 종합 1위 / 바로 살 수 있는 최저가 / 통근 최… | - | - | - | - | - |
| 1483-1499 | IIFE | v6 L-menu: 섹션 번호 배지, 보유자금 문구(PREFS), 지도 단지 카드+상세 한 카드로 | - | - | prefs:change | - | - |
| 1503-1541 | IIFE | v6 L-trust T3-2 리스크 통합 + T3-3 통근 연결 (MX 다음에 로드) | TSR | - | prefs:change | - | - |
| 1545-1590 | IIFE | v6 L-trust T3-4 갈아타기(#upgrade): 매수 후보 = 지금 비교 단지(window.CMP) × 범위 안 면… | TSUP | - | cmp:change, prefs:change | - | - |
| 1594-1642 | IIFE | v6 L-trust 섹션 보강(렌더 뒤 DOM 훅, 섹션 위치와 무관) | TSSEC | - | - | - | - |
| 1646-1686 | IIFE | v6 L-trust T3-6 결정 카드 3줄(#evaluate 맨 위). 단지별 카드: | TSCARD | - | - | - | #evaluate |
| 1690-1791 | IIFE | v6 T4-1: 시세 추세 차트(#trendChart) · window.TREND | TREND | - | cmp:change, prefs:change | - | - |
| 1795-1883 | IIFE | v6 T4-3: 정비구역 레이어 window.PJ - #explore 개념 위치도(#autoMap, CMPMAP.svg와 같… | PJ | pj:data, pj:toggle | - | - | - |
| 1887-1900 | window 할당 | v6-5 L65-map: 네이버 지도 스크립트 공용 로더 window.NVL (#nvMap 지도·#projects 지도가 같… | NVL, navermap_authFailure | - | - | - | - |
| 1901-1962 | IIFE | v6 T4-3: #projects 정비구역 지도. 네이버 Dynamic Map 바탕(화면에 가까워지면 비동기 로드) + 선택… | PJMAP | - | - | - | - |
| 1966-1998 | IIFE | v6 T4-3: #projects '선택 단지 반경 1km 안 정비구역' 표 (window.PJ 데이터 사용). 단지별 접힘… | - | - | pj:data | - | #projects |
| 2002-2041 | IIFE | v6 L-polish T5-1: 상단 고정 비교 단지 바(#poBar) 1개 | PO | - | prefs:change | - | #matrixSec |
| 2045-2056 | IIFE | v6 L-polish T5-3: 표 첫 열 고정(sticky left:0)이 스크롤 상자의 안쪽 여백(.scroll padd… | - | - | cmp:change, prefs:change | - | - |
| 2060-2173 | IIFE | v6-5 L65-map C1 | NVMAP | - | pj:toggle | - | #nvMap |

### report.js 영역 안 표식 주석

| 줄 | 영역 | 표식 |
|---|---|---|
| 187 | 172-232 | 통근 (v6-5 L65-clean R1·R3) |
| 1602 | 1594-1642 | #map 통근 표 |
| 1611 | 1594-1642 | 예전 4개 단지 조사 블록 라벨 |
| 1618 | 1594-1642 | 비교표 '가격 위치' 추가 줄 |
| 1632 | 1594-1642 | 결론 카드 1번 가격 옆 거래 수 |
| 1802 | 1795-1883 | 데이터 |
| 1813 | 1795-1883 | 기하: 점 -> 구역 경계 거리(km, 안이면 0) |
| 1824 | 1795-1883 | 투영: CMPMAP.svg와 같은 식(단지 좌표 자동 맞춤, 최소 2km×1.6km) |
| 1829 | 1795-1883 | 상태 |
| 1872 | 1795-1883 | 연결: 지도 다시 그릴 때마다 레이어 복원, 토글 버튼, 구역 클릭 |
| 1917 | 1901-1962 | 대체: SVG 개념 지도 |
| 1926 | 1901-1962 | 네이버 지도 |
| 1955 | 1901-1962 | 연결 |
| 2081 | 2060-2173 | 대체: SVG 개념 위치도 |
| 2088 | 2060-2173 | 네이버 지도 |
| 2149 | 2060-2173 | 정비구역(PJ 레이어 자료 재사용): 선택 단지 2km 안, 반투명 |
| 2163 | 2060-2173 | 시작: #nvMap이 화면 600px 안에 들어오면 |

## market-stats.js (1258줄, 최상위 영역 1개)

| 줄 범위 | 종류 | 설명(머리 주석 첫 줄) | window 공개 | 이벤트 발생 | 이벤트 수신 | localStorage | 화면 섹션 |
|---|---|---|---|---|---|---|---|
| 1-1257 | IIFE | (() => { | - | - | - | - | #market-stats |

### market-stats.js 영역 안 표식 주석

| 줄 | 영역 | 표식 |
|---|---|---|
| 154 | 1-1257 | 기준일 기준 기간 비교(market-periods.json) |

### market-stats.js 함수 목록(IIFE 바로 안쪽)

| 줄 범위 | 함수 |
|---|---|
| 40-45 | el |
| 47-52 | svgEl |
| 54-54 | valid |
| 55-55 | count |
| 56-59 | price |
| 60-60 | date |
| 61-70 | range |
| 72-78 | change |
| 80-96 | sourceLinks |
| 98-100 | info |
| 102-118 | tableShell |
| 120-137 | scrollable |
| 139-143 | bandControls |
| 145-152 | selectControl |
| 155-159 | periodMeta |
| 161-161 | periodReady |
| 162-164 | periodPending |
| 165-165 | effectiveCompare |
| 166-166 | compareLabel |
| 167-167 | pct |
| 168-168 | pair |
| 170-180 | periodMetric |
| 181-183 | lowSample |
| 184-184 | lowTag |
| 185-185 | sampleText |
| 186-208 | windowLine |
| 209-211 | dateOption |
| 212-216 | pendingInfo |
| 217-240 | periodTable |
| 242-244 | hasRanking |
| 246-311 | plotFigure |
| 313-370 | rankingPanel |
| 372-385 | loadHistory |
| 387-387 | monthNumber |
| 389-391 | calendarMonth |
| 393-395 | shortMonth |
| 398-398 | relative |
| 399-399 | historyPercent |
| 400-400 | historyPrice |
| 401-404 | historyCalendar |
| 405-429 | historyWindow |
| 431-473 | historySummary |
| 475-480 | historyHigh |
| 482-486 | historyMark |
| 488-493 | historySwatch |
| 495-569 | historyFigure |
| 571-592 | historyMonthlyTable |
| 594-979 | districtChart |
| 981-1195 | render |
| 1204-1204 | isObject |
| 1206-1214 | readData |
| 1216-1222 | readPeriods |
| 1225-1231 | loadPeriods |
| 1233-1255 | load |

## report-loader.js (112줄, 최상위 영역 1개)

| 줄 범위 | 종류 | 설명(머리 주석 첫 줄) | window 공개 | 이벤트 발생 | 이벤트 수신 | localStorage | 화면 섹션 |
|---|---|---|---|---|---|---|---|
| 1-111 | IIFE | (() => { | REPORT_DATA, SEOUL_DATA, PJ_DATA | - | - | - | - |

### report-loader.js 함수 목록(IIFE 바로 안쪽)

| 줄 범위 | 함수 |
|---|---|
| 9-28 | decodeBoundaries |
| 30-41 | validate |
| 42-57 | fragment |
| 58-66 | script |
| 67-109 | load |
