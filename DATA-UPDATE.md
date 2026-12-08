# 우리집 찾기: data.json 운영 안내

- `index.html`은 화면 틀, `report.js`와 `market-stats.js`는 렌더러입니다. 페이지는 상대 경로 `./data.json?v=...`를 한 번 읽습니다. 매 요청의 쿼리값과 `cache: 'no-store'`로 캐시를 우회합니다.
- 수동 변경은 루트의 `data.json`만 수정해 `main`에 반영합니다. Pages 배포가 끝나면 새로고침 또는 새 방문부터 반영됩니다. 이미 열어 둔 탭은 자동으로 다시 읽지 않습니다.
- `legacy`는 기존 4개 단지의 고정 조사입니다. `legacy.fragments`에는 기존 표·차트 서식을 유지한 HTML 조각이 있습니다. 고정 조사는 수집 일정과 별개입니다. `seoul`은 후보·통근·보육·시장 통계, `projects`는 정비구역 데이터입니다.
- `sourceDigests`는 수집 원천의 변경 감지용입니다. 수동 수정 시 그대로 둡니다. 해당 원천 파일이 갱신되면 다음 집계에서 그 필드가 수집값으로 바뀝니다.
- 기존 수집 워크플로는 유지합니다. `.github/workflows/publish-pages.yml`이 매일 07:00 KST에 최신 원천을 읽어 `data.json`이 달라지면 이 파일만 커밋하고, 같은 워크플로에서 Pages에 배포합니다. 수집이 늦게 끝난 경우 Actions에서 `refresh_data`를 체크해 수동으로 재실행할 수 있습니다.
- Pages 배포 소스는 `GitHub Actions`로 설정합니다. 로컬에서는 파일을 직접 열지 말고 HTTP 서버로 미리 봅니다. 수집 원천이 있는 저장소에서 `node update-report-data.mjs`를 실행하면 데이터 묶음만 다시 만들 수 있습니다.
