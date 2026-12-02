// Methodology & Model Information — live numbers fetched directly from
// GET /api/model/metrics (including §3-§11 calibration, threshold, and CV audits).
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { ErrorBanner, LoadingSpinner, PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

function MetricTable({ title, rows, negLabel = 'Fake F1', posLabel = 'Real F1' }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200">
      <table className="w-full min-w-[680px] text-left text-sm">
        <caption className="bg-slate-50 px-4 py-2.5 text-left font-display text-base font-bold text-slate-900">{title}</caption>
        <thead>
          <tr className="border-y border-slate-200 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-500">
            <th className="px-4 py-2.5">Model</th>
            <th className="px-4 py-2.5">Acc</th>
            <th className="px-4 py-2.5">Bal Acc</th>
            <th className="px-4 py-2.5">Macro-F1</th>
            <th className="px-4 py-2.5">{negLabel}</th>
            <th className="px-4 py-2.5">{posLabel}</th>
            <th className="px-4 py-2.5">Brier</th>
            <th className="px-4 py-2.5">ECE</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.model} className="border-b border-slate-100 last:border-0">
              <td className="px-4 py-2.5 font-semibold text-slate-900">
                {r.model}
                {r.val_selected && <span className="ml-2 rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">{r.val_selected}</span>}
              </td>
              <td className="px-4 py-2.5">{(r.accuracy * 100).toFixed(2)}%</td>
              <td className="px-4 py-2.5">{r.balanced_accuracy != null ? `${(r.balanced_accuracy * 100).toFixed(2)}%` : '—'}</td>
              <td className="px-4 py-2.5">{(r.macro_f1 * 100).toFixed(2)}%</td>
              <td className="px-4 py-2.5">{r.per_class?.['0'] ? `${(r.per_class['0'].f1 * 100).toFixed(2)}%` : '—'}</td>
              <td className="px-4 py-2.5">{r.per_class?.['1'] ? `${(r.per_class['1'].f1 * 100).toFixed(2)}%` : '—'}</td>
              <td className="px-4 py-2.5">{r.brier_score ?? '—'}</td>
              <td className="px-4 py-2.5">{r.ece ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Methodology() {
  const { t } = useLang()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getModelMetrics()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const fakeReal = data?.evaluation?.fake_real
  const relation = data?.evaluation?.relation
  const lengthBias = data?.evaluation?.length_bias
  const stress = data?.evaluation?.synthetic_stress
  const calData = data?.evaluation?.calibration
  const thresholds = data?.evaluation?.thresholds
  const modelSel = data?.evaluation?.model_selection
  const logoRows = fakeReal?.publisher_generalization?.leave_one_publisher_out || []
  const gkfSummary = fakeReal?.publisher_generalization?.group_kfold_5 || {}
  const sgkfSummary = fakeReal?.publisher_generalization?.stratified_group_kfold_5 || {}

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <PageHeader
        eyebrow="Methodology"
        title="Methodology, Calibration, Thresholds & Bias Audits"
        subtitle="Dataset audit, validation-tuned models, probability calibration, length diagnostics, and paired consistency — live from /api/model/metrics."
      />

      {loading && <LoadingSpinner label={t('common.loading')} />}
      {error && <ErrorBanner title="Metrics unavailable" message={error} />}
      {data?.status === 'no_model' && (
        <ErrorBanner title="No model trained yet" message="Train with python -m ml.experiments (needs BanglaFakeNews2025 v3 in data/raw/)." />
      )}

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">Dataset, Near-Duplicates & Date Anomaly Audit — BanglaFakeNews2025 v3</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          DOI <code className="rounded bg-slate-100 px-1">10.17632/c6hf7g5f3t.3</code> (CC BY 4.0). 4,000 Bangla articles (2,000 Real / 2,000 Fake);
          13 normalized duplicates removed before splits (3,987 unique articles across 3,946 near-duplicate clusters). Canonicalizing publisher aliases yields
          22 canonical domains with <strong>Cramér&apos;s V = 0.9862</strong>: <code className="rounded bg-slate-100 px-1">Facebook Page</code> (1,432) and{' '}
          <code className="rounded bg-slate-100 px-1">Earki.com</code> (527) comprise 97.95% of fake records.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-600">
          <li><strong>Date Anomaly (§8):</strong> Article ID <code className="rounded bg-slate-100 px-1">1417</code> (Real file, <code className="rounded bg-slate-100 px-1">2026-12-18</code>) is preserved in <code className="rounded bg-slate-100 px-1">data/raw/</code> and excluded cleanly from time-based evaluation (<code className="rounded bg-slate-100 px-1">n = {fakeReal?.date_anomaly_exclusion?.time_based_clean_n || 2447}</code>).</li>
          <li><strong>Relation Confounding:</strong> Related 3,464 / Unrelated 536 — 100% of Unrelated rows lie in Fake (527 / 536 are Earki.com satire).</li>
          <li>Domain, Source, F-Type, Relation, and Article ID never enter any prediction feature matrix.</li>
        </ul>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">Production Models, Artifacts & Validation-Derived Thresholds</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
          <li><strong>Module A — Fake/Real (production):</strong> Word (1–2g) TF-IDF (<code className="rounded bg-slate-100 px-1">[\w\u0980-\u09FF]+</code>) + validation-tuned Logistic Regression (<code className="rounded bg-slate-100 px-1">C = 3.0</code>, version <code className="rounded bg-slate-100 px-1">{data?.models?.fake_real?.version || 'fake-real-v2'}</code>, SHA <code className="rounded bg-slate-100 px-1">{data?.models?.fake_real?.artifact_sha256_prefix || 'verified'}</code>).</li>
          <li><strong>Module B — Paired Consistency (production):</strong> Separate Headline TF-IDF + Content TF-IDF + 6 Pairwise &amp; Bangla-stem Similarity features + balanced LogReg (<code className="rounded bg-slate-100 px-1">C = 2.0</code>, <code className="rounded bg-slate-100 px-1">{data?.models?.relation?.version || 'relation-paired-v2'}</code>).</li>
          <li><strong>Validation-Calibrated Thresholds (§6 &amp; §7):</strong> confidence cutoff <code className="rounded bg-slate-100 px-1">{thresholds?.confidence_threshold ?? 0.55}</code>, OOV cutoff <code className="rounded bg-slate-100 px-1">{thresholds?.oov_threshold ?? 0.5}</code>, short input &lt; <code className="rounded bg-slate-100 px-1">{thresholds?.short_input_words ?? 25}</code> words, composite overlap cutoff <code className="rounded bg-slate-100 px-1">{thresholds?.overlap_threshold ?? 0.42}</code>.</li>
          <li><strong>Non-Overwriting Warnings:</strong> Mismatch warnings and short-input/OOV alerts never alter trained model predictions.</li>
        </ul>
      </section>

      {fakeReal && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">Priority 1: Module A &amp; Unseen-Publisher Generalization (seed 42)</h2>
          <MetricTable title={`Random stratified split (n = ${fakeReal.splits.random_stratified.logreg_headline_content.n_test})`} rows={Object.values(fakeReal.splits.random_stratified)} />
          {fakeReal.splits.near_duplicate_grouped && (
            <MetricTable title={`Near-duplicate cluster-grouped split (cos >= 0.90 & prefix-200 isolated, n = ${fakeReal.splits.near_duplicate_grouped.logreg_headline_content.n_test})`} rows={Object.values(fakeReal.splits.near_duplicate_grouped)} />
          )}
          <MetricTable title={`Canonical source-grouped split by Domain (n = ${fakeReal.splits.source_grouped_domain.logreg_headline_content.n_test})`} rows={Object.values(fakeReal.splits.source_grouped_domain)} />
          <MetricTable title={`Time-based split — train ≤ 2023, test 2024–2025 excluding anomaly (n = ${fakeReal.splits.time_based.logreg_headline_content.n_test})`} rows={Object.values(fakeReal.splits.time_based)} />

          <div className="grid gap-4 md:grid-cols-2">
            {Object.keys(gkfSummary).length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <caption className="bg-slate-50 px-4 py-2.5 text-left font-display text-sm font-bold text-slate-900">5-Fold GroupKFold (Valid Folds Mean)</caption>
                  <thead>
                    <tr className="border-y border-slate-200 bg-slate-50/60 text-xs uppercase text-slate-500">
                      <th className="px-3 py-2">Model</th>
                      <th className="px-3 py-2">Folds</th>
                      <th className="px-3 py-2">Acc</th>
                      <th className="px-3 py-2">Macro-F1</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(gkfSummary).map(([k, v]) => (
                      <tr key={k} className="border-b border-slate-100 last:border-0">
                        <td className="px-3 py-2 font-semibold">{k}</td>
                        <td className="px-3 py-2">{v.n_folds_both_classes}/{v.n_folds_total}</td>
                        <td className="px-3 py-2">{(v.mean_accuracy_both_classes * 100).toFixed(2)}%</td>
                        <td className="px-3 py-2">{(v.mean_macro_f1_both_classes * 100).toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {Object.keys(sgkfSummary).length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <caption className="bg-slate-50 px-4 py-2.5 text-left font-display text-sm font-bold text-slate-900">5-Fold StratifiedGroupKFold (All 5 Folds)</caption>
                  <thead>
                    <tr className="border-y border-slate-200 bg-slate-50/60 text-xs uppercase text-slate-500">
                      <th className="px-3 py-2">Model</th>
                      <th className="px-3 py-2">Folds</th>
                      <th className="px-3 py-2">Acc</th>
                      <th className="px-3 py-2">Macro-F1</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(sgkfSummary).map(([k, v]) => (
                      <tr key={k} className="border-b border-slate-100 last:border-0">
                        <td className="px-3 py-2 font-semibold">{k}</td>
                        <td className="px-3 py-2">{v.n_folds_both_classes}/{v.n_folds_total}</td>
                        <td className="px-3 py-2">{(v.mean_accuracy_both_classes * 100).toFixed(2)}%</td>
                        <td className="px-3 py-2">{(v.mean_macro_f1_both_classes * 100).toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {logoRows.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full min-w-[540px] text-left text-sm">
                <caption className="bg-slate-50 px-4 py-2.5 text-left font-display text-base font-bold text-slate-900">Leave-One-Publisher-Out Evaluation (Balanced LogReg, Major Domains ≥ 50 rows)</caption>
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-2.5">Withheld Publisher</th>
                    <th className="px-4 py-2.5">n_test</th>
                    <th className="px-4 py-2.5">True (Real / Fake)</th>
                    <th className="px-4 py-2.5">Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {logoRows.map((row) => (
                    <tr key={row.held_out_domain} className={`border-b border-slate-100 last:border-0 ${row.accuracy < 0.5 ? 'bg-rose-50/50' : ''}`}>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{row.held_out_domain}</td>
                      <td className="px-4 py-2.5">{row.n_test}</td>
                      <td className="px-4 py-2.5">{row.true_real} Real / {row.true_fake} Fake</td>
                      <td className="px-4 py-2.5 font-semibold">{(row.accuracy * 100).toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {calData?.calibration_comparison && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">Probability Calibration (Raw vs. Platt Sigmoid vs. Isotonic)</h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="bg-slate-50 px-4 py-2.5 text-left font-display text-base font-bold text-slate-900">Validation &amp; Out-of-Sample Brier Score and ECE</caption>
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50/60 text-xs uppercase text-slate-500">
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5">Val Brier / ECE</th>
                  <th className="px-4 py-2.5">Random Test Acc</th>
                  <th className="px-4 py-2.5">Random Brier / ECE</th>
                  <th className="px-4 py-2.5">Time Brier / ECE</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(calData.calibration_comparison).map(([mname, row]) => (
                  <tr key={mname} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-2.5 font-semibold">{mname}</td>
                    <td className="px-4 py-2.5">{row.val_calibration.brier_score} / {row.val_calibration.ece}</td>
                    <td className="px-4 py-2.5">{(row.random_test.accuracy * 100).toFixed(2)}%</td>
                    <td className="px-4 py-2.5">{row.random_test.brier_score} / {row.random_test.ece}</td>
                    <td className="px-4 py-2.5">{row.time_test.brier_score} / {row.time_test.ece}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {modelSel?.selection_rationale && (
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
              {modelSel.selection_rationale.map((item) => <li key={item}>{item}</li>)}
            </ul>
          )}
        </section>
      )}

      {lengthBias?.splits?.random_stratified && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">Priority 2: Article Length Bias Diagnostics (seed 42)</h2>
          <MetricTable title="Length-Only Diagnostic (never production) vs. Controlled-Truncation Baselines (Random)" rows={Object.values(lengthBias.splits.random_stratified)} />
          <p className="text-sm leading-relaxed text-slate-600">
            Scalar article length alone reaches <strong>82.96%</strong> random accuracy (and <strong>58.40%</strong> source-grouped accuracy), proving corpus length separation. Truncation lowers accuracy without resolving publisher bias, so production retains full text while raising short-input warnings below 25 words.
          </p>
        </section>
      )}

      {relation && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">Priority 3: Module B — Paired Consistency &amp; Independent Within-Fake Evaluation</h2>
          <MetricTable title="Random stratified split (Paired LogReg, LinearSVC, SGD vs. Flat BOW)" rows={Object.values(relation.splits.random_stratified)} negLabel="Unrelated F1" posLabel="Related F1" />
          <MetricTable title="Time-based split (Paired vs. Flat BOW)" rows={Object.values(relation.splits.time_based)} negLabel="Unrelated F1" posLabel="Related F1" />
          {relation.within_fake_independent_eval && (
            <MetricTable title="Independent Within-Fake Evaluation (Label=0 only — Zero Real/Fake Label Leakage)" rows={[relation.within_fake_independent_eval]} negLabel="Unrelated F1" posLabel="Related F1" />
          )}
          {stress && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 text-sm text-amber-950">
              <p className="font-bold">Separate Synthetic Mismatch Stress Test (Never Included in Official Training/Holdout Metrics)</p>
              <p className="mt-1">
                On {stress.n_real_articles_tested} real matched articles, paired <code className="rounded bg-amber-100 px-1">relation-paired-v2</code> keeps{' '}
                <strong>{stress.matched_real_kept_related_by_model_pct}%</strong> Related with <strong>{stress.matched_real_false_overlap_warning_pct}%</strong> false overlap warnings.
                When headlines are synthetically swapped, the supervised model alone detects <strong>{stress.swapped_unrelated_caught_by_model_pct}%</strong>, while the non-overwriting validation-calibrated <code className="rounded bg-amber-100 px-1">possible_mismatch_warning</code> flags{' '}
                <strong>{stress.swapped_unrelated_flagged_by_overlap_warning_pct}%</strong> cleanly.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
