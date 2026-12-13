// 공통 도우미: 지도 요청 차단, 화면 열기, 비교 상태 읽기
import { expect } from '@playwright/test';

export const MAP_HOSTS = /oapi\.map\.naver\.com|pstatic\.net|nelo\.navercorp\.com/;

export async function openReport(page, query = '') {
  await page.route(MAP_HOSTS, r => r.abort());
  await page.goto('./' + query);
  await expect(page.getByRole('heading', { name: '우리집 찾기', level: 1 })).toBeVisible();
  await expect(page.locator('#seoul button', { hasText: '비교 담기' }).first()).toBeAttached();
}

export const cmpIds = page => page.evaluate(() => (new URL(location.href).searchParams.get('c') || '').split(',').filter(Boolean));

export const maskMap = page => [page.locator('#nvMap')];
