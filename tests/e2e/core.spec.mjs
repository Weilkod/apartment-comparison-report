// M-09 E2E 시나리오 5개(조건 입력, 후보, 비교 6개, 공유 주소, 결과 0건). 고정 데이터(워크플로가 고정 커밋 data.json 사용).
// 제품 코드는 고치지 않는다. 화면 문구·구조에 맞춰 역할(role)·이름으로 찾는다.
import { test, expect } from '@playwright/test';
import { openReport, cmpIds, maskMap } from './helpers.mjs';

test('S1 조건 입력: 보유자금을 바꾸면 쓸 수 있는 돈(보유+예비)이 다시 계산된다', async ({ page }) => {
  await openReport(page);
  const box = page.getByRole('spinbutton', { name: '보유자금 (억)' });
  await box.fill('9');
  await box.press('Tab');
  await expect(box).toHaveValue('9');
  const reserve = Number(await page.getByRole('spinbutton', { name: '예비자금 (억)' }).inputValue());
  const usable = (9 + reserve).toFixed(2);
  await expect(page.locator('#prefs')).toContainText(usable + '억');
});

test('S2 후보: 서울 후보 목록이 보이고 비교 담기 버튼이 있다', async ({ page }) => {
  await openReport(page);
  const seoul = page.locator('#seoul');
  await seoul.scrollIntoViewIfNeeded();
  await expect(seoul.locator('button', { hasText: '비교 담기' }).first()).toBeVisible();
  expect(await seoul.locator('button', { hasText: '비교 담기' }).count()).toBeGreaterThan(5);
});

test('S3 비교 6개: 6개까지 담기고 URL ?c=에 6개가 들어간다', async ({ page }, info) => {
  await openReport(page);
  const add = page.locator('#seoul button', { hasText: '비교 담기' });
  for (let n = (await cmpIds(page)).length; n < 6; n++) await add.first().click();
  await expect.poll(() => cmpIds(page).then(x => x.length)).toBe(6);
  // 비교 바의 단지 칩 개수를 직접 세고, 칩 id가 URL ?c= 값과 같은지 확인
  const chips = page.getByRole('region', { name: '비교 중인 단지' }).locator('.po-chip');
  await expect(chips).toHaveCount(6);
  const chipIds = await chips.evaluateAll(es => es.map(e => e.dataset.poId));
  expect([...chipIds].sort()).toEqual([...(await cmpIds(page))].sort());
  await info.attach('compare6', { body: await page.screenshot({ mask: maskMap(page) }), contentType: 'image/png' });
});

test('S4 공유 주소: ?c= 주소를 새로 열면 같은 비교 단지가 복원된다', async ({ page, browser }, info) => {
  await openReport(page);
  const add = page.locator('#seoul button', { hasText: '비교 담기' });
  await add.first().click();
  await add.first().click();
  const ids = await cmpIds(page);
  expect(ids.length).toBeGreaterThanOrEqual(2);
  const url = new URL(page.url());
  // 새 컨텍스트도 프로젝트 기기 설정(PC 1280 / Pixel 7 390)·baseURL·locale을 그대로 받는다
  const use = info.project.use;
  const ctxOpts = Object.fromEntries(['baseURL', 'viewport', 'userAgent', 'deviceScaleFactor', 'isMobile', 'hasTouch', 'locale', 'timezoneId']
    .filter(k => use[k] !== undefined).map(k => [k, use[k]]));
  const ctx = await browser.newContext(ctxOpts);
  const p2 = await ctx.newPage();
  await openReport(p2, url.search);
  expect(await cmpIds(p2)).toEqual(ids);
  // S3와 같은 방식: 비교 바의 단지 칩 개수를 직접 세고, 칩 id가 공유한 ?c= 값과 같은지 확인
  const chips = p2.getByRole('region', { name: '비교 중인 단지' }).locator('.po-chip');
  await expect(chips).toHaveCount(ids.length);
  const chipIds = await chips.evaluateAll(es => es.map(e => e.dataset.poId));
  expect([...chipIds].sort()).toEqual([...ids].sort());
  await ctx.close();
});

test('S5 결과 0건: 가격 범위를 0~0.5억으로 좁히면 빈 목록 안내가 보이고 비교 담기 버튼이 없다', async ({ page }) => {
  await openReport(page);
  await page.getByLabel('가격 범위 최소 (억)').fill('0');
  const max = page.getByLabel('가격 범위 최대 (억)');
  await max.fill('0.5');
  await max.press('Tab');
  const empty = page.locator('#sdList .rc-empty');
  await expect(empty).toBeVisible();
  await expect(empty).toContainText('지금 조건에 맞는 단지가 없습니다');
  await expect(page.locator('#seoul button', { hasText: '비교 담기' })).toHaveCount(0);
  await expect(page.locator('#seoul')).toBeVisible();
});
