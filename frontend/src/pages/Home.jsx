import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { ErrorBanner, Icon, LoadingSpinner, ModelStatusBanner, PageHeader, PrimaryLink, StatCard } from '../components/ui'
import { useLang } from '../i18nContext'

const STEPS = [
  { n: '01', icon: 'doc', titleKey: 'home.step1.title', textKey: 'home.step1.text' },
  { n: '02', icon: 'sparkles', titleKey: 'home.step2.title', textKey: 'home.step2.text' },
  { n: '03', icon: 'shield', titleKey: 'home.step3.title', textKey: 'home.step3.text' },
]

export default function Home() {
  const { t } = useLang()
  const [health, setHealth] = useState(null)
  const [healthError, setHealthError] = useState('')
  const [stats, setStats] = useState(null)
  const [statsError, setStatsError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([api.getHealth(), api.getStatistics()]).then(([h, s]) => {
      if (cancelled) return
      if (h.status === 'fulfilled') setHealth(h.value)
      else setHealthError(h.reason?.message || 'Backend unavailable.')
      if (s.status === 'fulfilled') setStats(s.value)
      else setStatsError(s.reason?.message || 'Statistics unavailable.')
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [])

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="animate-fade-up relative overflow-hidden rounded-[2rem] bg-ink-950 px-6 py-12 text-white shadow-2xl shadow-indigo-950/40 sm:px-10 sm:py-16">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="animate-glow-pan absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-indigo-600/40 blur-3xl" />
          <div className="absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-fuchsia-600/30 blur-3xl" />
          <div className="absolute inset-0 opacity-[0.13]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)', backgroundSize: '44px 44px' }} />
        </div>

        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-indigo-100 backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {t('home.hero.kicker')}
          </p>

          <h1 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">
            {t('home.hero.titleA')}{' '}
            <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-fuchsia-300 bg-clip-text text-transparent">{t('home.hero.real')}</span>
            {' '}{t('home.hero.titleB')}{' '}
            <span className="bg-gradient-to-r from-rose-300 to-orange-300 bg-clip-text text-transparent">{t('home.hero.fake')}</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {t('home.hero.sub')}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <PrimaryLink to="/analyze">{t('home.hero.ctaAnalyze')}</PrimaryLink>
            <Link to="/dashboard" className="btn-ghost-dark">{t('home.hero.ctaDashboard')}</Link>
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            {[
              { icon: 'sparkles', text: 'TF-IDF + Logistic Regression' },
              { icon: 'shield', text: 'Probability-based verdict' },
              { icon: 'doc', text: 'Headline + full article' },
            ].map((c) => (
              <span key={c.text} className="animate-float-slow inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm font-medium text-white backdrop-blur">
                <Icon name={c.icon} className="h-4 w-4 text-indigo-300" /> {c.text}
              </span>
            ))}
          </div>
        </div>
      </section>

      <ModelStatusBanner health={health} error={healthError} />

      {loading ? <LoadingSpinner label={t('common.loading')} /> : statsError ? (
        <ErrorBanner title="Statistics unavailable" message={statsError} />
      ) : stats ? (
        <div className="grid gap-4 sm:grid-cols-3 animate-fade-up-1">
          <StatCard label={t('home.stats.total')} value={stats.total_analyses} sub="From the backend API" tone="indigo" icon="chart" />
          <StatCard label={t('home.stats.fake')} value={stats.fake_like} sub="Predictions flagged fake-like" tone="rose" icon="alert" />
          <StatCard label={t('home.stats.real')} value={stats.real_like} sub="Predictions flagged real-like" tone="emerald" icon="shield" />
        </div>
      ) : null}

      {/* How it works */}
      <section className="animate-fade-up-2">
        <PageHeader eyebrow={t('home.how.eyebrow')} title={t('home.how.title')} subtitle={t('home.how.sub')} />
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <article key={s.n} className="card card-hover relative overflow-hidden p-6">
              <span className="pointer-events-none absolute -right-2 -top-5 font-display text-[5.5rem] font-extrabold leading-none text-indigo-50" aria-hidden="true">{s.n}</span>
              <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30">
                <Icon name={s.icon} className="h-6 w-6" />
              </span>
              <h2 className="relative mt-4 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                <span className="text-gradient">{s.n}</span> · {t(s.titleKey)}
              </h2>
              <p className="relative mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t(s.textKey)}</p>
              {i < STEPS.length - 1 && (
                <span className="absolute right-4 top-1/2 hidden text-2xl font-bold text-indigo-200 md:block" aria-hidden="true">→</span>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Limits */}
      <section className="animate-fade-up-3 relative overflow-hidden rounded-3xl border border-amber-200 dark:border-amber-800 bg-gradient-to-r from-amber-50 dark:from-amber-950/60 via-orange-50 dark:via-orange-950/60 to-amber-50 p-6 shadow-sm sm:p-7">
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-amber-400/20 blur-2xl" aria-hidden="true" />
        <div className="relative flex gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/30">
            <Icon name="alert" className="h-6 w-6" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-amber-950 dark:text-amber-100">{t('home.limits.title')}</h2>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-amber-900/80">
              {t('home.limits.text')}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
