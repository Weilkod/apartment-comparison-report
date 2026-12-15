# 코드 환경 인계: 2주차 중간 지점

> 2026-12-15 ADR 0006(WO-20261215-12): 이 문서의 LHCI(임계값·warn→error)·G1(계측)·E2E 10 passed 관련 지시는 중단됐다. LHCI는 제거, E2E는 핵심 흐름 2개, M-02는 접음. 현재 기준은 `AGENTS.md`와 `docs/status/STATUS.md`.

- 브랜치: agent/A1-handoff / 레인: A1 / 리뷰: A8 / 게이트: -
- 시작: 2026-12-13 / 마지막 갱신: 2026-12-13 12:46 KST
- 상태: 인계(다음 세션이 이어받을 것)

## 목적
1~2주차는 git push가 안 되는 브라우저 환경에서 GitHub 웹 업로드와 Actions 결과만으로 작업했다. 이후 작업은 git이 되는 코드 환경(Claude Code, Codex 등)에서 이어간다. 새 세션이 이 파일과 `docs/plans/active/ROADMAP-v2.md`만 읽고 바로 시작할 수 있게 하는 것이 목적이다.

## 0. 새 세션 시작 순서
1. 읽기: `AGENTS.md` → `docs/status/STATUS.md` → 이 파일 → `docs/plans/active/ROADMAP-v2.md` → 이어받을 브랜치의 인계 파일
2. 확인 명령(Node 22 이상). 처음 한 번은 push 권한부터 본다:
```
gh auth status              # 또는 git push --dry-run 으로 쓰기 권한 확인
git config user.name && git config user.email
git fetch --all --prune
git checkout dev && git pull
git log -5 --oneline        # 기대: 이 인계 PR 병합 커밋, 그 아래 9a8a258(PR #9 병합)
npm run check               # 기대: FAIL 0, WARN 0
npm test                    # 기대: fail 0(dev 기준 파일 7개, tests 65)
```
3. E2E·미리보기(필요할 때): `npx playwright install chromium`. 미리보기용 data.json은 `git show origin/main:data.json > data.json`으로 받고 끝나면 `git checkout -- data.json`(또는 삭제)한다. python이 없으면 `npx http-server -p 5174`. 자세한 명령은 `docs/status/branches/agent-M-24-modules.md`의 "로컬 git 환경에서 이어가기" 명령을 따른다(그 파일은 agent/M-24-modules 브랜치에 있다). data.json은 미리보기용으로만 받고 커밋하지 않는다.
4. 숫자가 기대와 다르면 작업을 시작하지 말고 먼저 원인을 이 파일의 '발견'에 적는다.

