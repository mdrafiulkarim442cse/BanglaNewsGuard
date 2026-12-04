// Flow (1): analyze a sample article end-to-end.
// Load a real dataset sample -> analyze -> result page shows a verdict.
//
// Grounded in the live app (2026-12-03): the Analyzer's "Load Sample"
// button ([data-testid="demo-load-sample-btn"]) fills #headline/#content
// from /api/samples/next; submitting POSTs /api/analyze and navigates to
// /result/:id, where ResultCard shows "Fake-like" or "Real-like", a
// confidence label ([data-testid="confidence-pct-label"]) and, for the
// calibrated production model, a "Calibrated: sigmoid" badge.
import { expect, test } from '@playwright/test'

test('sample article analyzes end-to-end and shows a verdict', async ({ page }) => {
  await page.goto('/analyze')
  await expect(page.getByRole('heading', { name: 'সংবাদ বিশ্লেষক' })).toBeVisible()

  await page.getByTestId('demo-load-sample-btn').click()
  await expect(page.getByTestId('sample-indicator-panel')).toBeVisible()
  await expect(page.locator('#headline')).not.toBeEmpty()
  await expect(page.locator('#content')).not.toBeEmpty()

  await page.locator('form button[type="submit"]').click()
  await expect(page).toHaveURL(/\/result\/\d+$/)

  // Verdict: the result card states ভুয়া-সদৃশ/সত্য-সদৃশ (in bn) or Fake-like/Real-like (in en).
  await expect(page.getByText(/ভুয়া-সদৃশ|সত্য-সদৃশ|Fake-like|Real-like/).first()).toBeVisible()
  // Calibrated confidence, displayed capped at 99.9% (never 100%).
  await expect(page.getByTestId('confidence-pct-label')).toHaveText(/\d+\.\d%/)
  await expect(page.getByText(/(ক্যালিব্রেটেড|Calibrated): sigmoid/)).toBeVisible()
  // Bilingual plain-language explanation is present for a fresh analysis.
  await expect(page.getByTestId('explanation-summary-card')).toBeVisible()
  // The in-corpus sample reminder is shown for dataset samples.
  await expect(page.getByTestId('in-corpus-sample-note')).toBeVisible()
})

test('empty submission shows a validation error instead of analyzing', async ({ page }) => {
  await page.goto('/analyze')
  await expect(page.getByRole('heading', { name: 'সংবাদ বিশ্লেষক' })).toBeVisible()

  await page.locator('form button[type="submit"]').click()
  await expect(page.getByRole('alert')).toContainText('শিরোনাম বা সংবাদের বিষয়বস্তু লিখুন')
  await expect(page).toHaveURL(/\/analyze$/)
})
