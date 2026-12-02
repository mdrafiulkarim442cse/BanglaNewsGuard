import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { ErrorBanner, Icon, ModelStatusBanner, PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

const MAX_HEADLINE = 500
const MAX_CONTENT = 20000

const SAMPLE_HEADLINE = 'ঢাকায় আজ ভারী বৃষ্টির সম্ভাবনা, আবহাওয়া অধিদপ্তরের সতর্কতা'
const SAMPLE_CONTENT =
  'ঢাকা, ১ ডিসেম্বর — আবহাওয়া অধিদপ্তর জানিয়েছে, আজ ঢাকা ও আশপাশের এলাকায় ভারী বৃষ্টি হতে পারে। সকাল থেকে আকাশ মেঘলা রয়েছে এবং বাতাসের গতিবেগ ঘণ্টায় ৪০ কিলোমিটার পর্যন্ত পৌঁছাতে পারে। নগরবাসীকে প্রয়োজন ছাড়া বাইরে না বের হওয়ার পরামর্শ দেওয়া হয়েছে।'

export default function Analyzer() {
  const navigate = useNavigate()
  const { t } = useLang()
  const [headline, setHeadline] = useState('')
  const [content, setContent] = useState('')
  const [health, setHealth] = useState(null)
  const [healthError, setHealthError] = useState('')
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.getHealth().then(setHealth).catch((e) => setHealthError(e.message))
  }, [])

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
      navigate(`/result/${result.id}`, { state: { result } })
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

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow={t('nav.analyzer')}
        title={t('analyzer.title')}
        subtitle={t('analyzer.sub')}
        action={
          <button
            type="button"
            onClick={() => { setHeadline(SAMPLE_HEADLINE); setContent(SAMPLE_CONTENT); setFieldError(''); setError('') }}
            className="btn-ghost"
          >
            <Icon name="sparkles" className="h-4 w-4 text-indigo-600" /> {t('analyzer.sample')}
          </button>
        }
      />
      <ModelStatusBanner health={health} error={healthError} />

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
            onChange={(e) => setHeadline(e.target.value)}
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
            id="content" rows={10} value={content} maxLength={MAX_CONTENT}
            onChange={(e) => setContent(e.target.value)}
            placeholder="এখানে পুরো সংবাদটি লিখুন বা পেস্ট করুন…"
            className="input-field leading-relaxed"
          />
          <p className="mt-1.5 text-right"><span className="chip bg-slate-100 text-slate-600">{content.length.toLocaleString()}/{MAX_CONTENT.toLocaleString()}</span></p>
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
            type="button" onClick={() => { setHeadline(''); setContent(''); setFieldError(''); setError('') }}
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
