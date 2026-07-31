import { test, expect } from '@playwright/test'

/**
 * 이 테스트들은 제품 원칙을 지킨다:
 * - 미승인 항목은 발행되지 않는다 (DECISIONS.md D-6, D-14)
 * - 근거는 감추지 않는다 (EVIDENCE_MODEL.md)
 * - 내부값(confidence, 랭킹 신호)은 노출하지 않는다 (API_v1.md)
 */

test('가로 스크롤이 생기지 않는다', async ({ page }) => {
  for (const path of ['/', '/e/glass-tools-2026', '/search', '/saved']) {
    await page.goto(path)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    )
    expect(overflow, `${path} 에서 가로 오버플로`).toBe(false)
  }
})

test('홈은 편집 순위대로 보여준다', async ({ page }) => {
  await page.goto('/')
  const titles = await page.locator('.card-title').allTextContents()
  expect(titles.length).toBeGreaterThan(0)
  expect(titles[0]).toContain('유리와 도구')
})

test('언어 버튼이 라우트를 바꾼다', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page).toHaveURL(/\/en$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')

  await page.getByRole('button', { name: '日本語' }).click()
  await expect(page).toHaveURL(/\/ja$/)
})

test('번역이 없는 항목은 한국어로 폴백한다', async ({ page }) => {
  await page.goto('/en')
  const whys = await page.locator('.card-why').allTextContents()
  // 서리풀 항목은 번역을 넣지 않았다. 빈 값이 아니라 원문이 나와야 한다.
  expect(whys.every((w) => w.trim().length > 0)).toBe(true)
})

test('상세는 왜 오늘인가를 제목보다 먼저 보여준다', async ({ page }) => {
  await page.goto('/e/glass-tools-2026')
  const why = page.locator('.whytoday-lead')
  const title = page.locator('.detail-title')
  await expect(why).toBeVisible()
  const whyBox = await why.boundingBox()
  const titleBox = await title.boundingBox()
  expect(whyBox!.y).toBeLessThan(titleBox!.y)
})

test('근거는 보여주고 내부값은 감춘다', async ({ page }) => {
  await page.goto('/e/glass-tools-2026')
  await expect(page.locator('.evidence-claim').first()).toBeVisible()

  const html = await page.content()
  expect(html).not.toContain('confidence')
  expect(html).not.toContain('quality_score')
  expect(html.toLowerCase()).not.toContain('ai generated')
})

test('저장은 계정 없이 이 브라우저에만 남는다', async ({ page }) => {
  await page.goto('/e/glass-tools-2026')
  await page.getByRole('button', { name: '저장' }).click()

  const stored = await page.evaluate(() => window.localStorage.getItem('tw.saved.v1'))
  expect(stored).toBeTruthy()

  await page.goto('/saved')
  await expect(page.locator('.result').first()).toBeVisible()
})

test('길찾기 링크가 좌표를 담는다', async ({ page }) => {
  await page.goto('/e/glass-tools-2026')
  const href = await page.getByRole('link', { name: /길찾기/ }).getAttribute('href')
  expect(href).toContain('37.5836')
})
