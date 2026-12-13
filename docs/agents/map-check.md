# 네이버 지도 점검 (M-00 준비)

확인일: 2026-12-13 10:50 KST 무렵, 운영 사이트 https://weilkod.github.io/apartment-comparison-report/ , Chromium(사용자 로그인 브라우저), PC 1280px.

## 1. 브라우저 확인 결과(확인한 것)
| 항목 | 결과 |
|---|---|
| 첫 로드 직후 `window.naver.maps` | 없음. 지도 스크립트 요청 없음 |
| #nvMap(지도 · 선택 단지 위치와 카드)까지 스크롤 | `oapi.map.naver.com/openapi/v3/maps.js` 요청(약 217ms) → `oapi.map.naver.com/v3/auth` 인증 요청 → 지도 타일 로드 |
| 로딩 방식 | 지연 로딩(화면에 지도 영역이 들어올 때 로드). 실패 아님 |
| 오류 문구 | 지도 영역에 실패·인증 오류 문구 없음, 단지 마커·확대/축소 버튼 표시 |
| 지도 영역 | 높이 약 634px, 버튼(전체/59㎡/84㎡/대형/정비사업 지도 닫기) |

인증 요청 URL에 `ncpKeyId`가 들어 있다(공개 가능 값). 이 문서에는 값을 적지 않는다.

## 2. 확인하지 못한 것
- 이 키가 새 Maps 상품(NCP Maps) 키인지, 무료 이용량, 콘솔 월 한도 설정: 콘솔 로그인이 필요해 확인 못 함
- localhost(로컬 미리보기·CI)에서 지도 인증이 되는지: 확인 안 함. E2E(M-09)는 지도 요청을 막고 진행

## 3. 사용자가 NCP 콘솔에서 할 일(체크리스트, 약 15~20분)
1. NCP 콘솔 로그인(대표 계정) → Services > AI·NAVER API(또는 Maps) > Application 목록에서 이 사이트용 앱 확인
2. 앱의 인증 정보에서 Client ID가 사이트의 `ncpKeyId`와 같은지, 상품이 새 Maps(Dynamic Map)인지 확인
3. Web 서비스 URL 등록 목록 확인: `https://weilkod.github.io` 포함 여부, 필요하면 `http://localhost:5174`~`5177` 추가 여부 결정
4. 이용량 화면에서 지난달·이번 달 Dynamic Map 호출 수 기록
5. 무료 이용량 수치를 NCP 요금 안내 본문에서 다시 확인(계획표의 600만 건은 미검증)
6. 월 사용 한도(또는 알림)를 무료량 이하로 설정
7. 결과(키 상품, 이용량, 한도 설정 여부)를 A1에 전달. 키 값·비밀키(Client Secret)는 보내지 않는다
