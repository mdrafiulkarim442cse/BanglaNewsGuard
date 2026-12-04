// Settings — theme choice (Light/Dark/System), language choice
// (Bangla/English), and app information. The model status is read LIVE
// from the backend (/api/health + /api/model/metrics) on every visit;
// it is never hardcoded. When the backend is down the page says so.
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { PageHeader } from '../components/ui'
import { BRANDING, PROJECT_IDENTITY, PROTECTED_DEVELOPER_ATTRIBUTION } from '../config/branding'
import { useLang } from '../i18nContext'
import { useTheme } from '../themeContext'

// Display version comes from branding.json (version "1.0.0") — never hardcoded.
export const APP_VERSION = `v${BRANDING.version}`

function RadioOption({ name, value, checked, onChange, label, hint, preview }) {
  return (
    <label
      className={`flex cursor-pointer flex-col gap-3 rounded-2xl border p-4 transition-all ${
        checked
          ? 'border-[#167C83] bg-[#EAF7F8]/60 shadow-xs dark:border-[#42C8D3] dark:bg-[#42C8D3]/10'
          : 'border-[#DFE6EF] bg-white hover:border-[#167C83]/40 dark:border-[#2A3C53] dark:bg-[#142238] dark:hover:border-[#42C8D3]/40'
      }`}
    >
      <div className="flex items-start gap-3">
        <input
          type="radio"
          name={name}
          value={value}
          checked={checked}
          onChange={onChange}
          className="mt-1 h-4 w-4 accent-[#167C83] dark:accent-[#42C8D3]"
        />
        <span>
          <span className="block text-sm font-semibold text-[#172B43] dark:text-[#EDF3FA]">{label}</span>
          {hint && <span className="mt-0.5 block text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">{hint}</span>}
        </span>
      </div>
      {preview}
    </label>
  )
}

