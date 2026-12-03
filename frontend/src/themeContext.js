import { createContext, useContext } from 'react'

export const THEME_STORAGE_KEY = 'bng-theme'
export const THEME_CHOICES = ['light', 'dark', 'system']

export function prefersDark() {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  } catch { return false }
}

export function resolveTheme(choice) {
  if (choice === 'dark') return 'dark'
  if (choice === 'light') return 'light'
  return prefersDark() ? 'dark' : 'light'
}

export function applyTheme(choice) {
  const resolved = resolveTheme(choice)
  document.documentElement.classList.toggle('dark', resolved === 'dark')
  document.documentElement.style.colorScheme = resolved
  return resolved
}

export const ThemeContext = createContext({
  theme: 'system',
  resolvedTheme: 'light',
  setTheme: () => {},
  cycleTheme: () => {},
})

export function useTheme() {
  return useContext(ThemeContext)
}
