import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.E2E_PORT ?? 3100)

// 이 개발 환경에는 Chromium이 미리 설치되어 있고, Playwright가 기대하는
// 빌드 번호와 다를 수 있다. 실제로 존재할 때만 그 실행 파일을 쓰고,
// 없으면(예: CI) Playwright가 내려받은 브라우저를 그대로 쓴다.
const preinstalled = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium'
const executablePath = existsSync(preinstalled) ? preinstalled : undefined

// 컨테이너에서 root로 도는 경우 Chromium 샌드박스를 쓸 수 없다.
// 개발·CI 환경 한정이며 운영 코드에는 영향이 없다.
const isRoot = typeof process.getuid === 'function' && process.getuid() === 0
const launchOptions = {
  ...(executablePath ? { executablePath } : {}),
  args: isRoot ? ['--no-sandbox', '--disable-dev-shm-usage'] : [],
}

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'on-first-retry',
  },
  // CI에서는 서버를 직접 띄운다. 로컬에서는 이미 떠 있는 서버에 붙는다.
  webServer: process.env.CI
    ? {
        command: `npm start -- -p ${PORT}`,
        url: `http://127.0.0.1:${PORT}`,
        timeout: 120_000,
        reuseExistingServer: false,
      }
    : undefined,
  projects: [
    // iPhone 13 기기 프로필은 기본 브라우저가 WebKit이다.
    // Chromium만 있는 환경이 있으므로 명시적으로 고정한다.
    { name: 'mobile', use: { ...devices['iPhone 13'], browserName: 'chromium', launchOptions } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions } },
  ],
})
