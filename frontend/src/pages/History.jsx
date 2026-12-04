import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import HistoryTable from '../components/HistoryTable'
import { EmptyState, ErrorBanner, Icon, LoadingSpinner, PageHeader, PrimaryLink } from '../components/ui'
import { useLang } from '../i18nContext'

export default function History() {
  const { t } = useLang()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [verdictFilter, setVerdictFilter] = useState('all')
  const [sortOrder, setSortOrder] = useState('created_at_desc')
  const [exportScope, setExportScope] = useState('all')
  const [includeContent, setIncludeContent] = useState(false)
  const limit = 20

  // Debounce server search queries so rapid typing issues one clean DB request.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim())
      setPage(0)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchInput])

  const fetchRecords = useCallback(() => {
    return api.getHistory({
      limit,
      offset: page * limit,
      q: debouncedQuery,
      prediction: verdictFilter,
      sort: sortOrder,
    })
  }, [page, debouncedQuery, verdictFilter, sortOrder])

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    fetchRecords()
      .then((res) => {
        setData(res)
        setError('')
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [fetchRecords])

  useEffect(() => {
    let active = true
    fetchRecords()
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
  }, [fetchRecords])

  async function handleDelete(recordId) {
    if (!window.confirm(t('history.confirmDelete'))) return
    try {
      await api.deleteHistoryItem(recordId)
      if (data?.items?.length === 1 && page > 0) {
        setPage((p) => Math.max(0, p - 1))
      } else {
        load()
      }
    } catch (e) { setError(e.message) }
  }

  async function handleClearAll() {
    if (!window.confirm(t('history.confirmClearAll'))) return
    try {
      await api.clearHistory()
      setPage(0)
      load()
    } catch (e) { setError(e.message) }
  }

  function handleResetFilters() {
    setSearchInput('')
    setDebouncedQuery('')
    setVerdictFilter('all')
    setSortOrder('created_at_desc')
    setPage(0)
  }

  const items = data?.items || []
  const total = data?.total ?? 0
  const hasActiveFilter = Boolean(debouncedQuery || verdictFilter !== 'all')
  const showToolbar = !loading && !error && (total > 0 || hasActiveFilter)

  const exportUrlJson = api.getHistoryExportUrl({
    format: 'json',
    q: debouncedQuery,
    prediction: verdictFilter,
    sort: sortOrder,
    includeContent,
    scope: exportScope,
    limit,
    offset: page * limit,
  })
  const exportUrlCsv = api.getHistoryExportUrl({
    format: 'csv',
    q: debouncedQuery,
    prediction: verdictFilter,
    sort: sortOrder,
    includeContent,
    scope: exportScope,
    limit,
    offset: page * limit,
  })

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('history.eyebrow')}
        title={t('history.title')}
        subtitle={t('history.subtitle')}
        action={
          <div className="flex flex-wrap gap-2">
            {total > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="btn-ghost border-[#B84F55]/35 text-[#B84F55] hover:bg-[#FDECEC] dark:border-[#F07178]/35 dark:text-[#F07178] dark:hover:bg-[#2B1218]"
              >
                {t('history.clearAll')}
              </button>
            )}
            <PrimaryLink to="/analyze">{t('history.newAnalysis')}</PrimaryLink>
          </div>
        }
      />

      {showToolbar && (
        <div className="card space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#63748A] dark:text-[#8EA0B5]" />
              <input
                type="search"
                data-testid="history-search-input"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label={t('history.searchLabel')}
                placeholder={t('history.searchPlaceholder')}
                className="w-full rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] py-2 pl-9 pr-3 text-sm text-[#172B43] placeholder:text-[#63748A] focus:border-[#167C83] focus:bg-white focus:outline-none dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#EDF3FA] dark:placeholder:text-[#8EA0B5] dark:focus:border-[#42C8D3]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-1 dark:border-[#2A3C53] dark:bg-[#0B1422]" role="group" aria-label={t('history.filterLabel')}>
                {[
                  { id: 'all', label: t('history.filterAll') },
                  { id: 'fake_like', label: t('history.filterFake') },
                  { id: 'real_like', label: t('history.filterReal') },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`history-filter-${opt.id}`}
                    onClick={() => { setVerdictFilter(opt.id); setPage(0) }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      verdictFilter === opt.id
                        ? 'bg-white text-[#167C83] shadow-xs dark:bg-[#142238] dark:text-[#42C8D3]'
                        : 'text-[#63748A] hover:text-[#172B43] dark:text-[#A4B3C5] dark:hover:text-[#EDF3FA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <select
                aria-label={t('history.sortLabel')}
                data-testid="history-sort-select"
                value={sortOrder}
                onChange={(e) => { setSortOrder(e.target.value); setPage(0) }}
                className="rounded-xl border border-[#DFE6EF] bg-white px-3 py-2 text-xs font-semibold text-[#172B43] focus:border-[#167C83] focus:outline-none dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#EDF3FA]"
              >
                <option value="created_at_desc">{t('history.sortNewest')}</option>
                <option value="created_at_asc">{t('history.sortOldest')}</option>
                <option value="score_desc">{t('history.sortScoreHigh')}</option>
                <option value="score_asc">{t('history.sortScoreLow')}</option>
              </select>
            </div>
          </div>

          {/* Export & Privacy Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DFE6EF] pt-3 text-xs dark:border-[#2A3C53]">
            <div className="flex flex-wrap items-center gap-3 text-[#63748A] dark:text-[#A4B3C5]">
              <label className="flex cursor-pointer items-center gap-1.5 font-medium">
                <span>{t('history.exportScopeLabel')}</span>
                <select
                  aria-label={t('history.exportScopeLabel')}
                  data-testid="history-export-scope"
                  value={exportScope}
                  onChange={(e) => setExportScope(e.target.value)}
                  className="rounded-lg border border-[#DFE6EF] bg-[#F5F7FB] px-2 py-1 text-xs font-semibold text-[#172B43] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#EDF3FA]"
                >
                  <option value="all">{t('history.exportScopeAll')}</option>
                  <option value="page">{t('history.exportScopePage')}</option>
                </select>
              </label>

              <label className="flex cursor-pointer items-center gap-2 font-medium text-[#172B43] dark:text-[#EDF3FA]">
                <input
                  type="checkbox"
                  data-testid="history-export-include-content"
                  checked={includeContent}
                  onChange={(e) => setIncludeContent(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#167C83] dark:accent-[#42C8D3]"
                />
                <span>{t('history.includeContent')}</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {total > 0 ? (
                <>
                  <a
                    href={exportUrlJson}
                    download
                    data-testid="history-export-json"
                    className="btn-ghost py-1.5 text-xs"
                  >
                    {t('history.exportJson')}
                  </a>
                  <a
                    href={exportUrlCsv}
                    download
                    data-testid="history-export-csv"
                    className="btn-ghost border-[#167C83]/30 bg-[#EAF7F8]/70 py-1.5 text-xs text-[#0C474C] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]"
                  >
                    {t('history.exportCsv')}
                  </a>
                </>
              ) : (
                <span className="text-[#8EA0B5]">{t('history.noExportRows')}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label={t('common.loading')} />
      ) : error ? (
        <ErrorBanner title={t('history.unavailableTitle')} message={error} onRetry={load} />
      ) : total === 0 && !hasActiveFilter ? (
        <EmptyState
          title={t('history.emptyTitle')}
          message={t('history.emptyMessage')}
          action={<PrimaryLink to="/analyze">{t('history.analyzeAction')}</PrimaryLink>}
        />
      ) : items.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-display text-base font-bold text-[#172B43] dark:text-[#EDF3FA]">
            {t('history.noMatchesTitle')}
          </p>
          <p className="mt-1 text-xs text-[#63748A] dark:text-[#A4B3C5]">
            {t('history.noMatchesSub')}
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="btn-ghost mt-3"
          >
            {t('history.resetFilters')}
          </button>
        </div>
      ) : (
        <>
          <HistoryTable items={items} onDelete={handleDelete} />

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#63748A] tabular-nums dark:text-[#A4B3C5]">
            <p>
              {t('history.showingCount', { count: items.length, total })}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="rounded-xl border border-[#DFE6EF] bg-white px-3.5 py-1.5 font-medium text-[#172B43] transition-colors hover:bg-[#F0F4F8] disabled:opacity-50 dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#EDF3FA] dark:hover:bg-[#1A2B42]"
              >
                {t('history.prevPage')}
              </button>
              <button
                type="button"
                disabled={(page + 1) * limit >= total}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border border-[#DFE6EF] bg-white px-3.5 py-1.5 font-medium text-[#172B43] transition-colors hover:bg-[#F0F4F8] disabled:opacity-50 dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#EDF3FA] dark:hover:bg-[#1A2B42]"
              >
                {t('history.nextPage')}
              </button>
            </div>
          </div>
          <p className="text-sm text-[#63748A] dark:text-[#8EA0B5]">
            {t('history.localNotice')}{' '}
            <Link to="/about" className="font-semibold text-[#167C83] hover:underline dark:text-[#42C8D3]">
              {t('history.policyLink')}
            </Link>
          </p>
        </>
      )}
    </div>
  )
}
