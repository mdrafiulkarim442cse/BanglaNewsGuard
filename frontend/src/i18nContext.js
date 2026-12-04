import { createContext, useContext } from 'react'
import { STRINGS } from './i18nStrings'

export function formatTranslation(template, vars) {
  if (typeof template !== 'string') return String(template ?? '')
  if (!vars) return template
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k) =>
    Object.prototype.hasOwnProperty.call(vars, k) && vars[k] != null ? String(vars[k]) : `{${k}}`
  )
}

function defaultTranslate(key, vars) {
  const template = STRINGS.en[key] ?? STRINGS.bn[key] ?? key
  return formatTranslation(template, vars)
}

// Standalone UI unit tests render primitives without <LanguageProvider>; default context uses English templates cleanly.
export const LangContext = createContext({
  lang: 'en',
  setLang: () => {},
  t: defaultTranslate,
  toggle: () => {},
  newsTranslation: 'never',
  setNewsTranslation: () => {},
})

export function useLang() {
  return useContext(LangContext)
}
