import { Link } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { api } from '../api/client'
import HistoryTable from '../components/HistoryTable'
import { EmptyState, ErrorBanner, Icon, LoadingSpinner, PageHeader, PrimaryLink, StatCard } from '../components/ui'
import { useLang } from '../i18nContext'
import { formatConfidencePct } from '../utils/formatConfidence'

export default function Dashboard() {
  const { lang } = useLang()
  const isBn = lang === 'bn'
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

  if (loading) return <LoadingSpinner label="Loading dashboard…" />
  if (error) {
    return (
      <div>
        <PageHeader title="Dashboard" />
        <ErrorBanner title="Dashboard unavailable" message={error} onRetry={load} />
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
        eyebrow={isBn ? 'ড্যাশবোর্ড' : 'Dashboard'}
        title={isBn ? 'বিশ্লেষণ ড্যাশবোর্ড' : 'Dashboard'}
        subtitle={isBn ? 'ব্যাকএন্ড API থেকে সরাসরি প্রাপ্ত পরিসংখ্যান — কোনো বানানো সংখ্যা নেই।' : 'Live numbers from the backend API — nothing here is hardcoded.'}
        action={<PrimaryLink to="/analyze">{isBn ? 'সংবাদ বিশ্লেষণ →' : 'Analyze news →'}</PrimaryLink>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-up">
        <StatCard label={isBn ? 'মোট বিশ্লেষণ' : 'Total analyses'} value={total} sub={isBn ? 'সর্বমোট' : 'All time'} tone="indigo" icon="chart" />
        <StatCard label={isBn ? 'ভুয়া-সদৃশ' : 'Fake-like'} value={stats?.fake_like ?? 0} sub={isBn ? 'ভুয়া-সদৃশ চিহ্নিত' : 'Flagged fake-like'} tone="rose" icon="alert" />
        <StatCard label={isBn ? 'সত্য-সদৃশ' : 'Real-like'} value={stats?.real_like ?? 0} sub={isBn ? 'সত্য-সদৃশ চিহ্নিত' : 'Flagged real-like'} tone="emerald" icon="shield" />
        <StatCard
          label={isBn ? 'গড় মডেল স্কোর' : 'Avg. model score'}
          value={formatConfidencePct(stats?.average_model_score)}
          sub={stats?.last_analyzed_at ? `${isBn ? 'সর্বশেষ' : 'Last'}: ${new Date(stats.last_analyzed_at).toLocaleString()}` : (isBn ? 'এখনো কোনো বিশ্লেষণ নেই' : 'No analyses yet')}
          tone="slate"
          icon="sparkles"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 animate-fade-up-1">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30"><Icon name="chart" className="h-4 w-4" /></span>
            {isBn ? 'পূর্বাভাস বণ্টন' : 'Prediction split'}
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
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">analyses</p>
              </div>
              <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 gap-4 text-sm font-semibold">
                <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400"><span className="h-3 w-3 rounded-full bg-rose-500" />Fake-like</span>
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"><span className="h-3 w-3 rounded-full bg-emerald-500" />Real-like</span>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No analyses yet — the chart will appear after the first analysis.</p>
          )}
        </section>

        <section className="card relative overflow-hidden p-6">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-indigo-500/10 blur-2xl" aria-hidden="true" />
          <h2 className="relative flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30"><Icon name="doc" className="h-4 w-4" /></span>
            About these numbers
          </h2>
          <p className="relative mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Counts come from <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 font-semibold dark:bg-slate-800">GET /api/statistics</code> and
            recent rows from <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 font-semibold dark:bg-slate-800">GET /api/history</code>.
            They reflect only analyses run through this backend — they are not
            accuracy figures, and they say nothing about how often the model is right.
          </p>
          <p className="relative mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {isBn
              ? 'মডেলের প্রকৃত মূল্যায়ন ফলাফল দেখতে '
              : 'Real holdout evaluation metrics live in '}
            <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 font-semibold dark:bg-slate-800">ml/reports/EXPERIMENTS.md</code>
            {isBn ? ' এবং ' : ' and on the '}
            <Link to="/methodology" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300">
              {isBn ? 'পদ্ধতি ও মডেল পাতায় যান' : 'Methodology page'}
            </Link>
            {isBn ? '।' : '.'}
          </p>
        </section>
      </div>

      <section className="animate-fade-up-2">
        <h2 className="mb-3 font-display text-lg font-bold text-slate-900 dark:text-slate-100">Recent analyses</h2>
        {recent.length === 0 ? (
          <EmptyState title="No recent analyses" message="Analyze a news article to see it here." action={<PrimaryLink to="/analyze">Analyze news →</PrimaryLink>} />
        ) : (
          <HistoryTable items={recent} />
        )}
      </section>
    </div>
  )
}
