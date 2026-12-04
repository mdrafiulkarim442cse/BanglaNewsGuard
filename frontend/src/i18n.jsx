import { useCallback, useEffect, useMemo, useState } from 'react'
import { formatTranslation, LangContext } from './i18nContext'
import { STRINGS } from './i18nStrings'
import { NEWS_TRANSLATION_MODES, NEWS_TRANSLATION_STORAGE_KEY } from './utils/newsTranslator'

function readStoredLang() {
  try {
    const saved = localStorage.getItem('bng-lang')
    return saved === 'en' || saved === 'bn' ? saved : 'bn'
  } catch {
    return 'bn'
  }
}

function readStoredNewsTranslation() {
  try {
    const saved = localStorage.getItem(NEWS_TRANSLATION_STORAGE_KEY)
    return NEWS_TRANSLATION_MODES.includes(saved) ? saved : 'never'
  } catch {
    return 'never'
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(readStoredLang)
  const [newsTranslation, setNewsTranslationState] = useState(readStoredNewsTranslation)

  useEffect(() => {
    try {
      localStorage.setItem('bng-lang', lang)
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem(NEWS_TRANSLATION_STORAGE_KEY, newsTranslation)
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [newsTranslation])

  const setNewsTranslation = useCallback((mode) => {
    setNewsTranslationState(NEWS_TRANSLATION_MODES.includes(mode) ? mode : 'never')
  }, [])

  const t = useCallback(
    (key, vars) => {
      const template = STRINGS[lang]?.[key] ?? STRINGS.en?.[key] ?? key
      return formatTranslation(template, vars)
    },
    [lang],
  )

  const toggle = useCallback(() => {
    setLang((l) => (l === 'bn' ? 'en' : 'bn'))
  }, [])

  const value = useMemo(
    () => ({ lang, setLang, t, toggle, newsTranslation, setNewsTranslation }),
    [lang, t, toggle, newsTranslation, setNewsTranslation],
  )

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}
