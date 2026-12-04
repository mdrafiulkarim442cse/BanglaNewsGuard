import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { ErrorBanner, ExplanationCard, Icon, ModelStatusBanner, PageHeader, RelationCard } from '../components/ui'
import { BRANDING } from '../config/branding'
import { useLang } from '../i18nContext'
import { buildOfflineNewsPreview } from '../utils/newsTranslator'

const MAX_HEADLINE = 500
const MAX_CONTENT = 20000

const PIPELINE_STEPS = [
  { num: '01', labelKey: 'analyzer.pipe1' },
  { num: '02', labelKey: 'analyzer.pipe2' },
  { num: '03', labelKey: 'analyzer.pipe3' },
  { num: '04', labelKey: 'analyzer.pipe4' },
  { num: '05', labelKey: 'analyzer.pipe5' },
  { num: '06', labelKey: 'analyzer.pipe6' },
]

export default function Analyzer() {
  const navigate = useNavigate()
  const { t, lang, newsTranslation } = useLang()
  const isBn = lang === 'bn'
  const [analysisMode, setAnalysisMode] = useState('full')
  const [relationResult, setRelationResult] = useState(null)
  const [headline, setHeadline] = useState('')
  const [content, setContent] = useState('')
  const [health, setHealth] = useState(null)
  const [healthError, setHealthError] = useState('')
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [loading, setLoading] = useState(false)

  // Dataset-backed alternating sample state (always starts fresh at Fake after reload)
  const [sampleStatus, setSampleStatus] = useState(null)
  const [sampleLoading, setSampleLoading] = useState(false)
  const [sampleError, setSampleError] = useState('')
  const [activeSample, setActiveSample] = useState(null)
  const [sampleEdited, setSampleEdited] = useState(false)
  const [lastDatasetType, setLastDatasetType] = useState(null)
  const [seenFakeIndices, setSeenFakeIndices] = useState([])
  const [seenRealIndices, setSeenRealIndices] = useState([])

  useEffect(() => {
    let cancelled = false
    api.getHealth()
      .then((h) => { if (!cancelled) setHealth(h) })
      .catch((e) => { if (!cancelled) setHealthError(e.message) })
    api.getSampleStatus()
      .then((s) => { if (!cancelled) setSampleStatus(s) })
      .catch((e) => { if (!cancelled) setSampleError(e.message) })
    return () => { cancelled = true }
  }, [])

  async function handleLoadSample() {
    setSampleError('')
    setFieldError('')
    setError('')
    setSampleLoading(true)
    try {
      const sample = await api.getNextSample({
        lastType: lastDatasetType,
        seenFakeIndices,
        seenRealIndices,
      })
      const nextHeadline = sample.headline ?? ''
      const nextContent = sample.content ?? ''
      setHeadline(nextHeadline)
      setContent(nextContent)
      setActiveSample(sample)
      setSampleEdited(false)
      setLastDatasetType(sample.dataset_type)
      if (sample.dataset_type === 'fake') {
        setSeenFakeIndices((prev) => (sample.cycle_reset ? [sample.record_index] : [...prev, sample.record_index]))
      } else {
        setSeenRealIndices((prev) => (sample.cycle_reset ? [sample.record_index] : [...prev, sample.record_index]))
      }
    } catch (err) {
      setSampleError(err?.message || t('analyzer.sampleEmpty'))
    } finally {
      setSampleLoading(false)
    }
  }

  function handleClear() {
    setHeadline('')
    setContent('')
    setFieldError('')
    setError('')
    setRelationResult(null)
    setActiveSample(null)
    setSampleEdited(false)
  }

  function handleModeSwitch(nextMode) {
    setAnalysisMode(nextMode)
    setError('')
    setFieldError('')
    setRelationResult(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setFieldError('')
    setRelationResult(null)
    if (!headline.trim() && !content.trim()) {
      setFieldError(t('analyzer.emptyError'))
      return
    }
    setLoading(true)
    try {
      const trimmedHeadline = headline.trim()
      const trimmedContent = content.trim()
      if (analysisMode === 'relation') {
        const rel = await api.analyzeRelation({ headline: trimmedHeadline, content: trimmedContent })
        setRelationResult(rel)
      } else {
        const result = await api.analyzeNews({ headline: trimmedHeadline, content: trimmedContent })
        const sampleMeta = !sampleEdited && activeSample ? activeSample : null
        navigate(`/result/${result.id}`, {
          state: {
            result,
            sampleMeta,
            submitted: { headline: trimmedHeadline, content: trimmedContent },
          },
        })
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        setError(
          analysisMode === 'relation'
            ? t('analyzer.errRelationMissing')
            : t('analyzer.errModelMissing'),
        )
      } else if (err instanceof ApiError && err.status === 422) {
        setFieldError(err.message)
      } else {
        setError(err.message || t('analyzer.errGeneric'))
      }
    } finally {
      setLoading(false)
    }
  }

  const modelReady = health?.model_loaded === true
  const samplesReady = Boolean(sampleStatus?.fake_available || sampleStatus?.real_available)
  const predictedNextType = lastDatasetType === 'fake' ? 'real' : 'fake'
  const nextClickSource = isBn
    ? (predictedNextType === 'fake' ? t('analyzer.fakeDatasetSource') : t('analyzer.realDatasetSource'))
    : (activeSample?.next_dataset_source || (predictedNextType === 'fake' ? t('analyzer.fakeDatasetSource') : t('analyzer.realDatasetSource')))
  const nextClickLabel = isBn
    ? (predictedNextType === 'fake' ? t('analyzer.labelFake') : t('analyzer.labelReal'))
    : (activeSample?.next_ground_truth_label || (predictedNextType === 'fake' ? t('analyzer.labelFake') : t('analyzer.labelReal')))
  const isFakeSample = activeSample?.dataset_type === 'fake'
  const sampleDatasetDisplay = activeSample
    ? (isBn
      ? (isFakeSample ? t('analyzer.fakeDatasetSource') : t('analyzer.realDatasetSource'))
      : activeSample.dataset_source)
    : ''
  const sampleGroundTruthDisplay = activeSample
    ? (isBn
      ? (isFakeSample ? t('analyzer.labelFake') : t('analyzer.labelReal'))
      : activeSample.ground_truth_label)
    : ''

  const combinedText = `${headline} ${content}`.trim()
  const wordCount = combinedText ? combinedText.split(/\s+/).length : 0
  const hasBanglaChars = /[\u0980-\u09FF]/.test(combinedText)

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        eyebrow={t('nav.analyzer')}
        title={t('analyzer.title')}
        subtitle={t('analyzer.sub')}
        action={
          <button
            type="button"
            data-testid="load-sample-btn"
            disabled={sampleLoading || (sampleStatus !== null && !samplesReady)}
            onClick={handleLoadSample}
            className="btn-ghost"
          >
            <Icon name="sparkles" className="h-4 w-4 text-[#167C83] dark:text-[#42C8D3]" />{' '}
            {sampleLoading ? t('analyzer.loadingSample') : t('analyzer.sample')}
          </button>
        }
      />

      <ModelStatusBanner health={health} error={healthError} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(270px,0.75fr)]">
        {/* Main Input Workspace */}
        <div className="space-y-5">
          {/* Automatic Dataset-Backed Sample / Demo Control Section */}
          <section className="card space-y-4 bg-[#EAF7F8]/45 p-5 dark:bg-[#142238] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#172B43] dark:text-[#EDF3FA]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#167C83]/25 bg-[#EAF7F8] text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                    <Icon name="doc" className="h-4 w-4" />
                  </span>
                  {t('analyzer.sampleDemoTitle')}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">{t('analyzer.sampleDemoSub')}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="demo-load-sample-btn"
                  disabled={sampleLoading || (sampleStatus !== null && !samplesReady)}
                  onClick={handleLoadSample}
                  className="btn-ghost text-xs sm:text-sm"
                >
                  <Icon name="sparkles" className="h-4 w-4 text-[#167C83] dark:text-[#42C8D3]" />{' '}
                  {sampleLoading ? t('analyzer.loadingSample') : t('analyzer.sample')}
                </button>
                <button
                  type="button"
                  data-testid="next-sample-btn"
                  disabled={sampleLoading || (sampleStatus !== null && !samplesReady)}
                  onClick={handleLoadSample}
                  className="btn-ghost border-[#167C83]/30 bg-[#EAF7F8] text-xs text-[#0C474C] hover:bg-[#D2EFF2] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3] dark:hover:bg-[#42C8D3]/25 sm:text-sm"
                >
                  {t('analyzer.nextSample')} →
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#63748A] dark:text-[#A4B3C5]">
              {sampleStatus && (
                <>
                  <span className="chip border border-[#DFE6EF] bg-white text-[#172B43] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#EDF3FA]">
                    {t('analyzer.fakePool')}: {(sampleStatus.fake_count ?? 0).toLocaleString()} ({sampleStatus.fake_source || t('analyzer.unavailable')})
                  </span>
                  <span className="chip border border-[#DFE6EF] bg-white text-[#172B43] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#EDF3FA]">
                    {t('analyzer.realPool')}: {(sampleStatus.real_count ?? 0).toLocaleString()} ({sampleStatus.real_source || t('analyzer.unavailable')})
                  </span>
                </>
              )}
              <span className="chip border border-[#167C83]/25 bg-[#EAF7F8] text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]" data-testid="next-dataset-indicator">
                {t('analyzer.nextPrefix')}: {nextClickSource} ({nextClickLabel})
              </span>
            </div>

            {sampleError && (
              <p className="flex items-center gap-2 text-xs font-medium text-[#B7791F] dark:text-[#F2B65D]" role="alert">
                <Icon name="alert" className="h-4 w-4 shrink-0" /> {sampleError}
              </p>
            )}

            {activeSample && (
              <div
                data-testid="sample-indicator-panel"
                className={`rounded-xl border p-4 text-xs sm:text-sm ${
                  isFakeSample
                    ? 'border-[#B84F55]/30 bg-[#FDECEC]/65 dark:border-[#F07178]/35 dark:bg-[#2B1218]/65'
                    : 'border-[#25866E]/25 bg-[#EBF7F4]/70 dark:border-[#34C79B]/35 dark:bg-[#0E2923]/65'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      data-testid="dataset-source-indicator"
                      className="chip border border-[#DFE6EF] bg-white font-semibold text-[#172B43] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#EDF3FA]"
                    >
                      {t('analyzer.datasetSource')}: {sampleDatasetDisplay}
                    </span>
                    <span
                      data-testid="ground-truth-indicator"
                      className={`chip font-bold ${
                        isFakeSample
                          ? 'border border-[#B84F55]/30 bg-[#FDECEC] text-[#7F1D1D] dark:border-[#F07178]/35 dark:bg-[#F07178]/20 dark:text-[#F07178]'
                          : 'border border-[#25866E]/30 bg-[#EBF7F4] text-[#145344] dark:border-[#34C79B]/35 dark:bg-[#34C79B]/20 dark:text-[#34C79B]'
                      }`}
                    >
                      {t('analyzer.groundTruth')}: {sampleGroundTruthDisplay}
                    </span>
                    {sampleEdited && (
                      <span className="chip bg-[#FEF6E7] text-[#78350F] dark:bg-[#231B12] dark:text-[#F2B65D]">
                        {t('analyzer.sampleEditedNotice')}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-[#63748A] tabular-nums dark:text-[#A4B3C5]">
                    {t('analyzer.recordPrefix')} #{activeSample.record_index + 1} · {t('analyzer.remainingInPool')}: {activeSample.remaining_in_pool}
                  </span>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[#DFE6EF] pt-3 text-xs text-[#172B43] dark:border-[#2A3C53] dark:text-[#EDF3FA] sm:grid-cols-4">
                  <div><dt className="font-semibold text-[#63748A] dark:text-[#8EA0B5]">{t('analyzer.metaArticleId')}</dt><dd className="break-words tabular-nums">{String(activeSample.article_id ?? '—')}</dd></div>
                  <div><dt className="font-semibold text-[#63748A] dark:text-[#8EA0B5]">{t('analyzer.metaDomain')}</dt><dd className="break-words">{activeSample.domain || '—'}</dd></div>
                  <div><dt className="font-semibold text-[#63748A] dark:text-[#8EA0B5]">{t('analyzer.metaCategory')}</dt><dd className="break-words">{activeSample.category || '—'}</dd></div>
                  <div><dt className="font-semibold text-[#63748A] dark:text-[#8EA0B5]">{t('analyzer.metaDate')}</dt><dd className="break-words tabular-nums">{activeSample.date || '—'}</dd></div>
                  <div><dt className="font-semibold text-[#63748A] dark:text-[#8EA0B5]">{t('analyzer.metaSource')}</dt><dd className="break-words">{activeSample.source || '—'}</dd></div>
                  <div><dt className="font-semibold text-[#63748A] dark:text-[#8EA0B5]">{t('analyzer.metaRelation')}</dt><dd className="break-words">{activeSample.relation || '—'}</dd></div>
                  <div><dt className="font-semibold text-[#63748A] dark:text-[#8EA0B5]">{t('analyzer.metaFType')}</dt><dd className="break-words">{activeSample.f_type || '—'}</dd></div>
                  <div className="min-w-0"><dt className="font-semibold text-[#63748A] dark:text-[#8EA0B5]">{t('analyzer.metaRawLabel')}</dt><dd className="break-all">{String(activeSample.label ?? '—')} ({activeSample.source_file})</dd></div>
                </dl>
                <p className="mt-2 text-xs text-[#63748A] dark:text-[#A4B3C5]">
                  {t('analyzer.samplePrivacyNote')}
                </p>
              </div>
            )}
          </section>

          {error && <ErrorBanner title={t('analyzer.failed')} message={error} />}

          <form onSubmit={handleSubmit} className="card relative space-y-5 overflow-hidden p-6 animate-fade-up sm:p-7">
            {loading && (
              <div className="bng-scan-overlay" role="status" aria-live="polite">
                <div className="bng-scan-line" aria-hidden="true" />
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#DFE6EF] bg-white/95 px-6 py-4 text-center shadow-lg dark:border-[#2A3C53] dark:bg-[#142238]/95">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#167C83]/30 border-t-[#167C83] dark:border-[#42C8D3]/30 dark:border-t-[#42C8D3]" aria-hidden="true" />
                  <p className="font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA]">
                    {t('analyzer.analyzing')}
                  </p>
                  <p className="text-xs text-[#63748A] dark:text-[#A4B3C5]">
                    {t('analyzer.analyzingDetail')}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE6EF] pb-3 dark:border-[#2A3C53]">
              <span className="font-mono text-xs font-semibold text-[#63748A] dark:text-[#A4B3C5]">
                {analysisMode === 'relation' ? t('analyzer.headerRelLabel') : t('analyzer.headerDualLabel')}
              </span>
              <span className="font-mono text-xs font-medium text-[#167C83] dark:text-[#42C8D3]">
                {analysisMode === 'relation' ? t('analyzer.headerRelSpec') : t('analyzer.headerDualSpec')}
              </span>
            </div>

            {newsTranslation !== 'never' && (
              <div
                data-testid="analyzer-news-translation-badge"
                className="flex flex-wrap items-center gap-2 rounded-xl border border-[#167C83]/25 bg-[#EAF7F8]/65 px-3 py-2 text-xs text-[#0C474C] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/10 dark:text-[#42C8D3]"
              >
                <span className="font-semibold">{t('analyzer.newsTranslationBadge')}</span>
                <span className="font-mono font-bold">
                  {newsTranslation === 'en-to-bn' ? t('settings.newsTransEnToBn') : t('settings.newsTransBnToEn')}
                </span>
                <span className="text-[#63748A] dark:text-[#A4B3C5]">{t('analyzer.newsTranslationUnchanged')}</span>
              </div>
            )}

            <div role="tablist" aria-label={t('analyzer.modeAria')} className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                role="tab"
                data-testid="mode-full-analysis"
                aria-selected={analysisMode === 'full'}
                onClick={() => handleModeSwitch('full')}
                className={`rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                  analysisMode === 'full'
                    ? 'border-[#167C83] bg-[#EAF7F8] text-[#0C474C] shadow-xs dark:border-[#42C8D3] dark:bg-[#42C8D3]/15 dark:text-[#EDF3FA]'
                    : 'border-[#DFE6EF] bg-[#F5F7FB] text-[#63748A] hover:border-[#C2CFD9] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]'
                }`}
              >
                <span className="block text-xs font-bold sm:text-sm">
                  {t('analyzer.modeFull')}
                </span>
                <span className="mt-0.5 block text-[11px] opacity-85">
                  {t('analyzer.modeFullSub')}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                data-testid="mode-relation-only"
                aria-selected={analysisMode === 'relation'}
                onClick={() => handleModeSwitch('relation')}
                className={`rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                  analysisMode === 'relation'
                    ? 'border-[#8471D8] bg-[#F3F0FC] text-[#3B2E7E] shadow-xs dark:border-[#9B86F5] dark:bg-[#9B86F5]/15 dark:text-[#EDF3FA]'
                    : 'border-[#DFE6EF] bg-[#F5F7FB] text-[#63748A] hover:border-[#C2CFD9] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]'
                }`}
              >
                <span className="block text-xs font-bold sm:text-sm">
                  {t('analyzer.modeRelation')}
                </span>
                <span className="mt-0.5 block text-[11px] opacity-85">
                  {t('analyzer.modeRelationSub')}
                </span>
              </button>
            </div>

            {analysisMode === 'relation' && (
              <div
                data-testid="relation-mode-caveat"
                className="flex items-start gap-2 rounded-xl border border-[#8471D8]/30 bg-[#F3F0FC]/80 px-3.5 py-2.5 text-xs leading-relaxed text-[#3B2E7E] dark:border-[#9B86F5]/35 dark:bg-[#1B1633] dark:text-[#D9D0FF]"
              >
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-[#8471D8] dark:text-[#9B86F5]" />
                <span>
                  {t('analyzer.relationCaveat')}
                </span>
              </div>
            )}

            <div>
              <label htmlFor="headline" className="flex items-center gap-2 text-sm font-semibold text-[#172B43] dark:text-[#EDF3FA]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF7F8] text-[#167C83] dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]"><Icon name="doc" className="h-4 w-4" /></span>
                {t('analyzer.headline')} <span className="font-normal text-[#63748A] dark:text-[#A4B3C5]">{t('analyzer.headlineOptional')}</span>
              </label>
              <input
                id="headline"
                type="text"
                value={headline}
                maxLength={MAX_HEADLINE}
                onChange={(e) => { setHeadline(e.target.value); if (activeSample) setSampleEdited(true) }}
                placeholder={t('analyzer.headlinePlaceholder')}
                className="input-field font-bengali"
              />
              <p className="mt-1.5 text-right">
                <span className="chip border border-[#DFE6EF] bg-[#F5F7FB] font-mono text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
                  {headline.length}/{MAX_HEADLINE}
                </span>
              </p>
            </div>

            <div>
              <label htmlFor="content" className="flex items-center gap-2 text-sm font-semibold text-[#172B43] dark:text-[#EDF3FA]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3F0FC] text-[#8471D8] dark:bg-[#9B86F5]/15 dark:text-[#9B86F5]"><Icon name="search" className="h-4 w-4" /></span>
                {t('analyzer.content')}
              </label>
              <textarea
                id="content"
                rows={11}
                value={content}
                onChange={(e) => { setContent(e.target.value.slice(0, MAX_CONTENT)); if (activeSample) setSampleEdited(true) }}
                placeholder={t('analyzer.contentPlaceholder')}
                className="input-field font-bengali text-base leading-[1.85]"
              />
              <p className="mt-1.5 text-right">
                <span className={`chip border font-mono ${content.length > MAX_CONTENT ? 'border-[#B7791F]/40 bg-[#FEF6E7] text-[#78350F] dark:border-[#F2B65D]/40 dark:bg-[#231B12] dark:text-[#F2B65D]' : 'border-[#DFE6EF] bg-[#F5F7FB] text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]'}`}>
                  {content.length.toLocaleString()}/{MAX_CONTENT.toLocaleString()}
                </span>
              </p>
            </div>

            {fieldError && <p className="flex items-center gap-2 text-sm font-medium text-[#B84F55] dark:text-[#F07178]" role="alert"><Icon name="alert" className="h-4 w-4" />{fieldError}</p>}

            <div className="flex flex-wrap items-center gap-3 border-t border-[#DFE6EF] pt-5 dark:border-[#2A3C53]">
              <button
                type="submit"
                disabled={loading || (analysisMode === 'full' && !modelReady)}
                className="btn-primary px-6 py-3"
              >
                {loading ? (
                  <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />{t('analyzer.analyzing')}</>
                ) : (
                  <><Icon name="search" className="h-4 w-4" /> {analysisMode === 'relation' ? t('analyzer.checkRelation') : t('analyzer.analyze')}</>
                )}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="btn-ghost"
              >
                {t('analyzer.clear')}
              </button>
              {analysisMode === 'full' && !modelReady && health && (
                <p className="flex items-center gap-1.5 text-sm font-medium text-[#B7791F] dark:text-[#F2B65D]"><Icon name="alert" className="h-4 w-4" />{t('analyzer.disabled')}</p>
              )}
            </div>
          </form>

          {analysisMode === 'relation' && relationResult && (
            <div data-testid="standalone-relation-result" className="space-y-5 animate-fade-up">
              <RelationCard
                relation={relationResult.relation}
                mismatchWarning={relationResult.possible_mismatch_warning}
              />
              <ExplanationCard
                title={`${t('result.explanation')} — ${t('result.relation')}`}
                explanation={relationResult.explanation_relation}
                note={t('result.explanationNote')}
              />
            </div>
          )}

          {newsTranslation !== 'never' && (headline.trim() || content.trim()) && (
            <section
              data-testid="analyzer-news-translation-preview"
              className="card space-y-2 border-[#167C83]/25 bg-[#EAF7F8]/35 p-4 text-xs dark:border-[#42C8D3]/30 dark:bg-[#142238]"
            >
              <p className="font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA]">
                {t('result.newsPreviewTitle')}
              </p>
              <p className="text-[#63748A] dark:text-[#A4B3C5]">{t('result.newsPreviewSub')}</p>
              {headline.trim() && (
                <p className="font-bengali font-semibold text-[#172B43] dark:text-[#EDF3FA]">
                  {buildOfflineNewsPreview(headline, newsTranslation)}
                </p>
              )}
              {content.trim() && (
                <p className="whitespace-pre-wrap font-bengali text-[#63748A] dark:text-[#A4B3C5]">
                  {buildOfflineNewsPreview(content, newsTranslation)}
                </p>
              )}
            </section>
          )}

          <p
            data-testid="analyzer-ai-disclaimer"
            className="flex items-start gap-2 rounded-2xl border border-[#B7791F]/30 bg-[#FEF6E7]/85 px-4 py-3 text-xs leading-relaxed text-[#78350F] dark:border-[#F2B65D]/35 dark:bg-[#231B12]/75 dark:text-[#F5D6A0]"
          >
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-[#B7791F] dark:text-[#F2B65D]" />
            <span>{isBn ? t('about.aiBody') : BRANDING.aiDisclaimer}</span>
          </p>
        </div>

        {/* Side Analysis Guidance & Dual-Pipeline Summary */}
        <aside className="space-y-4">
          <section className="card p-5">
            <p className="eyebrow">{t('analyzer.readinessEyebrow')}</p>
            <h2 className="mt-1 font-display text-base font-bold text-[#172B43] dark:text-[#EDF3FA]">
              {t('analyzer.readinessTitle')}
            </h2>
            <ul className="mt-4 space-y-3 text-xs">
              <li className="flex items-center justify-between gap-2 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] px-3 py-2.5 dark:border-[#2A3C53] dark:bg-[#0B1422]">
                <span className="font-medium text-[#63748A] dark:text-[#A4B3C5]">
                  {t('analyzer.readinessHeadline')}
                </span>
                <span className={`font-semibold ${headline.trim() ? 'text-[#25866E] dark:text-[#34C79B]' : 'text-[#63748A] dark:text-[#8EA0B5]'}`}>
                  {headline.trim() ? t('common.ready') : t('common.optional')}
                </span>
              </li>
              <li className="flex items-center justify-between gap-2 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] px-3 py-2.5 dark:border-[#2A3C53] dark:bg-[#0B1422]">
                <span className="font-medium text-[#63748A] dark:text-[#A4B3C5]">
                  {t('analyzer.readinessWords')}
                </span>
                <span className={`font-mono font-semibold tabular-nums ${wordCount >= 25 ? 'text-[#25866E] dark:text-[#34C79B]' : 'text-[#B7791F] dark:text-[#F2B65D]'}`}>
                  {wordCount} {t('common.words')}
                </span>
              </li>
              <li className="flex items-center justify-between gap-2 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] px-3 py-2.5 dark:border-[#2A3C53] dark:bg-[#0B1422]">
                <span className="font-medium text-[#63748A] dark:text-[#A4B3C5]">
                  {t('analyzer.readinessBangla')}
                </span>
                <span className={`font-semibold ${hasBanglaChars ? 'text-[#25866E] dark:text-[#34C79B]' : 'text-[#63748A] dark:text-[#8EA0B5]'}`}>
                  {hasBanglaChars ? t('common.detected') : t('common.waiting')}
                </span>
              </li>
            </ul>
          </section>

          <section className="card p-5">
            <p className="eyebrow">{t('analyzer.pipelineEyebrow')}</p>
            <h2 className="mt-1 font-display text-base font-bold text-[#172B43] dark:text-[#EDF3FA]">
              {t('analyzer.pipelineTitle')}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {PIPELINE_STEPS.map((st) => (
                <div key={st.num} className="flex items-center gap-2 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] px-2.5 py-2 text-xs dark:border-[#2A3C53] dark:bg-[#0B1422]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EAF7F8] font-mono text-xs font-bold text-[#167C83] dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                    {st.num}
                  </span>
                  <span className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{t(st.labelKey)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <p className="eyebrow">{t('analyzer.noticeEyebrow')}</p>
            <h2 className="mt-1 font-display text-base font-bold text-[#172B43] dark:text-[#EDF3FA]">
              {t('analyzer.noticeTitle')}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
              {t('analyzer.noticeBody')}
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
