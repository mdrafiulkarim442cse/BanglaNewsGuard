// Flow (2): relation display on the result page.
//
// Grounded in the live app (2026-12-03): /api/analyze returns a `relation`
// block; ResultCard/RelationCard render "Headline–Content Consistency" with
// a combined triage of Related / Possibly Unrelated / Insufficient Evidence.
// The mismatched pair below was verified against the live backend before
// being encoded here: it returns relation_assessment "Possibly Unrelated"
// (low lexical overlap 23%), missing headline terms ঢাকায়, ভারী, বৃষ্টি,
// and a triggered mismatch warning — while the paired model itself still
// says "related", so the triage never overwrites the model verdict.
import { expect, test } from '@playwright/test'

const MISMATCHED_HEADLINE = 'ঢাকায় আজ ভারী বৃষ্টি হয়েছে'
const MISMATCHED_CONTENT =
  'বাংলাদেশ ক্রিকেট দল আজ মিরপুর স্টেডিয়ামে অনুশীলন করেছে। অধিনায়ক বলেছেন, আগামী ম্যাচে জয়ের জন্য দল প্রস্তুত। কোচ জানিয়েছেন, ব্যাটসম্যানরা ভালো ফর্মে আছেন এবং বোলাররা নির্ভুল লাইন লেন্থে বল করছেন। দর্শকরা টিকিট কিনতে স্টেডিয়ামের বাইরে লাইনে দাঁড়িয়েছেন।'

test('sample result shows the headline–content relation display', async ({ page }) => {
  await page.goto('/analyze')
  await page.getByTestId('demo-load-sample-btn').click()
  await expect(page.getByTestId('sample-indicator-panel')).toBeVisible()

  await page.locator('form button[type="submit"]').click()
  await expect(page).toHaveURL(/\/result\/\d+$/)

  await expect(page.getByText(/শিরোনাম–সংবাদ সামঞ্জস্য|Headline.Content Consistency/).first()).toBeVisible()
  // One of the three triage outcomes is shown as the combined assessment.
  await expect(page.getByText(/সম্মিলিত মূল্যায়ন: (সম্পর্কিত|সম্ভাব্য অসম্পর্কিত|অপর্যাপ্ত প্রমাণ)|Combined Assessment: (Related|Possibly Unrelated|Insufficient Evidence)/)).toBeVisible()
})

test('mismatched headline and content shows Possibly Unrelated', async ({ page }) => {
  await page.goto('/analyze')
  await page.locator('#headline').fill(MISMATCHED_HEADLINE)
  await page.locator('#content').fill(MISMATCHED_CONTENT)

  await page.locator('form button[type="submit"]').click()
  await expect(page).toHaveURL(/\/result\/\d+$/)

  await expect(page.getByText(/শিরোনাম–সংবাদ সামঞ্জস্য|Headline.Content Consistency/).first()).toBeVisible()
  await expect(page.getByText('সম্ভাব্য অসম্পর্কিত', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('অমিল শিরোনাম শব্দ:', { exact: true })).toBeVisible()
  await expect(page.getByText(/সম্ভাব্য শিরোনাম–মূলপাঠ অমিল সতর্কতা|Possible Headline.Content Mismatch Warning/)).toBeVisible()
})
