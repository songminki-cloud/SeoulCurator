import { test, expect } from '@playwright/test'

test('액션바가 기본 정보를 가리지 않는다', async ({ page }) => {
  await page.goto('/e/glass-tools-2026')

  // 문서 맨 아래까지 스크롤한 상태 — 액션바가 제자리로 돌아와야 한다.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(300)

  const bar = await page.locator('.actions').boundingBox()
  const facts = await page.locator('.facts').boundingBox()
  const evidence = await page.locator('.evidence-full').boundingBox()

  // 액션바는 사실 목록과 근거보다 아래에 있어야 한다.
  expect(bar!.y, '액션바가 기본 정보 위로 올라옴').toBeGreaterThan(facts!.y + facts!.height)
  expect(bar!.y, '액션바가 근거 위로 올라옴').toBeGreaterThan(evidence!.y)
})

test('스크롤 중에도 길찾기 버튼이 보인다', async ({ page }) => {
  await page.goto('/e/glass-tools-2026')
  await expect(page.getByRole('link', { name: /길찾기/ })).toBeInViewport()
})
