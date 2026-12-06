import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { COPY, loadLang, saveLang, type Copy, type Lang } from './i18n'

interface I18nCtx {
  lang: Lang
  setLang: (l: Lang) => void
  t: Copy
}

const Ctx = createContext<I18nCtx>({ lang: 'en', setLang: () => {}, t: COPY.en })

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(loadLang)

  useEffect(() => {
    saveLang(lang)
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    saveLang(next)
  }, [])

  const value = useMemo<I18nCtx>(() => ({ lang, setLang, t: COPY[lang] }), [lang, setLang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n() {
  return useContext(Ctx)
}
