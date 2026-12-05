# design notes v2 (디자인 개선 단계)

- 입력: report_v1_content.html (수정하지 않음), changelog_v1.md 참고
- 출력: report_v2_design.html
- 작업일: 2026-12-04
- 원칙: 텍스트·수치·링크·계산 로직은 그대로 두고 CSS·마크업 구조·색상만 바꿈. 외부 리소스는 Pretendard 폰트 CDN 1개만 추가.

## 참고 근거

| 근거 | 확인 내용 | 반영 |
|---|---|---|
| TDS Colors (tossmini-docs.toss.im/tds-mobile/foundation/colors) | grey50~900, blue50~900, red50~900, orange/yellow/green/teal/purple 스케일, greyBackground = grey100 | 모든 색을 이 팔레트 값으로만 지정(CSS 변수 `--g50`~`--g900`, `--blue*`, `--red*` 등) |
| TDS Typography (같은 사이트 foundation/typography) | T1 30/40, T2 26, T3 22/31 일반 제목, T4 20, T5 17 본문, T6 15 작은 본문, T7 13 "안 읽어도 됨" | 페이지 제목 30px(T1), 섹션 h2 22px(T3), h3 18px, 본문 16px, 표·카드 본문 14~15px, 보조 13px, 배지 12px |
| TDS Badge (components/badge) | variant fill/weak, color blue·teal·green·red·yellow·elephant | 상태 표시는 weak 배지만 사용 |
| TDS Tab (components/tab) | 4개 이상이면 fluid(가로 스크롤), 선택 상태 굵게, tablist 접근성 | 태블릿·모바일 sticky 가로 스크롤 탭 |
| 앱인토스 컴포넌트 목록 (developers-apps-in-toss.toss.im/design/components) | Top, ListHeader, ListRow, Paragraph, Badge, Tab, Button 등 | Top(헤더), ListRow(단지 리스트·체크리스트), ListHeader(섹션 제목) 구성 참고 |
| 토스증권 실제 화면 (www.tossinvest.com 홈, 삼성전자 주문 화면, 1440px 스크린샷) | 연회색 바탕 위 흰 패널(라운드 약 16px, 그림자 거의 없음), 탭 선택 = 검정 굵은 글씨 + 밑줄, 칩형 세그먼트(회색 바탕, 선택 시 대비), 표 헤더는 작은 회색 글씨, 숫자 우측 정렬, 얇은 행 구분선, 상승 빨강·하락 파랑, 리스트 행 = 왼쪽 이름·오른쪽 금액 | 아래 "주요 변경" 전체 |

- 토스증권 전용 공개 가이드는 없어 TDS 문서와 실제 화면을 함께 근거로 씀. 관찰 스크린샷: 세션 tmp `tossinvest_home.png`, `tossinvest_stock.png`.
- 라이선스: 'Toss Product Sans'는 임베드하지 않음. TDS UI Kit은 앱인토스 파트너용 라이선스가 걸려 있어 패키지나 에셋은 쓰지 않고 공개 문서의 색상값과 크기 체계만 참고함. 외부에 배포하려면 이 점을 다시 검토할 것.

## 주요 변경

