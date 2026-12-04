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
  expect(await page.evaluate(() => localStorage.getItem('bng-lang'))).toBe('en')

  // The choice survives a reload.
  await page.reload()
  await expect(nav.getByRole('link', { name: 'Analyzer' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('bng-lang'))).toBe('en')

  // Back to Bangla.
  await page.getByRole('button', { name: 'বাংলায় দেখুন' }).click()
  await expect(nav.getByRole('link', { name: 'বিশ্লেষক' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('bng-lang'))).toBe('bn')
})

test('complete About page, Footer, all routes, and independent News Translation work across bn and en', async ({ page }) => {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  // Start on /about in default Bangla mode
  await page.goto('http://127.0.0.1:8000/about')
  await expect(page.getByRole('heading', { name: 'প্রকল্প পরিচিতি' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'প্রকল্পের উদ্দেশ্য' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'মূল বৈশিষ্ট্য' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'প্রযুক্তি স্ট্যাক' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'প্রজেক্ট ডেভেলপার' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'একাডেমিক তত্ত্বাবধান' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'প্রকল্পের সংস্করণ ও প্রাতিষ্ঠানিক বিবরণ' })).toBeVisible()
  await expect(page.getByTestId('app-footer')).toContainText('নকশা ও উন্নয়নে')
  await expect(page.getByText('Project Introduction')).toHaveCount(0)
  await expect(page.getByText('Designed & Developed by')).toHaveCount(0)

  // Switch globally to English on /about without reload
  await page.getByRole('button', { name: 'Switch to English' }).click()
  await expect(page.getByRole('heading', { name: 'Project Introduction' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Academic Supervision' })).toBeVisible()
  await expect(page.getByTestId('app-footer')).toContainText('Designed & Developed by')
  await expect(page.getByText('প্রকল্প পরিচিতি')).toHaveCount(0)

  // Persists across reload and across navigation through all routes
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Project Introduction' })).toBeVisible()
  for (const route of ['/', '/analyze', '/dashboard', '/history', '/methodology', '/limitations', '/references', '/about', '/settings']) {
    await page.goto(`http://127.0.0.1:8000${route}`)
    await expect(page.locator('h1').first()).toBeVisible()
    const langAttr = await page.evaluate(() => document.documentElement.lang)
    expect(langAttr).toBe('en')
  }

  // News Content Translation defaults to Never Translate and stays independent from UI language
  const newsGroup = page.getByTestId('news-translation-group')
  await expect(newsGroup).toBeVisible()
  await expect(newsGroup.getByRole('radio', { name: /Never Translate/i })).toBeChecked()
  await newsGroup.getByRole('radio', { name: /Bangla → English/i }).check()
  expect(await page.evaluate(() => localStorage.getItem('bng-news-translation'))).toBe('bn-to-en')

  // Switch UI back to Bangla: News Content Translation remains bn-to-en
  await page.getByRole('button', { name: 'বাংলায় দেখুন' }).click()
  await expect(page.getByRole('heading', { name: 'সেটিংস' })).toBeVisible()
  await expect(newsGroup.getByRole('radio', { name: /Bangla → English/i })).toBeChecked()
  expect(await page.evaluate(() => localStorage.getItem('bng-news-translation'))).toBe('bn-to-en')

  // On Analyzer, news input remains verbatim while optional preview appears in bn-to-en mode
  await page.goto('http://127.0.0.1:8000/analyze')
  const sampleBn = 'বাংলাদেশ ক্রিকেট দল আজ জিতেছে'
  await page.locator('#headline').fill(sampleBn)
  await expect(page.locator('#headline')).toHaveValue(sampleBn)
  await expect(page.getByTestId('analyzer-news-translation-preview')).toBeVisible()
  await expect(page.getByTestId('analyzer-news-translation-preview')).toContainText('bangladesh')

  expect(errors).toEqual([])
})
