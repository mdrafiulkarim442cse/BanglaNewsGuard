import { Link } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { api } from '../api/client'
import HistoryTable from '../components/HistoryTable'
import { EmptyState, ErrorBanner, Icon, LoadingSpinner, PageHeader, PrimaryLink, StatCard } from '../components/ui'
import { useLang } from '../i18nContext'

export default function Dashboard() {
  const { t } = useLang()
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    Promise.all([api.getStatistics(), api.getHistory(5, 0)])
      .then(([s, h]) => { setStats(s); setRecent(h.items || []) })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([api.getStatistics(), api.getHistory(5, 0)])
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

  if (loading) return <LoadingSpinner label={t('dashboard.loading')} />
  if (error) {
    return (
      <div>
        <PageHeader title="Dashboard" />
        <ErrorBanner title={t('dashboard.errorTitle')} message={error} onRetry={load} />
      </div>
    )
  }

  const total = stats?.total_analyses || 0
  const chartData = [
    { name: 'Fake-like', value: stats?.fake_like || 0 },
    { name: 'Real-like', value: stats?.real_like || 0 },
  ]
  const hasData = total > 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dashboard"
        title="Dashboard"
        subtitle={t('dashboard.subtitle')}
        action={<PrimaryLink to="/analyze">{t('dashboard.cta')}</PrimaryLink>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-up">
        <StatCard label={t('dashboard.statTotal')} value={total} sub={t('dashboard.subAllTime')} tone="indigo" icon="chart" />
        <StatCard label={t('dashboard.statFake')} value={stats?.fake_like ?? 0} sub={t('dashboard.subFake')} tone="rose" icon="alert" />
        <StatCard label={t('dashboard.statReal')} value={stats?.real_like ?? 0} sub={t('dashboard.subReal')} tone="emerald" icon="shield" />
        <StatCard
          label={t('dashboard.statAvg')}
          value={stats?.average_model_score != null ? `${Math.round(stats.average_model_score * 100)}%` : '—'}
          sub={stats?.last_analyzed_at ? `${t('dashboard.subLast')}: ${new Date(stats.last_analyzed_at).toLocaleString()}` : t('dashboard.subNoAnalyses')}
          tone="slate"
          icon="sparkles"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 animate-fade-up-1">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30"><Icon name="chart" className="h-4 w-4" /></span>
            {t('dashboard.splitTitle')}
          </h2>
          {hasData ? (
            <div className="relative mt-2 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%"
                    innerRadius={72} outerRadius={105} paddingAngle={3} cornerRadius={6}
                    strokeWidth={0} isAnimationActive={false}
                  >
                    <Cell fill="#f43f5e" />
                    <Cell fill="#10b981" />
                  </Pie>
                  <Tooltip formatter={(value, name) => [value, name]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <p className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">{total}</p>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{t('dashboard.analysesWord')}</p>
              </div>
              <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 gap-4 text-sm font-semibold">
                <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400"><span className="h-3 w-3 rounded-full bg-rose-500" />Fake-like</span>
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"><span className="h-3 w-3 rounded-full bg-emerald-500" />Real-like</span>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{t('dashboard.noData')}</p>
          )}
        </section>

        <section className="card relative overflow-hidden p-6">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-indigo-500/10 blur-2xl" aria-hidden="true" />
          <h2 className="relative flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30"><Icon name="doc" className="h-4 w-4" /></span>
            {t('dashboard.aboutTitle')}
          </h2>
          <p className="relative mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t('dashboard.aboutText1a')}
            <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 font-semibold dark:bg-slate-800">GET /api/statistics</code>
            {t('dashboard.aboutText1b')}
            <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 font-semibold dark:bg-slate-800">GET /api/history</code>
            {t('dashboard.aboutText1c')}
          </p>
          <p className="relative mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t('dashboard.aboutText2a')}
            <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 font-semibold dark:bg-slate-800">ml/reports/EXPERIMENTS.md</code>
            {t('dashboard.aboutText2b')}
            <Link to="/methodology" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300">
              {t('dashboard.methodLink')}
            </Link>
            {t('dashboard.aboutText2c')}
          </p>
        </section>
      </div>

      <section className="animate-fade-up-2">
        <h2 className="mb-3 font-display text-lg font-bold text-slate-900 dark:text-slate-100">{t('dashboard.recentTitle')}</h2>
        {recent.length === 0 ? (
          <EmptyState title={t('dashboard.emptyTitle')} message={t('dashboard.emptyMsg')} action={<PrimaryLink to="/analyze">{t('dashboard.cta')}</PrimaryLink>} />
        ) : (
          <HistoryTable items={recent} />
        )}
      </section>
    </div>
  )
}
