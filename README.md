# 동북권 아파트 매수 비교 리포트

> **현재 운영본: v7** (2026-12-09 KST, 커밋 `c0b16f0` 등 'v7' 표기 커밋 기준. v7 변경 기록 문서는 아직 없음). v6 변경 기록은 `docs/changelog_v6.md`. 이 문서는 현재 사용법을 설명하며, 이전 운영 내역은 아래 버전 표에 남겨 두었습니다.

## v6 기능
| 기능 | 내용 |
|---|---|
| 0 내 조건 (`#prefs`) | 자금·조건·중요도를 한곳에서. `window.PREFS`(`get` `set` `onChange` `money(P)` `budget()`, 이벤트 `prefs:change`), 저장 키 localStorage `house-prefs-v1`. 모든 섹션의 부족액·대출·월 원리금은 `PREFS.money()` 한 식. 기준가 6개월 중위/최근 실거래, 생애최초(LTV 70%·최대 6억), 스트레스 DSR(금리 유형별, 현행 기준 2026-12-31까지). 조건 공유 `?p=`(읽기 전용) |
| 비교 단지 선택 | 기존 `window.CMP`·저장 키 `house-cmp-v1`·`?c=` 그대로 유지(최대 6개). 화면 위 고정 단지 바 하나로 조작 |
| 메뉴 0~7 | 0 내 조건 / 1 후보 찾기 / 2 한눈에 비교(핵심 결론·비교표·지도·평형별) / 3 가격·자금 / 4 입지·생활 / 5 미래가치·출구 / 6 결정·임장 / 7 자료. 기존 섹션 주소(#price 등)는 그대로. 한 번 클릭하면 해당 항목이 강조됩니다. PC 메뉴 이름은 이동·펼침, 화살표는 접기·펼침만 합니다. |
| 비교표·산점도 | `#matrix`(`window.MX`): 점수·기준가·거래 수·부족액·통근·미래가치, 펼치면 리스크. 아래 '필요 자기자금 × 미래가치' 산점도(세로축 자동 맞춤) |
| 시세 추세 | `data/seoul/trend.json`(2023-12~ 분기 중위가·거래 수). `update-data.yml`(매일 05:00 KST)이 `scripts/update_data.mjs`·`scripts/trend.mjs`로 갱신, 지난 달은 캐시(`data/seoul/cache_trades/`) |
| 네이버 통근 실측 | `data/seoul/commute_naver.json`: 네이버지도 대중교통 평일 07:30 출발 최단 시간(뚝섬역·봉은사역, 1,250개 단지, 2026-12-10 기준). **자동 갱신 없음 - 사용자가 요청할 때만 다시 조회.** 경로 상세는 저장하지 않음. 없으면 직선거리 추정 |
| 정비구역 | `data/projects/`(zones.json·boundaries.geojson·meta.json). `.github/workflows/update-projects.yml`(매일 05:30 KST)이 `scripts/update_projects.mjs`로 UPIS 경계·서울 열린데이터·정비사업 정보몽땅을 받아 후보 단지 반경 2km 구역만 저장(실패 시 이전 자료 유지) |
| 네이버 지도 | `#nvMap` 한눈에 비교 및 `#projects` 정비구역 지도 바탕. 스크립트 주소의 Client ID(`ncpKeyId`)는 공개값이며 등록 주소(weilkod.github.io)에서만 동작, **Client Secret은 쓰지 않음.** 실패하면 SVG 개념 지도로 대체 |
| 서울 후보 목록 | PC는 정렬·고정 열을 갖춘 16열 표(표 안에서 가로 스크롤), 모바일은 카드. 가장 가까운 어린이집·유치원 거리 및 용적률·주차의 조사 출처를 표시합니다. |

중화한신 · 묵동아이파크 · 이문현대 · 이문동대우 1차 4개 단지에서 출발해 실거래, 통근, 단지 정보, 자금 계획을 비교하는 단일 HTML 리포트입니다. v4부터 서울 전체에서 내 조건에 맞는 후보 단지를 매일 자동으로 찾는 `서울 후보 단지` 섹션이 있고, v5부터는 그 후보 중 최대 6개를 골라 집중 비교할 수 있습니다(기본: 기존 4개 단지).

- 페이지: https://weilkod.github.io/apartment-comparison-report/ (후보 섹션: `#seoul`)
- AI 에이전트 작업 규칙: [AGENTS.md](AGENTS.md)

## 편집하는 파일
- `index.html`은 화면 틀, `report.js`와 `market-stats.js`는 렌더러입니다. 브라우저는 `data.json` 하나에서 화면 데이터를 읽습니다. [데이터 수정 및 갱신 방법](DATA-UPDATE.md)을 참고하세요.
- 비교 단지 선택(v5-B): `window.CMP`: `ids`, `items()`, `add(id)`, `remove(id)`, `set(ids)`, `has(id)`, `reset()`, `onChange(fn)`, `ready`(Promise), 문서 이벤트 `cmp:change`. 선택은 localStorage `house-cmp-v1`과 주소 `?c=id1,id2`에 저장됩니다(최대 6개, 최소 1개). `#recommend` `#evaluate` `#summary`가 선택을 따라 바뀝니다. v5-C부터 나머지 메뉴(`#price` ~ `#decision`)와 `#explore` 지도도 선택 단지 기준입니다. 한눈에 비교 지도는 네이버 Dynamic Map을 사용하며 실패하면 SVG 개념 위치도로 표시하고, 기존 4개 단지의 수동 조사 내용은 기존 단지를 골랐을 때만 각 섹션의 '기존 4개 단지 조사'로 보입니다.
- `scripts/seoul_score.mjs`: 후보 점수·필터 계산. **`report.js`의 `#seoul` 블록에 같은 점수 식이 있습니다. 기본 조건에서는 두 결과가 같고, 화면은 내 조건(자금·기준가·가격 범위 등)을 입력으로 더 반영합니다(`docs/reports/score-diff-2026-12-12.md`). 처리 방향을 정하기 전에는 점수 결과를 바꾸지 않습니다(`docs/decisions/0004-score-single-source.md`).**
- `scripts/update_data.mjs`: 매일 데이터 갱신 스크립트(GitHub Actions에서 실행)
- `data/seoul/config.json`: 수집 범위·기준(면적대 중위가 1억~100억 `priceFloorManwon`·`priceCeilingManwon`(v7부터, 화면의 '가격 범위' 메뉴에서 거름), 300세대, 통근 목적지 등)

## 폴더
| 폴더 | 내용 |
|---|---|
| `data/` | 4개 단지 비교용 수집 원자료와 집계 (국토부 매매·전월세 실거래, K-apt 단지정보·공용관리비) |
| `data/seoul/` | 서울 후보 단지 데이터(아래 표) |
| `scripts/` | 데이터 갱신·점수 계산 코드 |
| `.github/workflows/` | 매일 자동 갱신 워크플로 |
| `docs/` | 변경 기록(changelog), 디자인 근거, 데이터 요약 |
| `archive/` | 이전 버전 (v0 원본 → v1 → v2 → v4.2 `report_v4_2.html` → v5-B `report_v5_b.html` → v5-C `report_v5_c.html` → v6-1~v6-4 `report_v6_*.html`) |

## 자동 갱신
| 무엇 | 언제 | 누가 | 결과 파일 |
|---|---|---|---|
| 화면 데이터 묶음 갱신 및 Pages 배포 | 매일 07:00 KST | GitHub Actions `publish-pages.yml` | `data.json` |
| 서울 25개 구 매매 실거래(최근 6개월), 새 단지의 건축물대장·카카오 위치 조회, 후보 계산 | 매일 05:00 KST | GitHub Actions `update-data.yml` | `candidates.json`, `meta.json`, `cache_*.json` |
| 시세 추세(분기) | 매일 05:00 KST | `update-data.yml` | `trend.json`, `cache_trades/` |
| 서울 시장 장기·기간 집계 | 매일 05:20 KST | GitHub Actions `update-market-history.yml` | `market-history.json`, `market-periods.json`, `market-daily/` |
| 정비구역 경계·목록·진행단계 | 매일 05:30 KST | GitHub Actions `update-projects.yml` | `data/projects/*` |
| 서울 어린이집 | 매일 05:40 KST | GitHub Actions `update-childcare.yml` | `childcare.json`, `cache_childcare_geo.json` |
| 네이버 통근(평일 07:30) | 수동(사용자가 요청할 때만) | 브라우저 조회 | `commute_naver.json` |

- Actions 비밀값: `DATA_GO_KR_SERVICE_KEY_DECODING`, `KAKAO_REST_API_KEY`, `SEOUL_OPEN_API_KEY`(어린이집) (Settings > Secrets and variables > Actions). 값은 Doppler `api-id-pw/dev`와 같습니다.
- 수동 실행: Actions 탭 > `서울 후보 단지 데이터 갱신` > Run workflow.
- 실거래 조회가 20% 넘게 실패하면 기존 데이터를 그대로 두고 실패로 끝납니다(GitHub가 메일로 알림).
- 공개 저장소의 Actions 로그는 누구나 볼 수 있습니다. 스크립트는 키 값을 출력하지 않습니다.

## `data/seoul/` 파일
| 파일 | 내용 |
|---|---|
| `candidates.json` | `data.json`에 묶이는 후보 단지(거래 2건 이상 면적대 중 6개월 중위가가 `config.json` 가격 범위(현재 1억~100억) 안인 면적대가 하나라도 있고 300세대 이상). 면적대마다 `inRange`(범위 안 여부)가 있고, 범위 밖 면적대는 화면 계산에서 뺍니다 |
| `meta.json` | 갱신 시각, 거래 기간, 건수, 오류 |
| `cache_bld.json`, `cache_geo.json` | 건축물대장·카카오 조회 캐시(지번 단위). 새 단지만 추가 조회 |
| `commute_naver.json` | 네이버 평일 07:30 출발 기준 통근 시간(1,250개 단지) |
| `manual_bld.json` | 용적률·세대당 주차 보완 조사값과 출처 |
| `config.json` | 수집 설정 |

## 데이터 기준
- 4개 단지 비교 섹션: 실거래 2026-12-04 조회(계약 2025-12 ~ 2026-12), K-apt 공용관리비 2026년 10월분. 이 섹션들은 자동 갱신되지 않습니다.
- 서울 후보 단지: 매일 갱신. 최근 1~2개월 거래는 신고기한(30일) 때문에 늦게 채워집니다. 해제·직거래 제외.

## 버전
| 버전 | 내용 |
|---|---|
| v0 | 기존 배포본 |
| v1 | 실거래 비교표, 통근 경로, K-apt 주차·관리비, 데이터 출처 섹션 |
| v2 | 토스 디자인 시스템(TDS) 참고 디자인 개선 |
| v3 | 보유자금·가중치에 따른 추천 분류(바로 가능 / 조금 부족 / 예산 초과), 내가 본 매물 추가 |
| v4 | 서울 후보 단지 섹션(매일 자동 갱신, 조건 필터, 자동 점수, TMAP 통근 확인) |
| v4.1 | 예비자금을 쓸 수 있는 돈에 더하도록 자금 계산 변경 |
| v4.2 | 상위·하위 2단 메뉴, '내 조건 추천' → '4개 단지 집중 비교', 서울 후보 단지 구 선택 |
| v5-C | 나머지 메뉴·지도를 선택 단지 기준으로(자동 개념 위치도, 섹션별 자동 표, 기존 4개 단지 조사는 접어서). 이전 화면은 `archive/report_v5_b.html` |
| v6-1~v6-4 | 내 조건 통일·메뉴 0~7·비교표·추세·통근 실측·정비구역 지도·상단 단지 바·산점도(`docs/changelog_v6.md`) |
| v5 | 후보 DB 가격범위 9억~12억(면적대 중위가), 비교 단지 선택(서울 후보에서 최대 6개, `window.CMP`) · 메뉴 '선택 단지 집중 비교'. 이전 화면은 `archive/report_v4_2.html` |
| v6-5 | 메뉴 1클릭 수정, 서울 후보 표, 네이버 비교 지도, 조사 근거 및 미확인 점수 처리. 직전 화면은 `archive/report_v6_4.html`. |
| v7 | 수집 가격 범위 9억~12억 → 1억~100억(화면 '가격 범위' 메뉴로 거름), 다른 섹션 대표 평형도 가격 범위 안 면적대 우선, 네이버 통근 실측 확대(커밋 `c0b16f0`·`c6c473f`·`194d405`·`d856729`) |

API 키와 인증 정보는 이 저장소에 넣지 않습니다.
