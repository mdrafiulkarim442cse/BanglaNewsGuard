import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import SignalLens from '../components/SignalLens'
import { ErrorBanner, Icon, LoadingSpinner, ModelStatusBanner, PageHeader, PrimaryLink, StatCard } from '../components/ui'
import { PROJECT_IDENTITY } from '../config/branding'
import { useLang } from '../i18nContext'

const STEPS = [
  { n: '01', icon: 'doc', titleKey: 'home.step1.title', textKey: 'home.step1.text' },
  { n: '02', icon: 'sparkles', titleKey: 'home.step2.title', textKey: 'home.step2.text' },
  { n: '03', icon: 'shield', titleKey: 'home.step3.title', textKey: 'home.step3.text' },
]

const PIPELINE_STAGES = [
  { num: '01', titleKey: 'home.pipeline.s1Title', detailKey: 'home.pipeline.s1Detail' },
  { num: '02', titleKey: 'home.pipeline.s2Title', detailKey: 'home.pipeline.s2Detail' },
  { num: '03', titleKey: 'home.pipeline.s3Title', detailKey: 'home.pipeline.s3Detail' },
  { num: '04', titleKey: 'home.pipeline.s4Title', detailKey: 'home.pipeline.s4Detail' },
  { num: '05', titleKey: 'home.pipeline.s5Title', detailKey: 'home.pipeline.s5Detail' },
  { num: '06', titleKey: 'home.pipeline.s6Title', detailKey: 'home.pipeline.s6Detail' },
]

