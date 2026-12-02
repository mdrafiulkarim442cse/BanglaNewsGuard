import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { ErrorBanner, Icon, ModelStatusBanner, PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

const MAX_HEADLINE = 500
const MAX_CONTENT = 20000

export default function Analyzer() {
  const navigate = useNavigate()
  const { t, lang } = useLang()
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
    setActiveSample(null)
    setSampleEdited(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setFieldError('')
    if (!headline.trim() && !content.trim()) {
      setFieldError(t('analyzer.emptyError'))
      return
    }
    setLoading(true)
    try {
      const result = await api.analyzeNews({ headline: headline.trim(), content: content.trim() })
      const sampleMeta = !sampleEdited && activeSample ? activeSample : null
      navigate(`/result/${result.id}`, { state: { result, sampleMeta } })
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        setError('The trained model is not available yet. Train it with python -m ml.experiments (needs the BanglaFakeNews2025 dataset in data/raw/), then restart the backend.')
      } else if (err instanceof ApiError && err.status === 422) {
        setFieldError(err.message)
      } else {
        setError(err.message || 'Analysis failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const modelReady = health?.model_loaded === true
  const samplesReady = Boolean(sampleStatus?.fake_available || sampleStatus?.real_available)
  const predictedNextType = lastDatasetType === 'fake' ? 'real' : 'fake'
  const nextClickSource = activeSample?.next_dataset_source || (predictedNextType === 'fake' ? 'Fake News Dataset' : 'Real News Dataset')
  const nextClickLabel = activeSample?.next_ground_truth_label || (predictedNextType === 'fake' ? 'Fake' : 'Real')

  const isFakeSample = activeSample?.dataset_type === 'fake'

  return (
    <div className="mx-auto max-w-3xl">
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
            <Icon name="sparkles" className="h-4 w-4 text-indigo-600" />{' '}
            {sampleLoading ? t('analyzer.loadingSample') : t('analyzer.sample')}
          </button>
        }
      />
      <ModelStatusBanner health={health} error={healthError} />

      {/* Automatic Dataset-Backed Sample / Demo Control Section */}
      <section className="card mt-5 space-y-4 border border-indigo-100 bg-gradient-to-br from-indigo-50/50 via-white to-violet-50/40 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                <Icon name="doc" className="h-4 w-4" />
              </span>
              {t('analyzer.sampleDemoTitle')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{t('analyzer.sampleDemoSub')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="demo-load-sample-btn"
              disabled={sampleLoading || (sampleStatus !== null && !samplesReady)}
              onClick={handleLoadSample}
              className="btn-ghost text-xs sm:text-sm"
            >
              <Icon name="sparkles" className="h-4 w-4 text-indigo-600" />{' '}
              {lang === 'bn' ? `${t('analyzer.sample')} (Load Sample)` : t('analyzer.sample')}
            </button>
            <button
              type="button"
              data-testid="next-sample-btn"
              disabled={sampleLoading || (sampleStatus !== null && !samplesReady)}
              onClick={handleLoadSample}
              className="btn-ghost border-indigo-200 bg-indigo-50/70 text-xs text-indigo-900 hover:bg-indigo-100 sm:text-sm"
            >
              {lang === 'bn' ? `${t('analyzer.nextSample')} (Next Sample) →` : `${t('analyzer.nextSample')} →`}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          {sampleStatus && (
            <>
              <span className="chip bg-slate-100 text-slate-700">
                Fake Pool: {sampleStatus.fake_count.toLocaleString()} ({sampleStatus.fake_source || 'unavailable'})
              </span>
              <span className="chip bg-slate-100 text-slate-700">
                Real Pool: {sampleStatus.real_count.toLocaleString()} ({sampleStatus.real_source || 'unavailable'})
              </span>
            </>
          )}
          <span className="chip bg-indigo-50 text-indigo-800" data-testid="next-dataset-indicator">
            Next: {nextClickSource} ({nextClickLabel})
          </span>
        </div>

        {sampleError && (
          <p className="flex items-center gap-2 text-xs font-medium text-amber-800" role="alert">
            <Icon name="alert" className="h-4 w-4 shrink-0" /> {sampleError}
          </p>
        )}

        {activeSample && (
          <div
            data-testid="sample-indicator-panel"
            className={`rounded-2xl border p-4 text-xs sm:text-sm ${
              isFakeSample
                ? 'border-rose-200 bg-rose-50/60'
                : 'border-emerald-200 bg-emerald-50/60'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  data-testid="dataset-source-indicator"
                  className="chip border border-slate-200 bg-white font-semibold text-slate-800"
                >
                  Dataset Source: {activeSample.dataset_source}
                </span>
                <span
                  data-testid="ground-truth-indicator"
                  className={`chip font-bold ${
                    isFakeSample
                      ? 'border border-rose-300 bg-rose-100 text-rose-900'
                      : 'border border-emerald-300 bg-emerald-100 text-emerald-900'
                  }`}
                >
                  Ground Truth: {activeSample.ground_truth_label}
                </span>
                {sampleEdited && (
                  <span className="chip bg-amber-100 text-amber-900">
                    Text edited manually (Ground Truth cleared for submission)
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-500">
                Record #{activeSample.record_index + 1} · Remaining in pool: {activeSample.remaining_in_pool}
              </span>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-slate-200/70 pt-3 text-xs text-slate-700 sm:grid-cols-4">
              <div><dt className="font-semibold text-slate-500">Article ID</dt><dd className="break-words">{String(activeSample.article_id ?? '—')}</dd></div>
              <div><dt className="font-semibold text-slate-500">Domain</dt><dd className="break-words">{activeSample.domain || '—'}</dd></div>
              <div><dt className="font-semibold text-slate-500">Category</dt><dd className="break-words">{activeSample.category || '—'}</dd></div>
              <div><dt className="font-semibold text-slate-500">Date</dt><dd className="break-words">{activeSample.date || '—'}</dd></div>
              <div><dt className="font-semibold text-slate-500">Source</dt><dd className="break-words">{activeSample.source || '—'}</dd></div>
              <div><dt className="font-semibold text-slate-500">Relation</dt><dd className="break-words">{activeSample.relation || '—'}</dd></div>
              <div><dt className="font-semibold text-slate-500">F-Type</dt><dd className="break-words">{activeSample.f_type || '—'}</dd></div>
              <div className="min-w-0"><dt className="font-semibold text-slate-500">Label (raw)</dt><dd className="break-all">{String(activeSample.label ?? '—')} ({activeSample.source_file})</dd></div>
            </dl>
            <p className="mt-2 text-[11px] text-slate-500">
              Note: Only Headline and Content are sent to the prediction API. Metadata fields and Ground Truth are displayed solely for verification and never enter the classifier.
            </p>
          </div>
        )}
      </section>

      {error && <div className="mt-4"><ErrorBanner title={t('analyzer.failed')} message={error} /></div>}

      <form onSubmit={handleSubmit} className="card relative mt-6 space-y-6 overflow-hidden p-6 animate-fade-up sm:p-8">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-500" aria-hidden="true" />
        <div>
          <label htmlFor="headline" className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"><Icon name="doc" className="h-4 w-4" /></span>
            {t('analyzer.headline')} <span className="font-normal text-slate-500">{t('analyzer.headlineOptional')}</span>
          </label>
          <input
            id="headline" type="text" value={headline} maxLength={MAX_HEADLINE}
            onChange={(e) => { setHeadline(e.target.value); if (activeSample) setSampleEdited(true) }}
            placeholder="যেমন: ঢাকায় আজ বৃষ্টি হয়েছে"
            className="input-field"
          />
          <p className="mt-1.5 text-right"><span className="chip bg-slate-100 text-slate-600">{headline.length}/{MAX_HEADLINE}</span></p>
        </div>

        <div>
          <label htmlFor="content" className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600"><Icon name="search" className="h-4 w-4" /></span>
            {t('analyzer.content')}
          </label>
          <textarea
            id="content" rows={10} value={content}
            onChange={(e) => { setContent(e.target.value.slice(0, MAX_CONTENT)); if (activeSample) setSampleEdited(true) }}
            placeholder="এখানে পুরো সংবাদটি লিখুন বা পেস্ট করুন…"
            className="input-field leading-relaxed"
          />
          <p className="mt-1.5 text-right">
            <span className={`chip ${content.length > MAX_CONTENT ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
              {content.length.toLocaleString()}/{MAX_CONTENT.toLocaleString()}
            </span>
          </p>
        </div>

        {fieldError && <p className="flex items-center gap-2 text-sm font-medium text-red-700" role="alert"><Icon name="alert" className="h-4 w-4" />{fieldError}</p>}

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          <button
            type="submit" disabled={loading || !modelReady}
            className="btn-primary px-7 py-3.5"
          >
            {loading ? (
              <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />{t('analyzer.analyzing')}</>
            ) : (
              <><Icon name="search" className="h-4 w-4" /> {t('analyzer.analyze')}</>
            )}
          </button>
          <button
            type="button" onClick={handleClear}
            className="btn-ghost"
          >
            {t('analyzer.clear')}
          </button>
          {!modelReady && health && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-amber-800"><Icon name="alert" className="h-4 w-4" />{t('analyzer.disabled')}</p>
          )}
        </div>
      </form>
    </div>
  )
}
