import { createContext, useContext } from 'react'

export const LangContext = createContext({ lang: 'bn', t: (k) => k, toggle: () => {} })

export function useLang() {
  return useContext(LangContext)
}
