import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { api, DISCLAIMER } from '../api/client'
import { ErrorBanner, ExplanationCard, LoadingSpinner, PageHeader, RelationCard, ResultCard, UncertaintyBanner } from '../components/ui'
import { useLang } from '../i18nContext'

export default function Result() {
  const { id } = useParams()
  const location = useLocation()
  const { t } = useLang()
  const [result, setResult] = useState(location.state?.result || null)
  const sampleMeta = location.state?.sampleMeta || null
  const [submitted, setSubmitted] = useState(
    sampleMeta ? { headline: sampleMeta.headline, content: sampleMeta.content } : null,
  )
  const [loading, setLoading] = useState(!result)
  const [error, setError] = useState('')

  useEffect(() => {
    if (result) return
    let cancelled = false
    api.getHistoryItem(id)
      .then((item) => {
        if (cancelled) return
        setSubmitted({ headline: item.headline, content: item.content })
        setResult({
          id: item.id,
          prediction: item.prediction,
          display_label: item.display_label,
          model_score: item.model_score,
          probabilities: item.probabilities,
          model: 'Logistic Regression',
          model_version: item.model_version,
          requires_verification: true,
          disclaimer: DISCLAIMER,
          created_at: item.created_at,
          relation: item.relation || null,
          explanation_fake_real: null,
          explanation_relation: null,
          uncertainty: null,
        })
        setLoading(false)
      })
      .catch((e) => { if (!cancelled) { setError(e.message); setLoading(false) } })
    return () => { cancelled = true }
  }, [id, result])

  if (loading) return <LoadingSpinner label={t('common.loading')} />
  if (error || !result) {
    return (
      <div>
        <PageHeader title={t('result.title')} />
        <ErrorBanner title="Result not found" message={error || 'No result is available for this record.'} />
        <p className="mt-4"><Link to="/analyze" className="font-semibold text-indigo-600 hover:text-indigo-800">Analyze new news →</Link></p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title={t('result.title')} subtitle={result.created_at ? `Analyzed ${new Date(result.created_at).toLocaleString()}` : undefined} />

      <UncertaintyBanner uncertainty={result.uncertainty_warning || result.uncertainty} />

      <ResultCard result={result} modelName={result.model} />

      {sampleMeta && (
        <section
          data-testid="result-ground-truth-card"
          className="card border border-slate-200 bg-slate-50/70 p-6 animate-fade-up"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              Dataset Sample Ground Truth (Separate From Model Prediction)
            </h2>
            <span className="chip border border-slate-200 bg-white text-slate-700">
              Dataset Source: {sampleMeta.dataset_source}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span
              className={`chip font-bold ${
                sampleMeta.dataset_type === 'fake'
                  ? 'border border-rose-300 bg-rose-100 text-rose-900'
                  : 'border border-emerald-300 bg-emerald-100 text-emerald-900'
              }`}
            >
              Ground Truth: {sampleMeta.ground_truth_label}
            </span>
            <span className="chip bg-indigo-50 text-indigo-800">
              Model Prediction: {result.prediction === 'fake_like' ? 'Fake-like' : 'Real-like'}
            </span>
            <span className="chip bg-slate-100 text-slate-700">
              Dataset Relation: {sampleMeta.relation || '—'} · F-Type: {sampleMeta.f_type || '—'}
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-600 sm:grid-cols-4">
            <div><dt className="font-semibold text-slate-500">Article ID</dt><dd>{String(sampleMeta.article_id ?? '—')}</dd></div>
            <div><dt className="font-semibold text-slate-500">Domain</dt><dd>{sampleMeta.domain || '—'}</dd></div>
            <div><dt className="font-semibold text-slate-500">Category</dt><dd>{sampleMeta.category || '—'}</dd></div>
            <div><dt className="font-semibold text-slate-500">Date</dt><dd>{sampleMeta.date || '—'}</dd></div>
          </dl>
          <p
            data-testid="in-corpus-sample-note"
            className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-600"
          >
            <strong>In-Corpus Sample Reminder:</strong> এই নমুনাটি মূল <code className="rounded bg-slate-100 px-1">BanglaFakeNews2025 v3</code> ডেটাসেট থেকে লোড করা হয়েছে (যার ৩,৯৮৭টি লেখার ওপর প্রোডাকশন মডেল ফিট করা); তাই এখানে ৯৯%+ স্কোর দেখা যাওয়া স্বাভাবিক। প্রকৃত অদেখা মূল্যায়নের জন্য নিজস্ব বা নতুন কোনো বাংলা সংবাদ লিখে পরীক্ষা করুন।
          </p>
        </section>
      )}

      <RelationCard relation={result.relation} mismatchWarning={result.possible_mismatch_warning} />

      {(result.explanation_summary_bn || result.explanation_summary_en) && (
        <section className="card border border-indigo-100 bg-indigo-50/40 p-6 animate-fade-up" data-testid="explanation-summary-card">
          <h2 className="font-display text-base font-bold text-slate-900">
            Plain-Language Explanation — কেন এই ফলাফল এসেছে?
          </h2>
          {result.explanation_summary_bn && (
            <p className="mt-2 text-sm leading-relaxed text-slate-800">{result.explanation_summary_bn}</p>
          )}
          {result.explanation_summary_en && (
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{result.explanation_summary_en}</p>
          )}
        </section>
      )}

      <ExplanationCard
        title={`${t('result.explanation')} — ${t('result.fakeReal')}`}
        explanation={result.explanation_fake_real}
        note={t('result.explanationNote')}
      />
      <ExplanationCard
        title={`${t('result.explanation')} — ${t('result.relation')}`}
        explanation={result.explanation_relation}
        note={t('result.explanationNote')}
      />
      {!result.explanation_fake_real?.top_features?.length && (
        <section className="card p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">{t('result.explanation')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Word-level explanations are available for fresh analyses. This record was loaded from
            History, where explanations are not stored — analyze the news again to see them.
          </p>
        </section>
      )}

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">{t('result.submitted')}</h2>
        {submitted?.headline && <p className="mt-3 text-lg font-semibold">{submitted.headline}</p>}
        {submitted?.content && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{submitted.content}</p>}
        {!submitted && (
          <p className="mt-3 text-sm text-slate-500">
            The submitted text is stored with this record in History. Open it from the History page to review the full text.
          </p>
        )}
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">{t('result.limitations')}</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
          <li>Random-split accuracy (95.1%–95.9%) measures same-publisher performance only. Under unseen-publisher splits, accuracy collapses to 29.17% on canonical GroupShuffleSplit, 50.51% pooled OOF (Macro-F1 35.85%) on nested 5-fold StratifiedGroupKFold, and 50.01% pooled OOF on 22-domain LOGO — never treat the score as universal fact checking.</li>
          <li>The headline–content model was trained on labels that correlate with Fake/Real (all 536 Unrelated rows sit in fake articles, 98.32% from Earki.com satire). Check the 3-way relation triage and matched/missing key terms above carefully.</li>
          <li>Real articles in the training data are much longer than fake ones (median 250 vs 53 words), so length-like patterns partly drive linear models.</li>
          <li>See the full methodology and upgraded error analysis on the <Link to="/methodology" className="font-semibold text-indigo-600 hover:text-indigo-800">Methodology page</Link>.</li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link to="/analyze" className="btn-primary">{t('result.analyzeAnother')}</Link>
        <Link to="/history" className="btn-ghost">{t('result.viewHistory')}</Link>
      </div>
    </div>
  )
}
