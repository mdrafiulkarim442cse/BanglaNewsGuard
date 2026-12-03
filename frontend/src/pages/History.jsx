import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import HistoryTable from '../components/HistoryTable'
import { EmptyState, ErrorBanner, LoadingSpinner, PageHeader, PrimaryLink } from '../components/ui'
import { useLang } from '../i18nContext'

export default function History() {
  const { lang } = useLang()
  const isBn = lang === 'bn'
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const limit = 20

  const fetchPage = useCallback((pageNum) => {
    return api.getHistory(limit, pageNum * limit)
      .then((res) => {
        setData(res)
        setError('')
      })
      .catch((e) => setError(e.message))
  }, [])

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    fetchPage(page).finally(() => setLoading(false))
  }, [fetchPage, page])

  useEffect(() => {
    let active = true
    api.getHistory(limit, page * limit)
      .then((res) => {
        if (active) {
          setData(res)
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
  }, [page])

  async function handleDelete(recordId) {
    if (!window.confirm(isBn ? 'ইতিহাস থেকে এই বিশ্লেষণটি মুছে ফেলবেন?' : 'Delete this analysis from history?')) return
    try {
      await api.deleteHistoryItem(recordId)
      load()
    } catch (e) { setError(e.message) }
  }

  async function handleClearAll() {
    if (!window.confirm(isBn ? 'লোকাল ডাটাবেজ থেকে সব ইতিহাস মুছে ফেলবেন?' : 'Clear all saved analyses from local history?')) return
    try {
      await api.clearHistory()
      setPage(0)
      load()
    } catch (e) { setError(e.message) }
  }

  return (
    <div>
      <PageHeader
        eyebrow={isBn ? 'সংরক্ষিত বিশ্লেষণ' : 'Saved Records'}
        title={isBn ? 'বিশ্লেষণের ইতিহাস' : 'Analysis History'}
        subtitle={
          isBn
            ? 'আপনার লোকাল ব্যাকএন্ড ডাটাবেজে সংরক্ষিত প্রতিটি বিশ্লেষণ — কোনো ডেটা বাইরে পাঠানো হয় না।'
            : 'Every analysis stored in the local backend database. Nothing leaves this machine.'
        }
        action={
          <div className="flex flex-wrap gap-2">
            {data?.total > 0 && (
              <button type="button" onClick={handleClearAll} className="btn-ghost text-rose-700 dark:text-rose-300 hover:border-rose-300 dark:hover:border-rose-700 hover:text-rose-800 dark:text-rose-400 dark:hover:border-rose-700 dark:hover:text-rose-300">
                {isBn ? 'সব মুছুন' : 'Clear all'}
              </button>
            )}
            <PrimaryLink to="/analyze">{isBn ? 'নতুন বিশ্লেষণ →' : 'New analysis →'}</PrimaryLink>
          </div>
        }
      />
      {loading ? <LoadingSpinner label="Loading history…" /> : error ? (
        <ErrorBanner title="History unavailable" message={error} onRetry={load} />
      ) : !data || data.total === 0 ? (
        <EmptyState
          title="No analyses yet"
          message="Analyze your first Bangla news article and it will appear here."
          action={<PrimaryLink to="/analyze">Analyze news →</PrimaryLink>}
        />
      ) : (
        <>
          <HistoryTable items={data.items} onDelete={handleDelete} />
          <div className="mt-4 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
            <p>Showing {data.items.length} of {data.total} analyses</p>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 disabled:opacity-50 dark:border-slate-600">← Previous</button>
              <button disabled={(page + 1) * limit >= data.total} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 disabled:opacity-50 dark:border-slate-600">Next →</button>
            </div>
          </div>
          <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
            {isBn ? 'ইতিহাস কেবল আপনার লোকাল ডিভাইসে সংরক্ষিত থাকে। ' : 'History is stored only locally. '}
            <Link to="/about" className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300">
              {isBn ? 'ইতিহাস নীতিমালা পড়ুন →' : 'Read the history policy →'}
            </Link>
          </p>
        </>
      )}
    </div>
  )
}
