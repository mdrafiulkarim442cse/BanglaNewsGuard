import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { api, DISCLAIMER } from '../api/client'
import HighlightedBanglaText, { XaiHighlightLegend } from '../components/HighlightedBanglaText'
import { ErrorBanner, ExplanationCard, LoadingSpinner, PageHeader, RelationCard, ResultCard, UncertaintyBanner } from '../components/ui'
import { useLang } from '../i18nContext'
import { buildOfflineNewsPreview } from '../utils/newsTranslator'

export default function Result() {
  const { id } = useParams()
  const location = useLocation()
  const { t, lang, newsTranslation } = useLang()
  const isBn = lang === 'bn'
  const [result, setResult] = useState(location.state?.result || null)
  const sampleMeta = location.state?.sampleMeta || null
  const [submitted, setSubmitted] = useState(
    location.state?.submitted || (sampleMeta ? { headline: sampleMeta.headline, content: sampleMeta.content } : null),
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
          model: item.model || 'Logistic Regression',
          model_version: item.model_version,
          model_calibration_method: item.model_calibration_method || null,
          prediction_status: item.prediction_status || null,
          prediction_statuses: item.prediction_statuses || null,
          requires_verification: item.requires_verification ?? true,
          disclaimer: item.disclaimer || DISCLAIMER,
          created_at: item.created_at,
          relation: item.relation || null,
          relation_model: item.relation_model || null,
          relation_model_version: item.relation_model_version || null,
          relation_model_prediction: item.relation_model_prediction || null,
          lexical_overlap_score: item.lexical_overlap_score ?? null,
          possible_mismatch_warning: item.possible_mismatch_warning || null,
          explanation_fake_real: item.explanation_fake_real || null,
          explanation_relation: item.explanation_relation || null,
          explanation_summary_en: item.explanation_summary_en || null,
          explanation_summary_bn: item.explanation_summary_bn || null,
          uncertainty: item.uncertainty || null,
          uncertainty_warning: item.uncertainty_warning || item.uncertainty || null,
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
        <ErrorBanner title={t('result.notFoundTitle')} message={error || t('result.notFoundMsg')} />
        <p className="mt-4"><Link to="/analyze" className="font-semibold text-[#167C83] hover:underline dark:text-[#42C8D3]">{t('result.analyzeNew')}</Link></p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader title={t('result.title')} subtitle={result.created_at ? `${t('result.analyzedAt')} ${new Date(result.created_at).toLocaleString()}` : undefined} />

      <UncertaintyBanner uncertainty={result.uncertainty_warning || result.uncertainty} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.85fr)]">
        {/* Primary Analytical Results & XAI Column */}
        <div className="space-y-6">
          <ResultCard result={result} modelName={result.model} />

          {sampleMeta && (
            <section
              data-testid="result-ground-truth-card"
              className="card bg-[#F5F7FB] p-6 animate-fade-up dark:bg-[#142238]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#172B43] dark:text-[#EDF3FA]">
                  {t('result.groundTruthTitle')}
                </h2>
                <span className="chip border border-[#DFE6EF] bg-white text-[#172B43] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#EDF3FA]">
                  {t('analyzer.datasetSource')}:{' '}
                  {isBn
                    ? (sampleMeta.dataset_type === 'fake' ? t('analyzer.fakeDatasetSource') : t('analyzer.realDatasetSource'))
                    : sampleMeta.dataset_source}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span
                  className={`chip font-bold ${
                    sampleMeta.dataset_type === 'fake'
                      ? 'border border-[#B84F55]/30 bg-[#FDECEC] text-[#7F1D1D] dark:border-[#F07178]/35 dark:bg-[#F07178]/20 dark:text-[#F07178]'
                      : 'border border-[#25866E]/30 bg-[#EBF7F4] text-[#145344] dark:border-[#34C79B]/35 dark:bg-[#34C79B]/20 dark:text-[#34C79B]'
                  }`}
                >
                  {t('analyzer.groundTruth')}:{' '}
                  {isBn
                    ? (sampleMeta.dataset_type === 'fake' ? t('analyzer.labelFake') : t('analyzer.labelReal'))
                    : sampleMeta.ground_truth_label}
                </span>
                <span className="chip border border-[#167C83]/25 bg-[#EAF7F8] text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                  {t('result.modelPredictionLabel')} {result.prediction === 'fake_like' ? t('result.fakeLikeBadge') : t('result.realLikeBadge')}
                </span>
                <span className="chip border border-[#DFE6EF] bg-white text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
                  {t('result.datasetRelationLabel')} {sampleMeta.relation || '—'} · {t('analyzer.metaFType')}: {sampleMeta.f_type || '—'}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-[#63748A] dark:text-[#A4B3C5] sm:grid-cols-4">
                <div><dt className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{t('analyzer.metaArticleId')}</dt><dd>{String(sampleMeta.article_id ?? '—')}</dd></div>
                <div><dt className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{t('analyzer.metaDomain')}</dt><dd>{sampleMeta.domain || '—'}</dd></div>
                <div><dt className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{t('analyzer.metaCategory')}</dt><dd>{sampleMeta.category || '—'}</dd></div>
                <div><dt className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{t('analyzer.metaDate')}</dt><dd>{sampleMeta.date || '—'}</dd></div>
              </dl>
              <p
                data-testid="in-corpus-sample-note"
                className="mt-3 rounded-xl border border-[#DFE6EF] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]"
              >
                <strong className="text-[#172B43] dark:text-[#EDF3FA]">{t('result.inCorpusTitle')}</strong>{' '}
                {t('result.inCorpusBody')}
              </p>
            </section>
          )}

          <RelationCard relation={result.relation} mismatchWarning={result.possible_mismatch_warning} />

          {(result.explanation_summary_bn || result.explanation_summary_en) && (
            <section className="card border-[#167C83]/30 bg-[#EAF7F8]/45 p-6 animate-fade-up dark:border-[#42C8D3]/30 dark:bg-[#142238]" data-testid="explanation-summary-card">
              <h2 className="font-display text-base font-bold text-[#172B43] dark:text-[#EDF3FA]">
                {t('result.plainSummaryTitle')}
              </h2>
              <p className="mt-2 font-bengali text-sm leading-relaxed text-[#172B43] dark:text-[#EDF3FA]">
                {isBn
                  ? (result.explanation_summary_bn || result.explanation_summary_en)
                  : (result.explanation_summary_en || result.explanation_summary_bn)}
              </p>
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
              <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('result.explanation')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
                {t('result.xaiLegacyNote')}
              </p>
            </section>
          )}
        </div>

        {/* Right Context Sidebar: Submitted Article + Honest Limitations */}
        <aside className="space-y-6">
          <section className="card p-6" data-testid="submitted-record-card">
            <p className="eyebrow">{t('result.submittedEyebrow')}</p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('result.submitted')}</h2>
            {Boolean(result.explanation_fake_real?.top_features?.length) && (submitted?.headline || submitted?.content) && (
              <>
                <XaiHighlightLegend />
                <p className="mt-2 text-xs leading-relaxed text-[#63748A] dark:text-[#8EA0B5]">
                  {t('result.xaiInlineNote')}
                </p>
              </>
            )}
            {submitted?.headline && (
              <HighlightedBanglaText
                text={submitted.headline}
                features={result.explanation_fake_real?.top_features}
                scope="headline"
                as="p"
                className="mt-3 font-bengali text-lg font-semibold leading-snug text-[#172B43] dark:text-[#EDF3FA]"
              />
            )}
            {submitted?.content && (
              <div className="mt-2 max-h-96 overflow-y-auto rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-3.5 dark:border-[#2A3C53] dark:bg-[#0B1422]">
                <HighlightedBanglaText
                  text={submitted.content}
                  features={result.explanation_fake_real?.top_features}
                  scope="content"
                  showFallback
                  className="whitespace-pre-wrap font-bengali text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]"
                />
              </div>
            )}
            {!submitted && (
              <p className="mt-3 text-sm text-[#63748A] dark:text-[#8EA0B5]">
                {t('result.submittedMissing')}
              </p>
            )}
            {newsTranslation !== 'never' && (submitted?.headline || submitted?.content) && (
              <div
                data-testid="result-news-translation-preview"
                className="mt-4 space-y-2 rounded-xl border border-[#167C83]/25 bg-[#EAF7F8]/40 p-3.5 text-xs dark:border-[#42C8D3]/30 dark:bg-[#0B1422]"
              >
                <p className="font-display font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('result.newsPreviewTitle')}</p>
                <p className="text-[#63748A] dark:text-[#A4B3C5]">{t('result.newsPreviewSub')}</p>
                {submitted?.headline && (
                  <p className="font-bengali font-semibold text-[#172B43] dark:text-[#EDF3FA]">
                    {buildOfflineNewsPreview(submitted.headline, newsTranslation)}
                  </p>
                )}
                {submitted?.content && (
                  <p className="max-h-48 overflow-y-auto whitespace-pre-wrap font-bengali text-[#63748A] dark:text-[#A4B3C5]">
                    {buildOfflineNewsPreview(submitted.content, newsTranslation)}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="card p-6">
            <p className="eyebrow">{t('result.limitationsEyebrow')}</p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('result.limitations')}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
              <li>{t('result.limit1')}</li>
              <li>{t('result.limit2')}</li>
              <li>{t('result.limit3')}</li>
              <li>
                {t('result.limit4Pre')}{' '}
                <Link to="/methodology" className="font-semibold text-[#167C83] hover:underline dark:text-[#42C8D3]">{t('result.limit4Link')}</Link>
                {t('result.limit4Post')}
              </li>
            </ul>
          </section>

          <div className="flex flex-wrap gap-3">
            <Link to="/analyze" className="btn-primary flex-1 justify-center">{t('result.analyzeAnother')}</Link>
            <Link to="/history" className="btn-ghost flex-1 justify-center">{t('result.viewHistory')}</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
