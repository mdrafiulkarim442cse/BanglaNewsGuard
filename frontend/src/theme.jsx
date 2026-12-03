// Theme (dark/light) provider.
// Choice: 'light' | 'dark' | 'system'. Persisted in localStorage under
// 'bng-theme'. When no choice is stored, the OS prefers-color-scheme
// media query decides. The resolved theme is applied by toggling the
// `dark` class on <html> (Tailwind v4 class-based dark variant — see
// index.css `@custom-variant dark`). An inline script in index.html
// applies the same logic before first paint so there is no theme flash.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { THEME_CHOICES, THEME_STORAGE_KEY, prefersDark, ThemeContext } from './themeContext'

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (THEME_CHOICES.includes(stored)) return stored
  } catch { /* storage unavailable — fall through to system */ }
  return 'system'
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readStoredTheme)
  const [osDark, setOsDark] = useState(prefersDark)
  const resolvedTheme = theme === 'system' ? (osDark ? 'dark' : 'light') : theme

  // Sync the resolved theme to the document (class + color-scheme) and
  // persist the choice. The inline script in index.html already applied
  // the same class before first paint, so this never flashes.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark')
    document.documentElement.style.colorScheme = resolvedTheme
    try { localStorage.setItem(THEME_STORAGE_KEY, theme) } catch { /* ignore */ }
  }, [theme, resolvedTheme])

  // Follow OS changes while the choice is 'system'.
  useEffect(() => {
    if (theme !== 'system') return undefined
    let mq
    try { mq = window.matchMedia('(prefers-color-scheme: dark)') } catch { return undefined }
    const onChange = (e) => setOsDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme])

  const setTheme = useCallback((choice) => {
    if (THEME_CHOICES.includes(choice)) setThemeState(choice)
  }, [])

  const cycleTheme = useCallback(() => {
    setThemeState((t) => (t === 'light' ? 'dark' : t === 'dark' ? 'system' : 'light'))
  }, [])

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme, cycleTheme }),
    [theme, resolvedTheme, setTheme, cycleTheme],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
