// Flow (4): language switch — Bangla/English toggle changes interface text
// and persists.
//
// Grounded in the live app (2026-12-03): the header toggle in Layout.jsx
// flips `lang` between 'bn' (default) and 'en', persists the choice in
// localStorage under 'bng-lang', and swaps nav labels — e.g. 'বিশ্লেষক'
// becomes 'Analyzer' (frontend/src/i18n.jsx).
import { expect, test } from '@playwright/test'

test('language toggle switches interface text and persists across reload', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Main' })
  await page.goto('/')
  await expect(nav.getByRole('link', { name: 'বিশ্লেষক' })).toBeVisible()

  // Bangla (default) -> English.
  await page.getByRole('button', { name: 'Switch to English' }).click()
  await expect(nav.getByRole('link', { name: 'Analyzer' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'বিশ্লেষক' })).toHaveCount(0)
  await expect(page.evaluate(() => localStorage.getItem('bng-lang'))).toBe('en')

  // The choice survives a reload.
  await page.reload()
  await expect(nav.getByRole('link', { name: 'Analyzer' })).toBeVisible()
  await expect(page.evaluate(() => localStorage.getItem('bng-lang'))).toBe('en')

  // Back to Bangla.
  await page.getByRole('button', { name: 'বাংলায় দেখুন' }).click()
  await expect(nav.getByRole('link', { name: 'বিশ্লেষক' })).toBeVisible()
  await expect(page.evaluate(() => localStorage.getItem('bng-lang'))).toBe('bn')
})
