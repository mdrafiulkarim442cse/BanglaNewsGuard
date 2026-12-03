// Settings — theme choice (Light/Dark/System), language choice
// (Bangla/English), and app information. The model status is read LIVE
// from the backend (/api/health + /api/model/metrics) on every visit;
// it is never hardcoded. When the backend is down the page says so.
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { PageHeader } from '../components/ui'
import { BRANDING, PROJECT_IDENTITY } from '../config/branding'
import { useLang } from '../i18nContext'
import { useTheme } from '../themeContext'

// Display version comes from branding.json (version "1.0.0") — never hardcoded.
export const APP_VERSION = `v${BRANDING.version}`

function RadioOption({ name, value, checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 px-4 py-3 transition hover:border-indigo-300 dark:border-slate-700 dark:hover:border-indigo-500">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="mt-1 h-4 w-4 accent-indigo-600"
      />
      <span>
        <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</span>
        {hint && <span className="mt-0.5 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">{hint}</span>}
      </span>
    </label>
  )
}

export default function Settings() {
  const { t, lang, setLang } = useLang()
  const { theme, setTheme } = useTheme()
  const [health, setHealth] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([api.getHealth(), api.getModelMetrics()]).then(([h, m]) => {
      if (cancelled) return
      if (h.status === 'fulfilled') setHealth(h.value)
      else setError(h.reason?.message || 'Could not reach the backend.')
      if (m.status === 'fulfilled') setMetrics(m.value)
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [])

  const prod = metrics?.evaluation?.fake_real?.splits?.random_stratified?.logreg_headline_content
  const rel = metrics?.evaluation?.relation?.splits?.random_stratified?.logreg_relation

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Settings"
        subtitle={t('settings.subtitle')}
      />

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Theme</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t('settings.themeDesc')}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
          <RadioOption
            name="theme" value="light" checked={theme === 'light'} onChange={() => setTheme('light')}
            label={t('settings.themeLight')}
          />
          <RadioOption
            name="theme" value="dark" checked={theme === 'dark'} onChange={() => setTheme('dark')}
            label={t('settings.themeDark')}
          />
          <RadioOption
            name="theme" value="system" checked={theme === 'system'} onChange={() => setTheme('system')}
            label={t('settings.themeSystem')}
          />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Language</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t('settings.languageDesc')}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Language">
          <RadioOption
            name="language" value="bn" checked={lang === 'bn'} onChange={() => setLang('bn')}
            label={t('settings.languageBn')}
          />
          <RadioOption
            name="language" value="en" checked={lang === 'en'} onChange={() => setLang('en')}
            label={t('settings.languageEn')}
          />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">App information</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t('settings.appInfoDesc')}</p>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 dark:border-slate-800">
            <dt className="font-semibold text-slate-700 dark:text-slate-200">{t('settings.appVersion')}</dt>
            <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">{APP_VERSION}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 dark:border-slate-800">
            <dt className="font-semibold text-slate-700 dark:text-slate-200">{t('settings.modelStatus')}</dt>
            <dd data-testid="settings-model-status">
              {loading ? (
                <span className="text-slate-500 dark:text-slate-400">{t('settings.checking')}</span>
              ) : !health ? (
                <span className="font-semibold text-red-700 dark:text-red-400">{t('settings.backendDown')}</span>
              ) : health.model_loaded ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">{t('settings.modelLoaded')}</span>
              ) : (
                <span className="font-semibold text-amber-700 dark:text-amber-400">{t('settings.modelNotLoaded')}</span>
              )}
            </dd>
          </div>
          {!loading && !health && (
            <p className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-3.5 py-2.5 text-xs leading-relaxed text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200" role="alert">
              {t('settings.backendDownText')}{error ? ` (${error})` : ''}
            </p>
          )}
          {health?.model_version && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 dark:border-slate-800">
              <dt className="font-semibold text-slate-700 dark:text-slate-200">{t('settings.modelVersion')}</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100">{health.model_version}</dd>
            </div>
          )}
          {prod && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 dark:border-slate-800">
              <dt className="font-semibold text-slate-700 dark:text-slate-200">{t('settings.moduleA')}</dt>
              <dd className="font-semibold text-slate-900 dark:text-slate-100">{(prod.accuracy * 100).toFixed(2)}%</dd>
            </div>
          )}
          {rel && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="font-semibold text-slate-700 dark:text-slate-200">{t('settings.moduleB')}</dt>
              <dd className="font-semibold text-slate-900 dark:text-slate-100">{(rel.accuracy * 100).toFixed(2)}%</dd>
            </div>
          )}
        </dl>
        <div className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <p>{BRANDING.developerCredit}</p>
          <p className="mt-1">{PROJECT_IDENTITY.copyrightNotice}</p>
        </div>
      </section>
    </div>
  )
}