## 1. 지금 상태(2026-12-13 12:46 KST)
| 대상 | 상태 | 다음 행동 |
|---|---|---|
| main | `1e843ca`(봇 데이터 커밋). 1~2주차에 사람·에이전트 변경 없음. 운영 사이트 정상 | 금요일 G0 릴리스 때만 바뀐다 |
| dev | `9a8a258`(PR #9 병합) + 이 인계 PR. main의 봇 데이터 커밋 5개 이상 미반영 | A1이 main→dev 병합(아래 2-2) |
| PR #10 agent/M-24-modules | 열림, 병합 안 함. report.js를 `js/` 모듈 19개로 분리(글자 그대로). CI 전부 성공(agent-check FAIL 0·WARN 1, e2e 10 passed, 점수 1,242개 차이 0) | 아래 2-1 |
| PR #6 agent/M-02-analytics | 열림, G1 대기, 병합 금지. analytics.js(ID 없으면 무동작), 이벤트 사전, 마스킹·고지 초안, GA4·Clarity 설정 기록 | 사람 G1 승인 뒤 index.html 연결 |
| 병합 끝난 브랜치 | harness, agent/M-00-map-check, agent/M-00-console-result, agent/M-03-baseline, agent/M-04-safety, agent/M-09-e2e, agent/W1-close | 지워도 된다(사람 확인 후) |
| monthly-floor-area-csv | PR #1 닫힘(병합 안 됨) | 사람에게 지울지 물어본다 |

GitHub 설정: ruleset "main 보호(삭제·강제 덮어쓰기 금지)"가 main·dev에 걸려 있다. PR 필수는 아직 없다. 데이터 수집 워크플로 5개가 GITHUB_TOKEN으로 main에 직접 push하기 때문이다(개인 저장소라 Actions 우회 설정 불가). PR 필수를 켜려면 수집 워크플로를 deploy key 방식으로 바꿔야 한다(사람 승인 필요, 로드맵 H-3).

## 2. 바로 할 일(순서대로)
### 2-1. PR #10(M-24) 마무리
작업 위치: `git checkout agent/M-24-modules`(또는 `git worktree add ../w-M-24 agent/M-24-modules`). dev에서 하지 않는다.
- [ ] A8 리뷰(만든 쪽과 다른 제공사 모델). 특히 볼 것: `report-loader.js`의 모듈 실행 방식(전부 받은 뒤 한 번에 순서대로 실행), `.github/workflows/publish-pages.yml`의 `js/` 검사·복사(빠지면 릴리스 뒤 운영 화면이 멈춘다)
- [ ] AGENTS.md의 report.js 언급 갱신(1절 화면 파일, 2-5 큰 파일, 3절 score-diff 설명, 5절 레인 표·영역 줄 표, 9절 알려진 문제). `js/` 모듈과 ARCHITECTURE.md 코드맵 표 기준으로 바꾼다. LESSONS.md L-001·L-003 줄은 과거 사례라 `<!-- path-check: ignore -->`를 붙인다. AGENTS.md는 사람 승인 대상이므로 PR #10 브랜치에 커밋하고 PR 본문에 적는다. 끝 조건: agent-check [e] WARN 0
- [ ] A3 레인 파일을 A4가 고친 것(`report-loader.js`, `scripts/agent-check.mjs`, `scripts/gen-codemap.mjs`, `scripts/diag/score-diff.mjs`, `.github/workflows/publish-pages.yml`)에 대해 A3 검토 또는 A1 승인 기록
- [ ] 최신 dev로 rebase 후 `npm run check`, `npx playwright test`(10 passed), score-diff 차이 0 재확인
- [ ] PC·모바일 캡처를 PR에 첨부(AGENTS.md 7절)
- [ ] 사람 승인(화면 로딩 방식과 기존 워크플로가 바뀌는 PR) 뒤 dev 병합. 병합 뒤 `docs/plans/active/ROADMAP-v2.md` 상태 갱신

### 2-2. main→dev 병합(A1)
- `git checkout dev && git merge origin/main` 후 push. 봇 데이터 커밋만 들어오므로 충돌이 없어야 한다. 충돌이 나면 멈추고 기록한다.

### 2-3. M-24 병합 뒤 동시에 시작할 수 있는 작업
| 작업 | 레인 | 브랜치 | 선행·게이트 | 메모 |
|---|---|---|---|---|
| M-05 화면 흔들림(CLS)·렌더 차단 | A4 | agent/M-05-cls | M-24 | LHCI 2차 임계값은 PSI 기준 숫자라 그대로 쓰지 말고 `docs/reports/lhci-calibration-2026-12-13.md` 방식으로 다시 잡는다 |
| M-15a 지도 시험판(?ui=map) | A6 | agent/M-15a-map-lab | M-00(완료), M-24 | 새 파일만, 기본 화면 영향 0. 지도 호출량은 NCP 한도 안(일 200,000·월 5,000,000) |
| M-06 data.json 분할 | A3 | agent/M-06-split | M-24, G2 | 점수 차이 0, 첫 전송 300KB 이하, ?c= ?p= 복원 테스트. 운영 반영은 G2 |
| M-07 정비구역 경계 경량화 | A3 | agent/M-07-geo | M-03(완료) | 원본 boundaries.geojson은 지우지 않는다. 대표 육안 승인 |
- 같은 파일을 두 레인이 고치지 않게 레인 표(AGENTS.md 5절, M-24 뒤에는 ARCHITECTURE.md 코드맵 표)를 먼저 본다.
- 병렬 작업은 worktree로 나눈다. 예: `git worktree add ../w-M-05 -b agent/M-05-cls dev`. 미리보기 포트는 AGENTS.md 3절(A4 5174, A5 5175, A6 5176, A7 5177).

### 2-4. 사람 답을 받으면 진행
- G1 승인 → PR #6 index.html 연결(A4), 설치 뒤 PSI 재측정, G1+ 녹화 10건 점검(사람). LHCI·점수 검사를 warn에서 error로 올릴지도 G1에서 함께 정한다.
- ADR 0004 답변 → M-04 1단계(점수 단일 출처). 답변 전에는 점수 결과를 바꾸는 변경 금지.

## 3. 사람 대기(질문을 모아 한 번에)
1. ADR 0004 질문 4개(`docs/decisions/0004-score-single-source.md`, 특히 생애최초 15억 초과 한도 정책)
2. G1: PR #6 연결 승인, CI 게이트 단계 올리기
3. M-01: 대표 상담 2회 동석과 관찰 기록(양식·과업 초안은 저장소 밖, 사용자 PC에 있음)
4. G0: dev→main 릴리스(금요일). 첫 릴리스 후보는 dev의 문서·검사·테스트 변경(화면 변경 없음)
5. PR #10 병합 결정(화면 로딩 방식, publish-pages.yml 변경 포함)
6. 선택: GA4 데이터 보존 기간 2개월→14개월, 남은 브랜치 정리

## 4. 이 환경에서 알아 둘 것
- 커밋은 git push로 한다. 웹 업로드는 더 이상 쓰지 않는다. 한 커밋에 한 가지 변경, 커밋 메시지는 `M-xx: 무엇을`.
- 외부 콘솔(GA4, Clarity, 네이버 클라우드)은 사람 계정이다. 에이전트는 로그인하지 않는다. 설정 기록은 PR #6의 docs/analytics.md(GA4·Clarity)와 `docs/agents/map-check.md`(지도)에 있다.
- 공개 가능 값: GA4 측정 ID, Clarity 프로젝트 ID, 네이버 지도 ncpKeyId. 그 밖의 값(IP, 계정, 고객 정보)은 저장소·PR·로그에 쓰지 않는다.
- 내부 방문 제외: Clarity IP 차단과 GA4 내부 트래픽 필터(활성)에 작업 PC의 공인 IP가 들어 있다. IP가 바뀌면 사람이 두 곳에서 다시 등록한다. IP 값은 저장소에 적지 않는다.
- LHCI 점수는 실행마다 흔들린다(PC 64~78). 1회 값으로 판단하지 않고 3회 중앙값, 여러 실행의 중앙값으로 본다.
- 운영 배포는 main push와 매일 07:00 KST(publish-pages 스케줄)에만 일어난다. dev와 작업 브랜치는 운영에 영향이 없다.

## 5. 저장소 밖에 있는 것
- 실행계획 원본 엑셀 v2(7주 25작업, 사용자 PC). 작업 목록·게이트·완료 기준 요약은 `docs/plans/active/ROADMAP-v2.md`로 옮겼다.
- M-01 상담 관찰 양식(사용자 PC, 계획상 저장소에 올리지 않음). 과업 T1~T5 정의는 ROADMAP에 옮겼다.

## 발견
- 2026-12-13 비인증 GitHub API는 시간당 60회라 인계 작업 중 한도에 걸렸다. 코드 환경에서는 `gh` 인증 또는 git 명령을 쓴다(LESSONS L-007).

## 결정 로그
- 2026-12-13 사용자 지시로 브라우저 환경 작업을 이 지점에서 멈추고 코드 환경으로 넘긴다. PR #10은 리뷰·사람 결정 전이라 열린 채로 둔다 / 이유: 웹 업로드 병목과 화면 코드 변경은 사람 결정 대상 / 승인: 사용자
