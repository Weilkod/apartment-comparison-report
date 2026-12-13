// M-09 Playwright 설정. PC 1280·모바일 390 두 프로젝트. 정적 서버는 워크플로가 띄운다(E2E_BASE_URL).
// 지도(네이버) 요청은 테스트에서 막고, 화면 캡처 시 지도 영역을 가린다.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 4 : undefined,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://127.0.0.1:5177/',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    timezoneId: 'Asia/Seoul',
    locale: 'ko-KR',
  },
  projects: [
    { name: 'pc1280', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile390', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
});
