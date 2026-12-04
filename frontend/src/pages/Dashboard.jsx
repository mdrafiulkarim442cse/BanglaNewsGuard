import { Link } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'
import HistoryTable from '../components/HistoryTable'
import { EmptyState, ErrorBanner, Icon, LoadingSpinner, PageHeader, PrimaryLink, StatCard } from '../components/ui'
import { useLang } from '../i18nContext'
import { formatConfidencePct } from '../utils/formatConfidence'

function SplitDonutChart({ fakeCount, realCount, total, isBn }) {
  const [hovered, setHovered] = useState(null)
  const size = 220
  const cx = size / 2
  const cy = size / 2
  const radius = 84
  const strokeWidth = 26
  const circ = 2 * Math.PI * radius
  const fakePct = total > 0 ? Math.round((fakeCount / total) * 100) : 0
  const realPct = total > 0 ? 100 - fakePct : 0
  const bothActive = fakeCount > 0 && realCount > 0
  const gap = bothActive ? 6 : 0
  const fakeArc = Math.max(0, (fakeCount / total) * circ - gap)
  const realArc = Math.max(0, (realCount / total) * circ - gap)
  const realOffset = -((fakeCount / total) * circ)

  return (
    <div className="mt-3 flex flex-col items-center">
      <div className="relative h-60 w-60">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-full w-full"
          role="img"
          aria-label={
            isBn
              ? `পূর্বাভাস বণ্টন: ভুয়া-সদৃশ ${fakeCount} (${fakePct}%), সত্য-সদৃশ ${realCount} (${realPct}%)`
              : `Prediction split: Fake-like ${fakeCount} (${fakePct}%), Real-like ${realCount} (${realPct}%)`
          }
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            className="stroke-[#DFE6EF]/55 dark:stroke-[#2A3C53]/65"
            strokeWidth={strokeWidth}
          />
          {fakeCount > 0 && (
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              className="cursor-pointer stroke-[#B84F55] transition-opacity duration-150 dark:stroke-[#F07178]"
              style={{ opacity: hovered === 'real' ? 0.55 : 1 }}
              strokeWidth={strokeWidth}
              strokeDasharray={`${fakeArc} ${circ}`}
              strokeDashoffset={bothActive ? -gap / 2 : 0}
              strokeLinecap={bothActive ? 'round' : 'butt'}
              transform={`rotate(-90 ${cx} ${cy})`}
              onMouseEnter={() => setHovered('fake')}
              onMouseLeave={() => setHovered(null)}
            >
              <title>{`${isBn ? 'ভুয়া-সদৃশ' : 'Fake-like'}: ${fakeCount} (${fakePct}%)`}</title>
            </circle>
          )}
          {realCount > 0 && (
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              className="cursor-pointer stroke-[#25866E] transition-opacity duration-150 dark:stroke-[#34C79B]"
              style={{ opacity: hovered === 'fake' ? 0.55 : 1 }}
              strokeWidth={strokeWidth}
              strokeDasharray={`${realArc} ${circ}`}
              strokeDashoffset={realOffset - (bothActive ? gap / 2 : 0)}
              strokeLinecap={bothActive ? 'round' : 'butt'}
              transform={`rotate(-90 ${cx} ${cy})`}
              onMouseEnter={() => setHovered('real')}
              onMouseLeave={() => setHovered(null)}
            >
              <title>{`${isBn ? 'সত্য-সদৃশ' : 'Real-like'}: ${realCount} (${realPct}%)`}</title>
            </circle>
          )}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="font-display text-4xl font-extrabold tracking-tight text-[#172B43] tabular-nums dark:text-[#EDF3FA]">
            {hovered === 'fake' ? fakeCount : hovered === 'real' ? realCount : total}
          </p>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#63748A] dark:text-[#A4B3C5]">
            {hovered === 'fake'
              ? `${isBn ? 'ভুয়া-সদৃশ' : 'Fake-like'} · ${fakePct}%`
              : hovered === 'real'
                ? `${isBn ? 'সত্য-সদৃশ' : 'Real-like'} · ${realPct}%`
                : (isBn ? 'বিশ্লেষণ' : 'analyses')}
          </p>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap justify-center gap-5 text-sm font-semibold tabular-nums">
        <span className="flex items-center gap-1.5 text-[#B84F55] dark:text-[#F07178]">
          <span className="h-3 w-3 rounded-full bg-[#B84F55] dark:bg-[#F07178]" aria-hidden="true" />
          {isBn ? 'ভুয়া-সদৃশ' : 'Fake-like'} ({fakeCount} · {fakePct}%)
        </span>
        <span className="flex items-center gap-1.5 text-[#25866E] dark:text-[#34C79B]">
          <span className="h-3 w-3 rounded-full bg-[#25866E] dark:bg-[#34C79B]" aria-hidden="true" />
          {isBn ? 'সত্য-সদৃশ' : 'Real-like'} ({realCount} · {realPct}%)
        </span>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { t, lang } = useLang()
  const isBn = lang === 'bn'
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [verdictFilter, setVerdictFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    Promise.all([api.getStatistics(), api.getHistory(8, 0)])
      .then(([s, h]) => { setStats(s); setRecent(h.items || []) })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([api.getStatistics(), api.getHistory(8, 0)])
      .then(([s, h]) => {
        if (active) {
          setStats(s)
          setRecent(h.items || [])
          setError('')
        }
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  if (loading) return <LoadingSpinner label={t('common.loading')} />
  if (error) {
    return (
      <div>
        <PageHeader title={t('dashboard.title')} />
        <ErrorBanner title={t('dashboard.unavailable')} message={error} onRetry={load} />
      </div>
    )
  }

  const total = stats?.total_analyses || 0
  const hasData = total > 0
  const filteredRecent = recent.filter((item) =>
    verdictFilter === 'all' ? true : item.prediction === verdictFilter,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('dashboard.eyebrow')}
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        action={<PrimaryLink to="/analyze">{t('dashboard.analyzeCta')}</PrimaryLink>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-up">
        <StatCard label={t('dashboard.totalLabel')} value={total} sub={t('dashboard.allTime')} tone="indigo" icon="chart" />
        <StatCard label={t('dashboard.fakeLabel')} value={stats?.fake_like ?? 0} sub={t('dashboard.flaggedFake')} tone="rose" icon="alert" />
        <StatCard label={t('dashboard.realLabel')} value={stats?.real_like ?? 0} sub={t('dashboard.flaggedReal')} tone="emerald" icon="shield" />
        <StatCard
          label={t('dashboard.avgScoreLabel')}
          value={formatConfidencePct(stats?.average_model_score)}
          sub={stats?.last_analyzed_at ? `${t('dashboard.lastPrefix')} ${new Date(stats.last_analyzed_at).toLocaleString()}` : t('dashboard.noYet')}
          tone="slate"
          icon="sparkles"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2 animate-fade-up-1">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF7F8] text-[#167C83] dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
              <Icon name="chart" className="h-4 w-4" />
            </span>
            {t('dashboard.splitTitle')}
          </h2>
          {hasData ? (
            <SplitDonutChart
              fakeCount={stats?.fake_like || 0}
              realCount={stats?.real_like || 0}
              total={total}
              isBn={isBn}
            />
          ) : (
            <p className="mt-4 text-sm text-[#63748A] dark:text-[#A4B3C5]">{t('dashboard.noAnalyses')}</p>
          )}
        </section>

        <section className="card flex flex-col justify-between p-6">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF7F8] text-[#167C83] dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                <Icon name="doc" className="h-4 w-4" />
              </span>
              {t('dashboard.aboutNumbersTitle')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
              {t('dashboard.aboutNumbersBody')}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
              {t('dashboard.metricsPointerPre')}{' '}
              <code className="rounded bg-[#F0F4F8] px-1.5 py-0.5 font-mono text-xs font-medium text-[#172B43] dark:bg-[#0B1422] dark:text-[#EDF3FA]">ml/reports/EXPERIMENTS.md</code>{' '}
              {t('dashboard.metricsPointerMid')}{' '}
              <Link to="/methodology" className="font-semibold text-[#167C83] hover:underline dark:text-[#42C8D3]">
                {t('dashboard.metricsPointerLink')}
              </Link>
              {t('dashboard.metricsPointerPost')}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#DFE6EF] pt-4 text-xs dark:border-[#2A3C53]">
            <div className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-3 dark:border-[#2A3C53] dark:bg-[#0B1422]">
              <span className="block font-mono text-[#63748A] dark:text-[#8EA0B5]">{t('dashboard.moduleALabel')}</span>
              <strong className="mt-0.5 block font-mono text-[#167C83] dark:text-[#42C8D3]">fake-real-v3-sigmoid</strong>
            </div>
            <div className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-3 dark:border-[#2A3C53] dark:bg-[#0B1422]">
              <span className="block font-mono text-[#63748A] dark:text-[#8EA0B5]">{t('dashboard.moduleBLabel')}</span>
              <strong className="mt-0.5 block font-mono text-[#8471D8] dark:text-[#9B86F5]">relation-paired-v2</strong>
            </div>
          </div>
        </section>
      </div>

      <section className="animate-fade-up-2 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('dashboard.recentTitle')}</h2>
          {recent.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('history.filterLabel')}>
              {[
                { id: 'all', label: t('history.filterAll') },
                { id: 'fake_like', label: t('history.filterFake') },
                { id: 'real_like', label: t('history.filterReal') },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVerdictFilter(opt.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    verdictFilter === opt.id
                      ? 'border-[#167C83] bg-[#167C83] text-white dark:border-[#42C8D3] dark:bg-[#42C8D3] dark:text-[#0B1422]'
                      : 'border-[#DFE6EF] bg-white text-[#63748A] hover:text-[#172B43] dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#A4B3C5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {recent.length === 0 ? (
          <EmptyState
            title={t('dashboard.emptyRecentTitle')}
            message={t('dashboard.emptyRecentMsg')}
            action={<PrimaryLink to="/analyze">{t('history.analyzeAction')}</PrimaryLink>}
          />
        ) : filteredRecent.length === 0 ? (
          <div className="card p-6 text-center text-sm text-[#63748A] dark:text-[#A4B3C5]">
            {t('dashboard.noFilterMatch')}
          </div>
        ) : (
          <HistoryTable items={filteredRecent} />
        )}
      </section>
    </div>
  )
}
