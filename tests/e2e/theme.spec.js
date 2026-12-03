// Flow (5): theme switch — dark/light mode.
//
// Grounded in the live app (2026-12-03): the header toggle
// ([data-testid="theme-toggle"] in Layout.jsx) cycles the theme
// light -> dark -> system (frontend/src/theme.jsx); the choice persists in
// localStorage under 'bng-theme' and the resolved theme is applied by
// toggling the `dark` class on <html> (Tailwind v4 class-based dark
// variant). The OS preference is emulated as light so 'system' resolves
// deterministically to light in this test.
import { expect, test } from '@playwright/test'

test('theme toggle switches to dark and persists across reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  // Seed an explicit 'light' choice so the starting state is deterministic
  // (default is 'system', which follows the OS preference).
  await page.addInitScript(() => localStorage.setItem('bng-theme', 'light'))
  const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'))

  await page.goto('/')
  await expect(await isDark()).toBe(false)
  await expect(page.getByTestId('theme-toggle')).toHaveText(/Light/)

  // light -> dark.
  await page.getByTestId('theme-toggle').click()
  await expect(await isDark()).toBe(true)
  await expect(page.getByTestId('theme-toggle')).toHaveText(/Dark/)
  await expect(page.evaluate(() => localStorage.getItem('bng-theme'))).toBe('dark')

  // The choice survives a reload (no flash back to light).
  await page.reload()
  await expect(await isDark()).toBe(true)
  await expect(page.evaluate(() => localStorage.getItem('bng-theme'))).toBe('dark')

  // dark -> system, which resolves to light under the emulated OS preference.
  await page.getByTestId('theme-toggle').click()
  await expect(await isDark()).toBe(false)
})

test('settings page exposes the theme choice as radio buttons', async ({ page }) => {
  await page.goto('/settings')
  const themeGroup = page.getByRole('radiogroup', { name: 'Theme' })
  await expect(themeGroup).toBeVisible()
  await themeGroup.getByRole('radio', { name: /Dark/ }).check()
  await expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true)
  await expect(page.evaluate(() => localStorage.getItem('bng-theme'))).toBe('dark')
  await themeGroup.getByRole('radio', { name: /Light/ }).check()
  await expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(false)
})
