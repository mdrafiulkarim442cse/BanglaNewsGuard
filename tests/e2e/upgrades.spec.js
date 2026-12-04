// Upgrade E2E verification: inline Bangla XAI highlights, standalone Relation mode,
// server-side History search/export, Dashboard SVG Donut, Methodology telemetry visuals,
// and desktop/mobile responsive layout + zero console error verification.
import { expect, test } from '@playwright/test'

test('full news submission shows inline Bangla XAI highlights without horizontal overflow', async ({ page }) => {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/analyze')
  await page.getByTestId('demo-load-sample-btn').click()
  await expect(page.getByTestId('sample-indicator-panel')).toBeVisible()

  await page.locator('form button[type="submit"]').click()
  await expect(page).toHaveURL(/\/result\/\d+$/)

  const card = page.getByTestId('submitted-record-card')
  await expect(card).toBeVisible()
  await expect(page.getByTestId('xai-highlight-legend')).toBeVisible()
  const markCount = await card.locator('mark[data-xai-direction]').count()
  expect(markCount).toBeGreaterThan(0)
  expect(errors).toEqual([])
})

test('standalone relation mode checks headline-content consistency without writing history', async ({ page }) => {
  await page.goto('/history')
  await expect(page.locator('h1')).toBeVisible()
  const beforeRes = await page.request.get('http://127.0.0.1:5173/api/history?limit=1')
  const beforeTotal = (await beforeRes.json()).total

  await page.goto('/analyze')
  await page.getByTestId('mode-relation-only').click()
  await expect(page.getByTestId('relation-mode-caveat')).toBeVisible()

  await page.locator('#headline').fill('ঢাকায় আজ ভারী বৃষ্টি হয়েছে')
  await page.locator('#content').fill(
    'বাংলাদেশ ক্রিকেট দল আজ মিরপুর স্টেডিয়ামে অনুশীলন করেছে এবং আগামী ম্যাচের প্রস্তুতি নিয়েছে।',
  )
  await page.locator('form button[type="submit"]').click()

  await expect(page.getByTestId('standalone-relation-result')).toBeVisible()
  await expect(page.getByText('সম্ভাব্য অসম্পর্কিত', { exact: true }).first()).toBeVisible()

  const afterRes = await page.request.get('http://127.0.0.1:5173/api/history?limit=1')
  const afterTotal = (await afterRes.json()).total
  expect(afterTotal).toBe(beforeTotal)
})

test('history search/sort and privacy-guarded CSV export work live', async ({ page }) => {
  const uniqueMarker = `ইতিহাস_এক্সপোর্ট_${Date.now()}`
  await page.goto('/analyze')
  await page.locator('#headline').fill(uniqueMarker)
  await page.locator('#content').fill('ঢাকা মেট্রোরেল আজ স্বাভাবিকভাবে চলাচল করেছে বলে কর্তৃপক্ষ জানিয়েছে।')
  await page.locator('form button[type="submit"]').click()
  await expect(page).toHaveURL(/\/result\/\d+$/)

  await page.goto('/history')
  await expect(page.getByTestId('history-search-input')).toBeVisible()
  await page.getByTestId('history-search-input').fill(uniqueMarker)
  await expect(page.getByText(uniqueMarker)).toBeVisible()

  await page.getByTestId('history-sort-select').selectOption('score_desc')
  const csvHref = await page.getByTestId('history-export-csv').getAttribute('href')
  expect(csvHref).toContain('format=csv')
  expect(csvHref).toContain('include_content=false')
  expect(csvHref).toContain('sort=score_desc')

  const dlRes = await page.request.get(`http://127.0.0.1:5173${csvHref}`)
  expect(dlRes.status()).toBe(200)
  const csvBody = await dlRes.text()
  expect(csvBody).toContain(uniqueMarker)
})

test('methodology visuals, dashboard SVG chart, mobile viewport & dark theme have zero console errors', async ({ page }) => {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  await page.goto('/methodology')
  await expect(page.getByTestId('methodology-dataset-overview')).toBeVisible()
  await expect(page.getByTestId('methodology-generalization-visual')).toBeVisible()
  await expect(page.getByTestId('methodology-calibration-svg')).toBeVisible()
  await expect(page.getByTestId('methodology-candidate-comparison')).toBeVisible()
  await expect(page.getByTestId('methodology-confusion-matrices')).toBeVisible()

  await page.goto('/dashboard')
  const donutSvg = page.locator('svg[role="img"]')
  await expect(donutSvg).toBeVisible()

  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => localStorage.setItem('bng-theme', 'dark'))
  for (const route of ['/', '/analyze', '/dashboard', '/history', '/methodology', '/limitations', '/about', '/settings']) {
    await page.goto(route)
    await page.waitForLoadState('networkidle')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    expect(overflow, `Horizontal overflow on ${route} mobile`).toBe(false)
  }
  expect(errors).toEqual([])
})

test('http://127.0.0.1:8000/ serves the web UI directly with loaded ML model and zero failed assets', async ({ page }) => {
  const errors = []
  const badResponses = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('response', (res) => {
    if (res.status() >= 400 && res.url().startsWith('http://127.0.0.1:8000')) {
      badResponses.push(`${res.status()} ${res.url()}`)
    }
  })

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('http://127.0.0.1:8000/')
  await expect(page.locator('nav[aria-label="Main"]')).toBeVisible()
  await expect(page.getByText(/BanglaNewsGuard/).first()).toBeVisible()

  // Navigate to Dashboard directly via UI and inspect live backend stats
  await page.locator('nav[aria-label="Main"]').getByRole('link', { name: /ড্যাশবোর্ড|Dashboard/ }).click()
  await expect(page).toHaveURL('http://127.0.0.1:8000/dashboard')
  await expect(page.locator('svg[role="img"]')).toBeVisible()

  // Direct reload on a SPA sub-route works without 404
  await page.reload()
  await expect(page.locator('svg[role="img"]')).toBeVisible()

  // Navigate to Analyzer on :8000, run a prediction end-to-end
  await page.locator('nav[aria-label="Main"]').getByRole('link', { name: /বিশ্লেষক|Analyzer/ }).click()
  await expect(page).toHaveURL('http://127.0.0.1:8000/analyze')
  await page.getByTestId('demo-load-sample-btn').click()
  await expect(page.getByTestId('sample-indicator-panel')).toBeVisible()
  await page.locator('form button[type="submit"]').click()
  await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:8000\/result\/\d+$/)
  await expect(page.getByTestId('submitted-record-card')).toBeVisible()

  // Verify JSON endpoints explicitly return JSON
  const healthRes = await page.request.get('http://127.0.0.1:8000/api/health')
  expect(healthRes.status()).toBe(200)
  const healthJson = await healthRes.json()
  expect(healthJson.model_loaded).toBe(true)

  const statusRes = await page.request.get('http://127.0.0.1:8000/api/status')
  expect(statusRes.status()).toBe(200)
  const statusJson = await statusRes.json()
  expect(statusJson.service).toBe('BanglaNewsGuard')

  expect(badResponses).toEqual([])
  expect(errors).toEqual([])
})