export default function Home() {
  const { t, lang } = useLang()
  const isBn = lang === 'bn'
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
    <div className="space-y-8">
      {/* Split Editorial Hero + News Intelligence Signal Lens */}
      <section className="card-glass animate-fade-up relative overflow-hidden p-6 sm:p-8 lg:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-lg border border-[#167C83]/25 bg-[#EAF7F8] px-2.5 py-1 font-mono text-xs font-semibold text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                {isBn ? t('brand.fydpBadge') : `${PROJECT_IDENTITY.displayVersion} · FYDP Research`}
              </span>
              <span className="font-mono text-xs text-[#63748A] dark:text-[#A4B3C5]">
                {t('brand.diuCse')}
              </span>
              <span className="text-xs text-[#63748A] dark:text-[#A4B3C5]" aria-hidden="true">·</span>
              <span className="font-mono text-xs font-semibold text-[#5978D8] dark:text-[#8097FF]">{t('home.hero.kicker')}</span>
            </div>

            <h1 className="font-display text-3xl font-extrabold leading-[1.15] tracking-tight text-[#172B43] dark:text-[#EDF3FA] sm:text-5xl">
              {t('home.hero.titleA')}{' '}
              <span className="text-[#25866E] dark:text-[#34C79B]">{t('home.hero.real')}</span>
              {' '}{t('home.hero.titleB')}{' '}
              <span className="text-[#B84F55] dark:text-[#F07178]">{t('home.hero.fake')}</span>
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5] sm:text-base">
              {t('home.hero.sub')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <PrimaryLink to="/analyze">{t('home.hero.ctaAnalyze')}</PrimaryLink>
              <Link to="/methodology" className="btn-ghost">{t('home.hero.ctaMethodology')}</Link>
              <Link to="/dashboard" className="btn-ghost">{t('home.hero.ctaDashboard')}</Link>
            </div>

            <div className="grid gap-3 border-t border-[#DFE6EF] pt-5 dark:border-[#2A3C53] sm:grid-cols-2">
              <article className="flex flex-col justify-between gap-2 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB]/80 p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]/65">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA]">
                      {t('home.card1.title')}
                    </h2>
                    <span className="font-mono text-xs font-medium text-[#167C83] dark:text-[#42C8D3]">fake-real-v3-sigmoid</span>
                  </div>
                  <Icon name="shield" className="h-5 w-5 shrink-0 text-[#167C83] dark:text-[#42C8D3]" />
                </div>
                <p className="text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
                  {t('home.card1.desc')}
                </p>
              </article>

              <article className="flex flex-col justify-between gap-2 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB]/80 p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]/65">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA]">
                      {t('home.card2.title')}
                    </h2>
                    <span className="font-mono text-xs font-medium text-[#8471D8] dark:text-[#9B86F5]">relation-paired-v2</span>
                  </div>
                  <Icon name="doc" className="h-5 w-5 shrink-0 text-[#8471D8] dark:text-[#9B86F5]" />
                </div>
                <p className="text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
                  {t('home.card2.desc')}
                </p>
              </article>
            </div>
          </div>

          <div className="flex items-center justify-center lg:col-span-5">
            <SignalLens />
          </div>
        </div>
      </section>

      <ModelStatusBanner health={health} error={healthError} />

      {loading ? <LoadingSpinner label={t('common.loading')} /> : statsError ? (
        <ErrorBanner title={t('home.stats.unavailable')} message={statsError} />
      ) : stats ? (
        <div className="grid gap-4 sm:grid-cols-3 animate-fade-up-1">
          <StatCard label={t('home.stats.total')} value={stats.total_analyses} sub={t('home.stats.totalSub')} tone="indigo" icon="chart" />
          <StatCard label={t('home.stats.fake')} value={stats.fake_like} sub={t('home.stats.fakeSub')} tone="rose" icon="alert" />
          <StatCard label={t('home.stats.real')} value={stats.real_like} sub={t('home.stats.realSub')} tone="emerald" icon="shield" />
        </div>
      ) : null}

      {/* Project Introduction video */}
      <section className="card animate-fade-up-2 p-6 sm:p-7" id="project-introduction-video">
        <p className="eyebrow">{t('home.video.eyebrow')}</p>
        <h2 className="mt-1 font-display text-xl font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {t('home.video.title')}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          {t('home.video.sub')}
        </p>
        <div className="mt-5 aspect-video w-full overflow-hidden rounded-xl border border-[#DFE6EF] bg-black dark:border-[#2A3C53]">
          <iframe
            src="https://www.youtube-nocookie.com/embed/IXkK8DhMgIw?controls=1&autoplay=0&playsinline=1&rel=0"
            title="BanglaNewsGuard Project Introduction"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            width="100%"
            height="100%"
          />
        </div>
      </section>

      {/* Dual-Pipeline 6-Step Overview */}
      <section className="card animate-fade-up-2 p-6 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{t('home.arch.eyebrow')}</p>
            <h2 className="mt-1 font-display text-xl font-bold text-[#172B43] dark:text-[#EDF3FA]">
              {t('home.arch.title')}
            </h2>
          </div>
          <Link to="/methodology" className="text-xs font-semibold text-[#167C83] hover:underline dark:text-[#42C8D3]">
            {t('home.arch.link')}
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {PIPELINE_STAGES.map((stage) => (
            <div
              key={stage.num}
              className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-3.5 dark:border-[#2A3C53] dark:bg-[#0B1422]/75"
            >
              <span className="font-mono text-xs font-semibold text-[#167C83] tabular-nums dark:text-[#42C8D3]">{stage.num}</span>
              <p className="mt-2 font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA]">{t(stage.titleKey)}</p>
              <p className="mt-1 text-xs leading-snug text-[#63748A] dark:text-[#A4B3C5]">{t(stage.detailKey)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="animate-fade-up-2">
        <PageHeader eyebrow={t('home.how.eyebrow')} title={t('home.how.title')} subtitle={t('home.how.sub')} />
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <article key={s.n} className="card card-hover p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#167C83]/20 bg-[#EAF7F8] text-[#167C83] dark:border-[#42C8D3]/25 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                  <Icon name={s.icon} className="h-5 w-5" />
                </span>
                <span className="font-mono text-sm font-semibold text-[#63748A] tabular-nums dark:text-[#A4B3C5]">{s.n}</span>
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-[#172B43] dark:text-[#EDF3FA]">
                <span className="font-mono text-[#167C83] dark:text-[#42C8D3]">{s.n}</span> · {t(s.titleKey)}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">{t(s.textKey)}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Limits & Responsible Use */}
      <section className="animate-fade-up-3 rounded-2xl border border-[#B7791F]/30 bg-[#FEF6E7]/85 p-5 dark:border-[#F2B65D]/30 dark:bg-[#231B12]/75 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B7791F]/15 text-[#B7791F] dark:text-[#F2B65D]">
              <Icon name="alert" className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#78350F] dark:text-[#F2B65D]">{t('home.limits.title')}</h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#78350F]/90 dark:text-[#F5D6A0]">
                {t('home.limits.text')}
              </p>
            </div>
          </div>
          <Link to="/limitations" className="btn-ghost shrink-0">
            {t('home.limits.cta')}
          </Link>
        </div>
      </section>
    </div>
  )
}
