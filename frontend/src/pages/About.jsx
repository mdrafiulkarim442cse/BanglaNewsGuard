// About — the "Current status" section reads LIVE state from the
// backend (/api/health + /api/model/metrics). It must never hardcode
// a claim about whether a model exists: an earlier version of this
// page still said "no trained model exists yet" months after the real
// models were trained, which confused users. When the backend is down,
// the page says the backend is down — it does not invent a status.
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

function StatusBox() {
  const { t } = useLang()
  const [health, setHealth] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([api.getHealth(), api.getModelMetrics()]).then(([h, m]) => {
      if (cancelled) return
      if (h.status === 'fulfilled') setHealth(h.value)
      if (m.status === 'fulfilled') setMetrics(m.value)
      else setError(m.reason?.message || 'Could not reach the backend.')
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <section className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Current status</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t('about.statusChecking')}</p>
      </section>
    )
  }

  if (!health) {
    return (
      <section className="rounded-3xl border border-red-200 dark:border-red-800 bg-gradient-to-r from-red-50 dark:from-red-950/60 to-orange-50 dark:to-orange-950/60 p-6 shadow-sm dark:border-red-800 dark:from-red-950/60 dark:to-orange-950/40">
        <h2 className="font-display text-lg font-bold text-red-900 dark:text-red-200">Current status — backend is not running</h2>
        <p className="mt-3 text-sm leading-relaxed text-red-900 dark:text-red-200">
          {t('about.statusDownText')}
          {error ? <> ({error})</> : null}.
          {t('about.statusDownHint')}
        </p>
      </section>
    )
  }

  if (metrics?.status === 'no_model' || health.model_loaded === false) {
    return (
      <section className="rounded-3xl border border-amber-200 dark:border-amber-800 bg-gradient-to-r from-amber-50 dark:from-amber-950/60 to-orange-50 dark:to-orange-950/60 p-6 shadow-sm dark:border-amber-800 dark:from-amber-950/60 dark:to-orange-950/40">
        <h2 className="font-display text-lg font-bold text-amber-900 dark:text-amber-200">Current status — no trained model loaded</h2>
        <p className="mt-3 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
          {t('about.statusNoModelText')}
        </p>
      </section>
    )
  }

  const prod = metrics?.evaluation?.fake_real?.splits?.random_stratified?.logreg_headline_content
  const rel = metrics?.evaluation?.relation?.splits?.random_stratified?.logreg_relation

  return (
    <section className="rounded-3xl border border-emerald-200 dark:border-emerald-800 bg-gradient-to-r from-emerald-50 dark:from-emerald-950/60 to-teal-50 dark:to-teal-950/60 p-6 shadow-sm dark:border-emerald-800 dark:from-emerald-950/60 dark:to-teal-950/40">
      <h2 className="font-display text-lg font-bold text-emerald-900 dark:text-emerald-200">Current status — models loaded and working</h2>
      <p className="mt-3 text-sm leading-relaxed text-emerald-900 dark:text-emerald-200">
        {t('about.statusOkText')}
        {health.model_version ? <> (version <code className="rounded bg-emerald-100 dark:bg-emerald-900/50 px-1 dark:bg-emerald-900">{health.model_version}</code>)</> : null}.
        {prod ? <> {t('about.statusOkA')} {(prod.accuracy * 100).toFixed(2)}% {t('about.statusOkB')}</> : null}
        {rel ? <> {t('about.statusOkC')} {(rel.accuracy * 100).toFixed(2)}%</> : null}.
        {t('about.statusOkD')}
      </p>
    </section>
  )
}

export default function About() {
  const { t } = useLang()
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        eyebrow="About"
        title="About BanglaNewsGuard"
        subtitle={t('about.subtitle')}
      />

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">How it works</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <li><strong className="text-slate-900 dark:text-slate-100">{t('about.howModelsLabel')}</strong> {t('about.howModelsText')}</li>
          <li><strong className="text-slate-900 dark:text-slate-100">{t('about.howInputLabel')}</strong> {t('about.howInputText')}</li>
          <li><strong className="text-slate-900 dark:text-slate-100">{t('about.howOutputLabel')}</strong> {t('about.howOutputText')}</li>
          <li><strong className="text-slate-900 dark:text-slate-100">{t('about.howStackLabel')}</strong> {t('about.howStackText')}</li>
        </ul>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Important limits</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t('about.limitsText')}
        </p>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">History &amp; privacy policy</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t('about.privacyText')}
        </p>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Credits</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t('footer.credit')}</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t('footer.copyright')}</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t('footer.version')}</p>
      </section>

      <StatusBox />
    </div>
  )
}
