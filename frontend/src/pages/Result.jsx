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
  const [submitted, setSubmitted] = useState(null)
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

      <RelationCard relation={result.relation} mismatchWarning={result.possible_mismatch_warning} />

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
          <li>Random-split accuracy (95.1%) measures same-publisher performance only. On canonical unseen publishers (GroupShuffleSplit) the model falls to ~29.2% (Macro-F1 22.9%; 5-fold StratifiedGroupKFold mean 69.4%–70.7%) — do not treat the score as general fake-news ability.</li>
          <li>The headline–content model was trained on labels that correlate with Fake/Real (all Unrelated headlines are in fake articles, 98.3% from Earki.com satire).</li>
          <li>Real articles in the training data are much longer than fake ones (median 250 vs 53 words), so length-like patterns partly drive the model.</li>
          <li>See the full methodology and numbers on the <Link to="/methodology" className="font-semibold text-indigo-600 hover:text-indigo-800">Methodology page</Link>.</li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link to="/analyze" className="btn-primary">{t('result.analyzeAnother')}</Link>
        <Link to="/history" className="btn-ghost">{t('result.viewHistory')}</Link>
      </div>
    </div>
  )
}
