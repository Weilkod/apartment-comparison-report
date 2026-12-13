# 0002 생성물·데이터는 GitHub Actions만 커밋

- 날짜: 2026-12-12
- 상태: active

## 맥락
워크플로 5개가 매일 main에 직접 커밋한다(KST 05:00 `update-data.yml`, 05:20 `update-market-history.yml`, 05:30 `update-projects.yml`, 05:40 `update-childcare.yml`, 07:00 `publish-pages.yml`). 각 워크플로는 `git pull --rebase` 또는 `git reset --hard origin/main` 뒤 재시도하며 push한다.
에이전트 브랜치가 `data.json`(약 5.8MB)이나 `data/seoul/` 생성 파일을 함께 커밋하면 봇 커밋과 충돌하고, 리뷰할 수 없는 큰 diff가 생기며, 다음 수집에서 덮어써진다.

## 결정
- 다음은 GitHub Actions만 커밋한다: `data.json`, `data/seoul/`의 생성 파일(`candidates.json`, `meta.json`, `trend.json`, `childcare.json`, `market.json`, `market-history.json`, `market-periods.json`, `market-daily/`, `cache_*`, `cache_trades/`), `data/projects/`.
- 에이전트는 위 파일을 수정·커밋하지 않는다. 로컬에서 `node update-report-data.mjs`를 돌려도 결과는 커밋하지 않는다.
- 예외(수동 데이터): `data/seoul/config.json`, `data/seoul/manual_bld.json`, `data/seoul/commute_naver.json`은 A3만 수정하고, 사람 승인 뒤 PR로 반영한다.
- `archive/`는 이전 버전 보관본이라 수정하지 않는다. `docs/generated/`는 `npm run codemap`만 쓴다.

## 결과
- 좋은 점: 데이터 충돌이 사라지고 PR diff가 코드만 남는다.
- 비용: 화면 확인에 새 데이터가 필요하면 dev가 main의 데이터 커밋을 받아올 때까지 기다리거나 로컬에서만 생성한다.
- M-06(data.json 분할) 이후 생기는 분할 파일도 같은 규칙을 따른다.

## 확인 방법
`npm run check`의 금지 경로 변경 검사, `.github/workflows/agent-check.yml`(PR → dev, main).
