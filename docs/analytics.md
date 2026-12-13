# 분석 계측 설계 (M-02 준비)

상태: 준비(코드·문서만). index.html 연결은 하지 않았다. 측정 ID 전달과 G1 승인 뒤 별도 PR에서 연결한다.

## 1. 원칙
- 측정 ID가 비어 있으면 `analytics.js`는 아무것도 하지 않는다(외부 스크립트·쿠키·전송 0).
- 금액 원값, `?c=`(비교 단지), `?p=`(내 조건)는 밖으로 보내지 않는다. page_location·page_referrer에서 c, p를 지우고, 금액은 구간값만 보낸다.
- 공개 저장소에 넣는 값은 GA4 측정 ID, Clarity 프로젝트 ID뿐(AGENTS.md 4-4).

## 2. 이벤트 사전 (10개, 상한 12개)
| 이벤트 | 언제 | 매개변수(허용 목록) | 성공 지표와의 관계 |
|---|---|---|---|
| cond_done | 내 조건 입력을 마치고 후보로 이동(조건 변경 후 첫 후보 목록 표시) | money_band, preset | 과업 T1 완료율 |
| list_view | #seoul 후보 목록이 화면에 처음 보임 | count, gu_count | T2 도달률 |
| cmp_add | 비교 단지 추가 | count | T3 진행 |
| cmp_full6 | 비교 단지가 6개가 됨 | count | T3 완료 |
| link_copy | '조건 링크 복사' 클릭 | - | T4 |
| section_view | 대단원(h2) 첫 노출 | section | 19개 대단원 사용 여부(M-10 근거) |
| map_open | 네이버 지도 로드 완료 | - | 지도 사용량(M-00 한도 관리) |
| map_fallback | 지도 실패로 대체 화면 표시 | reason | 지도 오류율 |
| empty_result | 후보 0건 | gu_count | T5 |
| load_error | data.json 로드 실패 | reason | 안정성 |

허용 매개변수: section, count, money_band, gu_count, preset, reason, viewport. 그 밖의 키는 버린다.

## 3. 금액 구간
억 단위: 0-3, 3-6, 6-9, 9-12, 12-15, 15-20, 20-30, 30억+. `UJA.moneyBand(12.3)` → `12-15억`.

## 4. Clarity 마스킹 계획
- 프로젝트 설정: Masking mode = Strict(모든 텍스트 가림), 사무실 IP 제외 필터.
- 코드: `#prefs`, `#seoul`, `#matrixSec`, `#price`, `#money`, 비교 중인 단지 바에 `data-clarity-mask="true"`.
- G1+ (2주차 초): 녹화 10건을 사람이 직접 보고 금액·조건값 노출 0건 확인. 노출 시 Clarity 즉시 중지.

## 5. 고지 문구 초안 (화면 하단)
> 이 사이트는 화면 개선을 위해 Google Analytics와 Microsoft Clarity로 방문 통계와 화면 사용 기록(클릭·스크롤)을 수집합니다. 입력한 금액·조건과 비교 단지 정보는 수집하지 않으며, 화면 기록에서도 가려집니다. 수집된 정보는 개인을 식별하는 데 쓰지 않습니다.

문구는 A2(리서치·문구)와 사용자 확인 필요. Clarity 사용 시 쿠키 고지가 필요하다는 것은 계획표 근거(Clarity 공식 FAQ)이며 이번에 원문을 다시 확인하지 않았다.

## 6. index.html 연결안(적용 안 함)
```html
<script>window.UJ_ANALYTICS = { ga4: '', clarity: '' };</script>
<script src="analytics.js" defer></script>
```
이벤트 호출 위치(report.js)는 M-24 모듈 분리 전이라 A4가 별도 PR로 넣는다.

## 7. 검사 방법(G1 증거)
- 코드 검사: 저장소에서 `gtag('event'`·`clarity(` 호출 인자에 금액 원값·`?c=`·`?p=` 가 없는지 확인.
- 브라우저: 측정 ID를 넣은 미리보기에서 네트워크 요청 URL·본문에 `c=`, `p=`, 금액 원값이 없는지 확인.

## 8. 계정 생성 결과 (2026-12-13, A1)
측정 ID는 공개돼도 되는 값이다(AGENTS.md 4-4). index.html 연결은 G1 승인 뒤.

| 도구 | 값 | 설정 |
|---|---|---|
| GA4 | 측정 ID `G-7P52ZLY2QW` (계정·속성 '우리집 찾기', 웹 스트림 https://weilkod.github.io/apartment-comparison-report/) | 시간대 대한민국, 통화 원화. 계정 데이터 공유 옵션 모두 끔. 향상된 측정 중 사이트 검색·양식 상호작용·브라우저 기록 기반 페이지 변경 끔(?c ?p가 든 주소가 자동 전송되지 않게). 데이터 보존 기간은 기본값(2개월). 같은 IP를 내부 트래픽으로 정의하고 Internal Traffic 데이터 필터를 활성으로 바꿈(값은 적지 않음) |
| Clarity | 프로젝트 ID `zs7ipagjrb` (프로젝트 '우리집 찾기') | 마스킹 모드 '엄격한'(모든 텍스트), 쿼리 매개변수 c·p 마스킹. 작업 PC(사무실 겸용) IP를 IP 차단에 등록함(값은 공개 저장소에 적지 않음) |