export default function Settings() {
  const { t, lang, setLang, newsTranslation, setNewsTranslation } = useLang()
  const isBn = lang === 'bn'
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
      else setError(h.reason?.message || t('model.backendUnavailable'))
      if (m.status === 'fulfilled') setMetrics(m.value)
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [t])

  const calRand = metrics?.evaluation?.calibration?.calibration_comparison?.platt_sigmoid?.random_test
  const prod = calRand || metrics?.evaluation?.fake_real?.splits?.random_stratified?.logreg_reg_tuned
  const rel = metrics?.evaluation?.relation?.splits?.random_stratified?.logreg_relation

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        eyebrow={t('settings.eyebrow')}
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
      />

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('settings.themeTitle')}</h2>
        <p className="mt-1 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">{t('settings.themeDesc')}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label={lang === 'bn' ? 'থিম · Theme' : 'Theme'}>
          <RadioOption
            name="theme"
            value="light"
            checked={theme === 'light'}
            onChange={() => setTheme('light')}
            label={t('settings.themeLight')}
            preview={
              <div className="grid h-12 grid-cols-[18px_1fr] gap-2 rounded-lg border border-[#DFE6EF] bg-[#F5F7FB] p-2" aria-hidden="true">
                <span className="row-span-2 rounded bg-[#167C83]/25" />
                <span className="h-2 rounded bg-[#172B43]/15" />
                <span className="h-2 w-2/3 rounded bg-[#63748A]/20" />
              </div>
            }
          />
          <RadioOption
            name="theme"
            value="dark"
            checked={theme === 'dark'}
            onChange={() => setTheme('dark')}
            label={t('settings.themeDark')}
            preview={
              <div className="grid h-12 grid-cols-[18px_1fr] gap-2 rounded-lg border border-[#2A3C53] bg-[#0B1422] p-2" aria-hidden="true">
                <span className="row-span-2 rounded bg-[#42C8D3]/30" />
                <span className="h-2 rounded bg-[#EDF3FA]/20" />
                <span className="h-2 w-2/3 rounded bg-[#A4B3C5]/20" />
              </div>
            }
          />
          <RadioOption
            name="theme"
            value="system"
            checked={theme === 'system'}
            onChange={() => setTheme('system')}
            label={t('settings.themeSystem')}
            preview={
              <div className="grid h-12 grid-cols-2 overflow-hidden rounded-lg border border-[#DFE6EF] dark:border-[#2A3C53]" aria-hidden="true">
                <span className="bg-[#F5F7FB]" />
                <span className="bg-[#0B1422]" />
              </div>
            }
          />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('settings.languageTitle')}</h2>
        <p className="mt-1 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">{t('settings.languageDesc')}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={lang === 'bn' ? 'ভাষা · Language' : 'Language'}>
          <RadioOption
            name="language"
            value="bn"
            checked={lang === 'bn'}
            onChange={() => setLang('bn')}
            label={t('settings.languageBn')}
          />
          <RadioOption
            name="language"
            value="en"
            checked={lang === 'en'}
            onChange={() => setLang('en')}
            label={t('settings.languageEn')}
          />
        </div>
      </section>

      <section className="card p-6" data-testid="news-translation-section">
        <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {t('settings.newsTranslationTitle')}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          {t('settings.newsTranslationDesc')}
        </p>
        <div
          className="mt-4 grid gap-3 sm:grid-cols-3"
          role="radiogroup"
          aria-label={t('settings.newsTranslationTitle')}
          data-testid="news-translation-group"
        >
          <RadioOption
            name="news-translation"
            value="never"
            checked={newsTranslation === 'never'}
            onChange={() => setNewsTranslation('never')}
            label={t('settings.newsTransNever')}
            hint={t('settings.newsTransNeverHint')}
          />
          <RadioOption
            name="news-translation"
            value="en-to-bn"
            checked={newsTranslation === 'en-to-bn'}
            onChange={() => setNewsTranslation('en-to-bn')}
            label={t('settings.newsTransEnToBn')}
            hint={t('settings.newsTransEnToBnHint')}
          />
          <RadioOption
            name="news-translation"
            value="bn-to-en"
            checked={newsTranslation === 'bn-to-en'}
            onChange={() => setNewsTranslation('bn-to-en')}
            label={t('settings.newsTransBnToEn')}
            hint={t('settings.newsTransBnToEnHint')}
          />
        </div>
        <p className="mt-3 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] px-3.5 py-2.5 text-xs leading-relaxed text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
          {t('settings.newsTransIndependentNote')}
        </p>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('settings.appInfoTitle')}</h2>
        <p className="mt-1 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">{t('settings.appInfoDesc')}</p>
        <dl className="mt-4 space-y-3 text-sm tabular-nums">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE6EF] pb-3 dark:border-[#2A3C53]">
            <dt className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{t('settings.appVersion')}</dt>
            <dd className="font-mono font-semibold text-[#167C83] dark:text-[#42C8D3]">{APP_VERSION}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE6EF] pb-3 dark:border-[#2A3C53]">
            <dt className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{t('settings.modelStatus')}</dt>
            <dd data-testid="settings-model-status">
              {loading ? (
                <span className="text-[#63748A] dark:text-[#A4B3C5]">{t('settings.checking')}</span>
              ) : !health ? (
                <span className="font-semibold text-[#B84F55] dark:text-[#F07178]">{t('settings.backendDown')}</span>
              ) : health.model_loaded ? (
                <span className="font-semibold text-[#25866E] dark:text-[#34C79B]">{t('settings.modelLoaded')}</span>
              ) : (
                <span className="font-semibold text-[#B7791F] dark:text-[#F2B65D]">{t('settings.modelNotLoaded')}</span>
              )}
            </dd>
          </div>
          {!loading && !health && (
            <p className="rounded-xl border border-[#B84F55]/30 bg-[#FDECEC] px-3.5 py-2.5 text-xs leading-relaxed text-[#7F1D1D] dark:border-[#F07178]/40 dark:bg-[#2B1218] dark:text-[#FECACA]" role="alert">
              {t('settings.backendDownText')}{error ? ` (${error})` : ''}
            </p>
          )}
          {health?.model_version && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE6EF] pb-3 dark:border-[#2A3C53]">
              <dt className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{t('settings.modelVersion')}</dt>
              <dd className="font-mono text-[#172B43] dark:text-[#EDF3FA]">{health.model_version}</dd>
            </div>
          )}
          {prod && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE6EF] pb-3 dark:border-[#2A3C53]">
              <dt className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{t('settings.moduleA')}</dt>
              <dd className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{(prod.accuracy * 100).toFixed(2)}%</dd>
            </div>
          )}
          {rel && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{t('settings.moduleB')}</dt>
              <dd className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{(rel.accuracy * 100).toFixed(2)}%</dd>
            </div>
          )}
        </dl>
        <div className="mt-5 border-t border-[#DFE6EF] pt-4 text-xs text-[#63748A] dark:border-[#2A3C53] dark:text-[#A4B3C5]">
          <p>{isBn ? t('footer.creditLabel') : PROTECTED_DEVELOPER_ATTRIBUTION.creditLabel}</p>
          <p className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{PROTECTED_DEVELOPER_ATTRIBUTION.name}</p>
          <p className="mt-1.5">{isBn ? t('brand.copyright') : PROJECT_IDENTITY.copyrightNotice}</p>
        </div>
      </section>
    </div>
  )
}