### 전체 톤
- 배경 grey100(#f2f4f6), 섹션은 흰 카드(라운드 24px, 모바일 20px), 테두리·그림자 없음. 카드 안의 하위 카드는 흰 바탕 + grey200 1px 테두리(라운드 16px).
- 서체: Pretendard Variable(jsDelivr `pretendard@v1.3.9` dynamic-subset) → system-ui → Apple SD Gothic Neo → Malgun Gothic. 표·금액·점수·입력값은 `tabular-nums`. 한글 줄바꿈은 `word-break: keep-all`.
- 강조색은 blue500 계열 하나. 링크와 작은 파란 글씨는 대비를 맞추려고 blue700(#1b64da)을 씀.
- 기존 주황 테마(원본 2번째 style 블록)와 남색·청록 그라디언트 헤더(1번째 블록)는 모두 제거하고 스타일시트 하나로 합침.

### Top(헤더)
- 그라디언트 대신 흰 카드 Top: 작은 로고(blue500 아이콘) → 30px 굵은 제목 → grey600 부제. 기준일 박스(`.updated`)는 오른쪽에 grey50 칩으로 둠. 모바일에서는 기존처럼 숨기고 부제에 같은 정보가 있음.

### 내비게이션(정보 구조)
- 14개 평면 탭을 5개 그룹 목차로 재구성했다. 문서 섹션 순서와 앵커(#id)는 바꾸지 않았다.
  - 요약: 지도·단지, 핵심 결론*, 매수 평가, 추천, 임장 체크리스트*
  - 가격·자금: 가격, 자금계획, 신축 갈아타기
  - 입지·생활: 지도·교통, 상권·학군, 육아·유치원
  - 미래가치: 정비사업, 재건축, 시세 추세, 미래가치
  - 자료: 자료 출처*, 데이터 출처
  - (*) 새로 추가한 링크. 연결하려고 '핵심 결론' 섹션에 `id="summary"`, '자료 출처 및 기준' 섹션에 `id="sources"`를 추가했다. #inspection은 v1부터 있던 id.
- 1100px 이상: 왼쪽 sticky 목차(200px, 흰 카드, 그룹 제목은 회색 12px, 선택 항목은 grey100 바탕 + 굵게).
- 1099px 이하: 상단 sticky 가로 스크롤 탭(TDS Tab fluid). 그룹 사이에 세로 구분선과 회색 그룹 라벨을 두고, 선택 항목은 grey900 굵은 글씨 + 2px 밑줄. 1440px에서 '데이터 출처'가 잘리던 문제는 왼쪽 목차로 해결함.
- 스크롤 위치에 따라 현재 섹션을 표시하는 스크롤스파이 스크립트를 추가했다(`aria-current="location"`). 가로 탭 모드에서는 선택된 탭이 보이도록 탭 바를 자동으로 가로 스크롤한다. 기존 JS와 독립된 별도 `<script>`.
- 모바일 하단 고정 바(`.bottomnav`)는 링크를 그대로 두고 토스식 하단 탭 스타일로 바꿈.

### 단지 고유색 (TDS 스케일, 4색)
| 단지 | 색 | TDS 토큰 | 흰 바탕 대비 |
|---|---|---|---|
| 중화한신 | #1957c2 | blue800 | 6.6:1 |
| 묵동아이파크 | #ed6700 | orange800 | 3.2:1 (그래픽 기준 3:1 충족) |
| 이문현대 | #109595 | teal600 | 3.7:1 |
| 이문동대우(1차) | #a234c7 | purple500 | 5.5:1 |
- 빨강·파랑(blue500)은 부호 표시용으로 남겨 두려고 단지색에서 뺐다. 한신의 blue800은 진한 남색이라 blue500 강조색과 구분된다.
- 적용 위치: 지도 핀(흰 칩 + 단지색 테두리·꼬리, 글자는 grey900), 지도 범례(4색 원), 단지 리스트 행 점, 핵심 결론 카드, 84㎡ 막대, 매수 평가 카드(점·막대), 상권·학군 카드, 육아 카드, 최종 추천 카드, 시세 추세 차트 선·범례.
- 정비사업 핀은 단지색과 겹치지 않게 상태색으로 바꿈: 진행 grey800, 완료 green800, 일시중단 yellow500(숫자 grey900), GTX-B blue700 점선. 사업 카드의 상태 배지도 같은 색 점을 씀.

### 부호 있는 값 (한국 증권 관례)
- 플러스(잔여·여유) = 빨강(red700 글자 + red50 라벨), 마이너스(부족) = 파랑(blue700 글자 + blue50 라벨).
- 대상: 자금 계산기 '부족/잔여' 열(#financeRows), 갈아타기 '갈아타기 부족/전세 유지 부족' 열(#upgradeRows).
- '부족'이 파란색이라 경고로 읽히지 않을 수 있어, 색만으로 구분하지 않고 '부족'·'잔여'·'여유' 단어를 작은 라벨 칩으로 분리해 항상 앞에 붙였다(텍스트는 v1과 동일).
- 갈아타기 경고 문구(#upWarning)는 부호 값이 아니라 경고라서 빨강 대신 노란 경고 박스(`.warn-text`, yellow50 + 진한 갈색 글자)로 표시해 빨강(플러스)과 섞이지 않게 했다.
- 분담금 계산, 매매가, 추천 상한 등 부호 없는 값은 grey900을 쓰고, 추천 상한 숫자만 blue700으로 강조했다.

### 배지 (TDS Badge weak)
| 상태 | 색 | 위치 |
|---|---|---|
| 표본 부족 | yellow weak | 가격 비교 표 전세가율 |
| 수동 확인 | yellow weak | 데이터 출처 표 |
| 시간대 제한 | red weak | TMAP 표 5곳 + 각주 |
| 미확인 / 미등록 | grey(elephant) weak | K-apt 표, 단지명 매칭 표, KB 표 '미확인' 셀(기존 텍스트를 배지로 감쌈) |
| 참고 | grey weak (새로 추가) | 'KB 일반가와 매물평균가' 제목, '실거래 추세 · 주변 신축 가격 비교' 제목 |
| 자동 갱신 가능 | green weak | 데이터 출처 표 |
| 1순위, 매수 평가 1위 | blue weak | 최종 추천, 점수 카드 |
- yellow weak는 TDS 팔레트 안에서는 글자 대비 4.5:1을 맞출 수 없어 글자색만 #8a5a00(yellow 계열을 어둡게 한 값)으로 정했다. elephant는 색상 페이지에 값이 없어 grey100/grey700로 대체했다.

### 표 (토스 리스트형 테이블)
- 헤더는 배경 없이 grey600 13px, 행 구분선은 grey100 1px, 헤더 아래만 grey200. 첫 열(단지명)은 굵게, 줄바꿈 없음.
- 숫자 열은 우측 정렬(표별 클래스 `t-cmp`, `t-rows`, `t-kb`, `t-st`, `t-tmap`, `t-kapt`, `t-rb`, `t-fut`, `t-fin`, `t-up`, `t-hold`에 nth-child 규칙). JS가 그리는 행도 같은 규칙이 적용되도록 마크업이 아니라 CSS로 처리함.
- 모바일·태블릿: 카드형으로 바꾸지 않고 가로 스크롤을 유지하되, 첫 열을 `position: sticky`로 고정해 스크롤해도 단지명이 보인다. 390px에서 표가 카드 가장자리까지 넓어지도록 여백을 조정함.

### 섹션별
- 지도·단지(#explore): 필터는 토스 칩(회색 → 선택 시 grey900), '정비사업 ON' 토글은 blue weak로 구분. 단지 리스트는 ListRow 형태(왼쪽 점·단지명·메타·태그, 오른쪽 금액·'평형별 시세 보기'). 선택 행은 단지색 왼쪽 바. 지도는 위쪽 정렬. 900px 이하에서는 지도와 리스트를 세로로 쌓음.
- 핵심 결론: 배지 → 단지명(색 점) → 큰 숫자 → 회색 보조 순으로 시각 배치(DOM 순서는 유지, CSS order 사용).
- 매수 평가: 가중치 입력은 토스 TextField(grey50, 라운드 12, 높이 48, 포커스 시 blue500 테두리). 점수 32px 굵게, 1위 배지만 파랑. 장단점 박스는 grey50, 390px에서는 1열.
- 84㎡ 막대: 단지색 둥근 막대, 값 우측 정렬.
- 공지성 박스(`.note`): 왼쪽 굵은 선 대신 grey50 라운드 박스.
- 임장 체크리스트: 리스트 행 높이 52px, 체크박스 22px(accent blue500), 진행률은 blue weak 배지.

### 접근성
- 대비(계산값): 본문 grey800/흰 11.0, 보조 grey600/흰 4.62, 배지 grey700/grey100 6.45, 링크 blue700/흰 5.41, red700/흰 5.26, red700/red50 4.69, blue700/blue50 4.82, yellow 배지 5.63, green 배지 5.35. blue500·red500은 흰 바탕에서 3.71이라 작은 글자에는 쓰지 않고 면·밑줄·포커스에만 씀. grey50 위 grey600이 4.42라 기준일 박스는 grey700로 올림.
- 포커스: 전역 `:focus-visible` 2px blue500 외곽선. 입력란은 테두리와 3px 링. 지도 핀은 점선 테두리.
- 클릭 영역: 필터 칩 44px, 탭 48px, 체크리스트 행 52px, 입력 48px, 하단 탭 52px, 상세 링크 44px. 데스크톱 왼쪽 목차는 마우스 사용을 전제로 38px(목차가 900px 높이 화면에 다 들어가도록).

## JS 변경 (동작 동일, 출력 마크업만)
- `CXK` 단지명→키 매핑 추가(색 클래스용).
- `#bars`: 행에 `cx-*` 클래스와 색 점 추가.
- `#financeRows` 부족/잔여 셀: 인라인 색 스타일 → `val-minus`/`val-plus` 클래스 + `<span class="sign">`.
- `#upgradeRows`: `red`/`green` 클래스 → `val-minus`/`val-plus` + 라벨. `#upWarning` 경고 span: `red` → `warn-text`.
- `#judgeCards`: 카드에 `cx-*` 클래스와 색 점 추가.
- 시세 차트: 선 색을 단지색으로, 격자·축 글자를 grey200·grey600으로.
- 계산식, 입력 id, data 속성, 이벤트 바인딩, localStorage 키는 바꾸지 않음.

## 검증

- 렌더링: 매번 새 탭에서 openTab('about:blank') 후 document.write로 렌더하고 Pretendard 로드(`document.fonts.ready`, 'Pretendard Variable' loaded)를 기다림. error·unhandledrejection·console.error를 잡는 probe 결과 1440/768/390 모두 오류 0건.
  - 참고: 같은 탭에 document.write를 두 번 하면 최상위 `const rows` 재선언 때문에 JS가 실행되지 않는다. 테스트 환경의 문제라 매번 새 탭에서 렌더함.
- 기능(1440px, 실제 입력·클릭):
  - 가중치 미래가치 30→80: 1위 중화한신 82.0 → 83.0 (v1 기록과 같음)
  - 자금 계산기 보유자금 6→7: 추천 상한 8.91억 → 10.47억, 이문현대 26평 '잔여 1.26억'(val-plus)
  - 지도 핀(묵동아이파크) 클릭: 상세 패널 표시, 핀 is-active, 리스트 행 selected
  - 평형 필터 84㎡: 4개 / 59㎡: 2개(핀 2개 흐림) / 가격 낮은순 정렬: 이문대우 1차, 중화한신, 이문현대, 묵동아이파크
  - 정비사업 토글: OFF 시 핀 8개 숨김, 다시 ON
  - 갈아타기: 2행, 가용자금 6→8이면 부족 6.12→4.12억. 대출 9억 입력 시 경고 박스(warn-text) 표시
  - 분담금: 조합원 분양가 13→14이면 추가분담금 5.00→6.00억
  - 체크리스트: 1개 체크 시 '1 / 11 항목 확인'
  - 목차 '자금계획' 클릭: #money로 이동, 해당 항목 active
  - JS가 그린 요소 수: priceRows 12, bars 4, financeRows 12, judgeCards 4, propertyList 4, upgradeRows 2, holdingRows 2, checkRows 11, 차트 요소 36
- 레이아웃: 문서 가로 넘침 없음(scrollWidth = clientWidth: 1425/1425, 753/753, 375/375). 390px에서 `.scroll`·탭·필터 밖으로 뷰포트를 넘는 요소 0개. 1440px에서 TMAP 표를 뺀 모든 표가 가로 스크롤 없이 들어감(TMAP 표는 min-width 900px로 맞춤).
- 텍스트 diff: v1·v2를 1440px에서 렌더해 body innerText의 공백을 모두 지우고 Myers diff로 비교함. 차이는 다음뿐이다.
  1. 내비 그룹 라벨 추가: 요약, 가격·자금, 입지·생활, 미래가치, 자료
  2. 내비 링크 추가: 핵심 결론, 임장 체크리스트, 자료 출처
  3. 내비 링크 순서 변경(그룹 순서대로 재배열, 라벨 텍스트는 같음)
  4. '참고' 배지 2개 추가(KB 일반가 표 제목, 실거래 추세 섹션 제목)
  - 본문 텍스트·수치 차이 0건. href 비교: 새 앵커 #summary·#inspection·#sources 3개만 늘었고 외부 링크와 target="_blank" 20개는 같음. 삭제된 id 0개, 추가된 id 2개(summary, sources).
- 스크린샷(세션 tmp, 뷰포트 단위 캡처. 전체 페이지·큰 clip 캡처는 타임아웃이 나서 스크롤 위치별로 나눠 찍음):
  - 1440: v2_1440_top.jpg, v2_1440_summary_price.jpg, v2_1440_money.jpg (+ 작업 중 v2_1440_00~07.jpg)
  - 768: v2_768_top.jpg
  - 390: v2_390_top.jpg, v2_390_summary.jpg, v2_390_upgrade.jpg (+ v2_390_01~03.jpg)

## 남은 점 / 다음 단계 제안
- 묵동아이파크 orange800은 흰 바탕 대비 3.2:1로 그래픽 기준(3:1)만 넘는다. 글자에는 단지색을 쓰지 않았다.
- 표를 모바일에서 카드형으로 바꾸지는 않았다(가로 스크롤 + 첫 열 고정). 14개 표 모두 카드형으로 바꾸면 마크업 변경이 커서 이번 범위에서 뺐다.
- 갈아타기 '매수 후보' select는 390px에서 옵션 텍스트가 잘려 보인다(네이티브 select 기본 동작, 열면 전체 표시).
- 인쇄 스타일: 목차·탭·필터를 숨기고 카드에 얇은 테두리를 넣음. 실제 인쇄 미리보기는 확인하지 않음.
