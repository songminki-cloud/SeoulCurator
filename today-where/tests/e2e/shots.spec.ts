import { test } from '@playwright/test'

/** 디자인 확인용. 실패하지 않는다 — 화면을 눈으로 보기 위한 것이다. */
const PAGES = [
  { name: 'home-ko', path: '/' },
  { name: 'home-en', path: '/en' },
  { name: 'detail-ko', path: '/e/glass-tools-2026' },
]

for (const page of PAGES) {
  test(`shot:${page.name}`, async ({ page: p }, info) => {
    await p.goto(page.path)
    await p.screenshot({
      path: `tests/shots/${page.name}-${info.project.name}.png`,
      fullPage: true,
    })
  })
}
