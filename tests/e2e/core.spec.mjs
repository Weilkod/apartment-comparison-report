// 핵심 사용자 흐름 E2E 2개(WO-20261215-12로 5개 → 2개 축소, ADR 0006).
// T1 추천 후보 목록이 뜬다. T2 단지를 비교에 담으면 비교 바·?c=에 들어가고 공유 주소로 다시 열면 복원된다.
// 고정 데이터(워크플로가 고정 커밋 data.json 사용). 제품 코드는 고치지 않는다. 역할(role)·이름으로 찾는다.
import { test, expect } from '@playwright/test';
import { openReport, cmpIds } from './helpers.mjs';

test('T1 추천 후보: 내 조건 기준 서울 후보 목록이 뜨고 비교 담기 버튼이 있다', async ({ page }) => {
  await openReport(page);
  const seoul = page.locator('#seoul');
  await seoul.scrollIntoViewIfNeeded();
  await expect(seoul.locator('button', { hasText: '비교 담기' }).first()).toBeVisible();
  expect(await seoul.locator('button', { hasText: '비교 담기' }).count()).toBeGreaterThan(5);
});

test('T2 단지 비교: 2개 담으면 비교 바와 ?c=에 들어가고, 그 주소를 새로 열면 같은 단지가 복원된다', async ({ page, browser }, info) => {
  await openReport(page);
  const add = page.locator('#seoul button', { hasText: '비교 담기' });
  for (let n = (await cmpIds(page)).length; n < 2; n++) await add.first().click();
  await expect.poll(() => cmpIds(page).then(x => x.length)).toBeGreaterThanOrEqual(2);
  const ids = await cmpIds(page);
  const chipIdsOf = p => p.getByRole('region', { name: '비교 중인 단지' }).locator('.po-chip').evaluateAll(es => es.map(e => e.dataset.poId));
  await expect.poll(async () => [...(await chipIdsOf(page))].sort()).toEqual([...ids].sort());
  // 새 컨텍스트도 프로젝트 기기 설정(PC 1280 / Pixel 7 390)·baseURL·locale을 그대로 받는다
  const use = info.project.use;
  const ctxOpts = Object.fromEntries(['baseURL', 'viewport', 'userAgent', 'deviceScaleFactor', 'isMobile', 'hasTouch', 'locale', 'timezoneId']
    .filter(k => use[k] !== undefined).map(k => [k, use[k]]));
  const ctx = await browser.newContext(ctxOpts);
  const p2 = await ctx.newPage();
  await openReport(p2, new URL(page.url()).search);
  expect(await cmpIds(p2)).toEqual(ids);
  await expect.poll(async () => [...(await chipIdsOf(p2))].sort()).toEqual([...ids].sort());
  await ctx.close();
});
