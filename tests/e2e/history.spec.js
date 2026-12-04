// Flow (3): history — an analysis appears in history and can be reopened.
//
// Grounded in the live app (2026-12-03): POST /api/analyze saves the record
// to SQLite; /history lists newest first (HistoryTable shows headline,
// prediction badge and a "View" link to /result/:id); reopening a record
// from history preserves the prediction-time verdict.
import { expect, test } from '@playwright/test'

test('an analysis appears in history and reopens with its verdict', async ({ page }) => {
  const marker = `ইতিহাস পরীক্ষা ${Date.now()}`
  const content =
    'বাংলাদেশ ক্রিকেট দল আজ মিরপুর স্টেডিয়ামে অনুশীলন করেছে। অধিনায়ক বলেছেন, আগামী ম্যাচে জয়ের জন্য দল প্রস্তুত। কোচ জানিয়েছেন, ব্যাটসম্যানরা ভালো ফর্মে আছেন এবং বোলাররা নির্ভুল লাইন লেন্থে বল করছেন। দর্শকরা টিকিট কিনতে স্টেডিয়ামের বাইরে লাইনে দাঁড়িয়েছেন।'

  await page.goto('/analyze')
  await page.locator('#headline').fill(marker)
  await page.locator('#content').fill(content)
  await page.locator('form button[type="submit"]').click()
  await expect(page).toHaveURL(/\/result\/\d+$/)
  const resultUrl = page.url()

  await page.goto('/history')
  // Newest first: the record just created is on the first page.
  await expect(page.getByText(marker)).toBeVisible()

  // Reopen it from history: the stored verdict is preserved.
  await page.getByRole('row', { name: marker }).getByRole('link', { name: 'View' }).click()
  await expect(page).toHaveURL(resultUrl)
  await expect(page.getByText(/ভুয়া-সদৃশ|সত্য-সদৃশ|Fake-like|Real-like/).first()).toBeVisible()
})
