import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import HistoryTable from '../components/HistoryTable'
import { EmptyState, ErrorBanner, LoadingSpinner, PageHeader, PrimaryLink } from '../components/ui'
import { useLang } from '../i18nContext'

export default function History() {
  const { t } = useLang()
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
    if (!window.confirm(t('history.deleteConfirm'))) return
    try {
      await api.deleteHistoryItem(recordId)
      load()
    } catch (e) { setError(e.message) }
  }

  async function handleClearAll() {
    if (!window.confirm(t('history.clearConfirm'))) return
    try {
      await api.clearHistory()
      setPage(0)
      load()
    } catch (e) { setError(e.message) }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Saved Records"
        title="Analysis History"
        subtitle={t('history.subtitle')}
        action={
          <div className="flex flex-wrap gap-2">
            {data?.total > 0 && (
              <button type="button" onClick={handleClearAll} className="btn-ghost text-rose-700 dark:text-rose-300 hover:border-rose-300 dark:hover:border-rose-700 hover:text-rose-800 dark:text-rose-400 dark:hover:border-rose-700 dark:hover:text-rose-300">
                {t('history.clearAll')}
              </button>
            )}
            <PrimaryLink to="/analyze">{t('history.newAnalysis')}</PrimaryLink>
          </div>
        }
      />
      {loading ? <LoadingSpinner label={t('history.loading')} /> : error ? (
        <ErrorBanner title={t('history.errorTitle')} message={error} onRetry={load} />
      ) : !data || data.total === 0 ? (
        <EmptyState
          title={t('history.emptyTitle')}
          message={t('history.emptyMsg')}
          action={<PrimaryLink to="/analyze">{t('history.newAnalysis')}</PrimaryLink>}
        />
      ) : (
        <>
          <HistoryTable items={data.items} onDelete={handleDelete} />
          <div className="mt-4 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
            <p>{t('history.showing')} {data.items.length} {t('history.showingOf')} {data.total} {t('history.showingAnalyses')}</p>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 disabled:opacity-50 dark:border-slate-600">{t('history.previous')}</button>
              <button disabled={(page + 1) * limit >= data.total} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 disabled:opacity-50 dark:border-slate-600">{t('history.next')}</button>
            </div>
          </div>
          <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
            {t('history.policyText')}
            <Link to="/about" className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300">
              {t('history.policyLink')}
            </Link>
          </p>
        </>
      )}
    </div>
  )
}
