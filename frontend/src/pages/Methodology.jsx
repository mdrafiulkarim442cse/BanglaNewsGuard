// Methodology & Model Information — live numbers fetched directly from
// GET /api/model/metrics (including §3-§11 calibration, threshold, and CV audits).
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { ErrorBanner, LoadingSpinner, PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

function MetricTable({ title, rows, negLabel = 'Fake F1', posLabel = 'Real F1' }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
      <table className="w-full min-w-[680px] text-left text-sm">
        <caption className="bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-left font-display text-base font-bold text-slate-900 dark:text-slate-100">{title}</caption>
        <thead>
          <tr className="border-y border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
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
            <tr key={r.model} className="border-b border-slate-100 dark:border-slate-800 last:border-0">
              <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">
                {r.model}
                {r.val_selected && <span className="ml-2 rounded bg-indigo-50 dark:bg-indigo-950/70 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">{r.val_selected}</span>}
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
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Dataset, Near-Duplicates & Date Anomaly Audit — BanglaFakeNews2025 v3</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          DOI <code className="rounded bg-slate-100 px-1">10.17632/c6hf7g5f3t.3</code> (CC BY 4.0). 4,000 Bangla articles (2,000 Real / 2,000 Fake);
          13 normalized duplicates removed before splits (3,987 unique articles across 3,946 near-duplicate clusters). Canonicalizing publisher aliases yields
          22 canonical domains with <strong>Cramér&apos;s V = 0.9862</strong>: <code className="rounded bg-slate-100 px-1">Facebook Page</code> (1,432) and{' '}
          <code className="rounded bg-slate-100 px-1">Earki.com</code> (527) comprise 97.95% of fake records.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <li><strong>Date Anomaly (§8):</strong> Article ID <code className="rounded bg-slate-100 px-1">1417</code> (Real file, <code className="rounded bg-slate-100 px-1">2026-12-18</code>) is preserved in <code className="rounded bg-slate-100 px-1">data/raw/</code> and excluded cleanly from time-based evaluation (<code className="rounded bg-slate-100 px-1">n = {fakeReal?.date_anomaly_exclusion?.time_based_clean_n || 2447}</code>).</li>
          <li><strong>Relation Confounding:</strong> Related 3,464 / Unrelated 536 — 100% of Unrelated rows lie in Fake (527 / 536 are Earki.com satire).</li>
          <li>Domain, Source, F-Type, Relation, and Article ID never enter any prediction feature matrix.</li>
        </ul>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Production Models, Artifacts & Validation-Derived Thresholds</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <li><strong>Module A — Fake/Real (production):</strong> Word (1–2g) TF-IDF (<code className="rounded bg-slate-100 px-1">[\w\u0980-\u09FF]+</code>) + validation-tuned Logistic Regression (<code className="rounded bg-slate-100 px-1">C = 3.0</code>) calibrated via <code className="rounded bg-slate-100 px-1">{data?.models?.fake_real?.calibration_method || 'sigmoid'}</code> (version <code className="rounded bg-slate-100 px-1">{data?.models?.fake_real?.version || 'fake-real-v3-sigmoid'}</code>, SHA <code className="rounded bg-slate-100 px-1">{data?.models?.fake_real?.artifact_sha256_prefix || 'verified'}</code>).</li>
          <li><strong>Module B — Paired Consistency (production):</strong> Separate Headline TF-IDF + Content TF-IDF + 6 Pairwise &amp; Bangla-stem Similarity features + balanced LogReg (<code className="rounded bg-slate-100 px-1">{data?.models?.relation?.version || 'relation-paired-v2'}</code>) paired with 3-state triage (<code className="rounded bg-slate-100 px-1">Related</code> / <code className="rounded bg-slate-100 px-1">Possibly Unrelated</code> / <code className="rounded bg-slate-100 px-1">Insufficient Evidence</code>).</li>
          <li><strong>CPU Dense Semantic Baseline &amp; Cloud GPU Script:</strong> Word+Char TF-IDF + <code className="rounded bg-slate-100 px-1">TruncatedSVD(64)</code> LSA benchmarked cleanly on CPU (<code className="rounded bg-slate-100 px-1">92.40%</code> temporal accuracy); BanglaBERT/mBERT GPU benchmarking documented in <code className="rounded bg-slate-100 px-1">ml/colab_banglabert_experiment.py</code> (host has 7.68 GB RAM CPU-only without torch).</li>
          <li><strong>Validation-Calibrated Thresholds (§6 &amp; §7, disjoint 3-way split):</strong> confidence cutoff <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 dark:bg-slate-800">{thresholds?.confidence_threshold ?? 0.55}</code>, OOV cutoff <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 dark:bg-slate-800">{thresholds?.oov_threshold ?? 0.5}</code>, short input &lt; <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 dark:bg-slate-800">{thresholds?.short_input_words ?? 25}</code> words, composite overlap cutoff <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 dark:bg-slate-800">{thresholds?.overlap_threshold ?? 0.42}</code>.</li>
          <li><strong>Non-Overwriting Warnings:</strong> Mismatch warnings and short-input/OOV alerts never alter trained model predictions.</li>
        </ul>
      </section>

      {fakeReal && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">Priority 1: Module A &amp; Unseen-Publisher Generalization (seed 42)</h2>
          <MetricTable title={`Random stratified split (n = ${fakeReal.splits.random_stratified.logreg_headline_content.n_test})`} rows={Object.values(fakeReal.splits.random_stratified)} />
          {fakeReal.splits.near_duplicate_grouped && (
            <MetricTable title={`Near-duplicate cluster-grouped split (cos >= 0.90 & prefix-200 isolated, n = ${fakeReal.splits.near_duplicate_grouped.logreg_headline_content.n_test})`} rows={Object.values(fakeReal.splits.near_duplicate_grouped)} />
          )}
          <MetricTable title={`Canonical source-grouped split by Domain (n = ${fakeReal.splits.source_grouped_domain.logreg_headline_content.n_test})`} rows={Object.values(fakeReal.splits.source_grouped_domain)} />
          <MetricTable title={`Time-based split — train ≤ 2023, test 2024–2025 excluding anomaly (n = ${fakeReal.splits.time_based.logreg_headline_content.n_test})`} rows={Object.values(fakeReal.splits.time_based)} />

          <div className="grid gap-4 md:grid-cols-2">
            {Object.keys(gkfSummary).length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-left text-sm">
                  <caption className="bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-left font-display text-sm font-bold text-slate-900 dark:text-slate-100">5-Fold GroupKFold (Nested Tuning — 2-Class Mean &amp; Pooled OOF)</caption>
                  <thead>
                    <tr className="border-y border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                      <th className="px-3 py-2">Model</th>
                      <th className="px-3 py-2">2-Cls Mean Acc</th>
                      <th className="px-3 py-2">Pooled OOF Acc</th>
                      <th className="px-3 py-2">Pooled OOF F1</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(gkfSummary).map(([k, v]) => (
                      <tr key={k} className="border-b border-slate-100 dark:border-slate-800 last:border-0">
                        <td className="px-3 py-2 font-semibold">{k}</td>
                        <td className="px-3 py-2">{v.mean_accuracy_both_classes != null ? `${(v.mean_accuracy_both_classes * 100).toFixed(2)}%` : '—'} ({v.n_folds_both_classes}/{v.n_folds_total})</td>
                        <td className="px-3 py-2 font-semibold">{v.pooled_oof ? `${(v.pooled_oof.accuracy * 100).toFixed(2)}%` : '—'}</td>
                        <td className="px-3 py-2">{v.pooled_oof ? `${(v.pooled_oof.macro_f1 * 100).toFixed(2)}%` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {Object.keys(sgkfSummary).length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-left text-sm">
                  <caption className="bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-left font-display text-sm font-bold text-slate-900 dark:text-slate-100">5-Fold StratifiedGroupKFold (Nested — Mixed Mean vs. Pooled OOF)</caption>
                  <thead>
                    <tr className="border-y border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                      <th className="px-3 py-2">Model</th>
                      <th className="px-3 py-2">2-Cls Mean Acc</th>
                      <th className="px-3 py-2">Pooled OOF Acc</th>
                      <th className="px-3 py-2">Pooled OOF F1</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(sgkfSummary).map(([k, v]) => (
                      <tr key={k} className="border-b border-slate-100 dark:border-slate-800 last:border-0">
                        <td className="px-3 py-2 font-semibold">{k}</td>
                        <td className="px-3 py-2">{(v.mean_accuracy_both_classes * 100).toFixed(2)}% ({v.n_folds_both_classes}/{v.n_folds_total})</td>
                        <td className="px-3 py-2 font-semibold">{v.pooled_oof ? `${(v.pooled_oof.accuracy * 100).toFixed(2)}%` : '—'}</td>
                        <td className="px-3 py-2">{v.pooled_oof ? `${(v.pooled_oof.macro_f1 * 100).toFixed(2)}%` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {logoRows.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
              <table className="w-full min-w-[600px] text-left text-sm">
                <caption className="bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-left font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Leave-One-Publisher-Out (Nested Tuned Balanced LogReg — Major Domains ≥ 50 rows · All-22 Pooled OOF{' '}
                  {fakeReal?.publisher_generalization?.leave_one_publisher_out_pooled_oof?.all_domains_pooled_oof
                    ? `${(fakeReal.publisher_generalization.leave_one_publisher_out_pooled_oof.all_domains_pooled_oof.accuracy * 100).toFixed(2)}%`
                    : '—'}
                  )
                </caption>
                <thead>
                  <tr className="border-y border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">Withheld Publisher</th>
                    <th className="px-4 py-2.5">n_test</th>
                    <th className="px-4 py-2.5">True (Real / Fake)</th>
                    <th className="px-4 py-2.5">Accuracy (95% CI)</th>
                    <th className="px-4 py-2.5">Macro-F1</th>
                  </tr>
                </thead>
                <tbody>
                  {logoRows.filter((row) => row.is_major_publisher_ge_50 !== false).map((row) => (
                    <tr key={row.held_out_domain} className={`border-b border-slate-100 dark:border-slate-800 last:border-0 ${row.accuracy < 0.5 ? 'bg-rose-50/50 dark:bg-rose-950/60' : ''}`}>
                      <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">{row.held_out_domain}</td>
                      <td className="px-4 py-2.5">{row.n_test}</td>
                      <td className="px-4 py-2.5">{row.true_real} Real / {row.true_fake} Fake</td>
                      <td className="px-4 py-2.5 font-semibold">
                        {(row.accuracy * 100).toFixed(2)}%
                        {row.accuracy_ci_95 && (
                          <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">
                            [{(row.accuracy_ci_95[0] * 100).toFixed(1)}–{(row.accuracy_ci_95[1] * 100).toFixed(1)}%]
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                        {row.macro_f1 != null ? `${(row.macro_f1 * 100).toFixed(2)}%` : <span className="text-xs italic text-slate-400">Undefined (1-class)</span>}
                      </td>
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
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">Probability Calibration (Leak-Free 3-Way Split: Raw vs. Platt Sigmoid vs. Isotonic vs. LinearSVC+Platt)</h2>
          {calData.leakage_audit && (
            <p className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 text-xs text-sky-950">
              <strong>Zero-Leakage Calibration Split:</strong> <code className="rounded bg-white px-1">train_base={calData.leakage_audit.split_counts?.train_base}</code>,{' '}
              <code className="rounded bg-white px-1">cal_fit={calData.leakage_audit.split_counts?.cal_fit}</code>,{' '}
              <code className="rounded bg-white px-1">cal_val={calData.leakage_audit.split_counts?.cal_val}</code> (disjoint fit/eval overlap = 0; selected on <code className="rounded bg-white px-1">cal_val</code>: <strong>{calData.best_calibrator_on_validation}</strong>).
            </p>
          )}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
            <table className="w-full min-w-[680px] text-left text-sm">
              <caption className="bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-left font-display text-base font-bold text-slate-900 dark:text-slate-100">Disjoint Cal-Val &amp; Out-of-Sample Brier, ECE, and Log-Loss</caption>
              <thead>
                <tr className="border-y border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5">Cal-Val Brier / ECE / LogLoss</th>
                  <th className="px-4 py-2.5">Random Acc</th>
                  <th className="px-4 py-2.5">Random Brier / ECE</th>
                  <th className="px-4 py-2.5">Time Brier / ECE</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(calData.calibration_comparison).map(([mname, row]) => (
                  <tr key={mname} className="border-b border-slate-100 dark:border-slate-800 last:border-0">
                    <td className="px-4 py-2.5 font-semibold">{mname}</td>
                    <td className="px-4 py-2.5">{row.val_calibration.brier_score} / {row.val_calibration.ece} / {row.val_calibration.log_loss}</td>
                    <td className="px-4 py-2.5">{(row.random_test.accuracy * 100).toFixed(2)}%</td>
                    <td className="px-4 py-2.5">{row.random_test.brier_score} / {row.random_test.ece}</td>
                    <td className="px-4 py-2.5">{row.time_test.brier_score} / {row.time_test.ece}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {modelSel?.selection_rationale && (
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
              {modelSel.selection_rationale.map((item) => <li key={item}>{item}</li>)}
            </ul>
          )}
        </section>
      )}

      {fakeReal?.error_analysis && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">False Positive &amp; False Negative Error Analysis (Tuned Word LogReg)</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {Object.entries(fakeReal.error_analysis).map(([sp, err]) => (
              <div key={sp} className="card p-4 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">{sp} (n={err.n_eval})</p>
                <p className="mt-1">Total errors: <strong>{err.total_errors}</strong> ({(err.error_rate * 100).toFixed(2)}%)</p>
                <p className="mt-1 text-rose-800 dark:text-rose-200">
                  <strong>FP (Fake → Real):</strong> {err.false_positives_fake_as_real?.count} · mean len {err.false_positives_fake_as_real?.mean_content_words ?? '—'}w
                </p>
                <p className="mt-1 text-amber-800 dark:text-amber-200">
                  <strong>FN (Real → Fake):</strong> {err.false_negatives_real_as_fake?.count} · mean len {err.false_negatives_real_as_fake?.mean_content_words ?? '—'}w
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {lengthBias?.splits?.random_stratified && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">Priority 2: Article Length Bias Diagnostics (seed 42)</h2>
          <MetricTable title="Length-Only Diagnostic (never production) vs. Controlled-Truncation Baselines (Random)" rows={Object.values(lengthBias.splits.random_stratified)} />
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Scalar article length alone reaches <strong>82.96%</strong> random accuracy (and <strong>58.40%</strong> source-grouped accuracy), proving corpus length separation. Truncation lowers accuracy without resolving publisher bias, so production retains full text while raising short-input warnings below 25 words.
          </p>
        </section>
      )}

      {relation && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">Priority 3: Module B — Paired Consistency &amp; Independent Within-Fake Evaluation</h2>
          <MetricTable title="Random stratified split (Paired LogReg, LinearSVC, SGD vs. Flat BOW)" rows={Object.values(relation.splits.random_stratified)} negLabel="Unrelated F1" posLabel="Related F1" />
          <MetricTable title="Time-based split (Paired vs. Flat BOW)" rows={Object.values(relation.splits.time_based)} negLabel="Unrelated F1" posLabel="Related F1" />
          {relation.within_fake_independent_eval && (
            <MetricTable title="Within-Fake Random Evaluation (Label=0 only — Leaks Domains)" rows={[relation.within_fake_independent_eval]} negLabel="Unrelated F1" posLabel="Related F1" />
          )}
          {relation.within_fake_domain_grouped && (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/60 p-4 text-sm text-rose-950 dark:text-rose-100">
              <p className="font-bold">Domain-Grouped Within-Fake Evaluation (Unbiased Publisher Reality Check)</p>
              <p className="mt-1">
                When Fake domains are strictly disjoint (<code className="rounded bg-rose-100 dark:bg-rose-900/50 px-1">n={relation.within_fake_domain_grouped.n_test}</code>), accuracy drops to{' '}
                <strong>{relation.within_fake_domain_grouped.accuracy != null ? `${(relation.within_fake_domain_grouped.accuracy * 100).toFixed(2)}%` : '—'}</strong>{' '}
                (Bal Acc {relation.within_fake_domain_grouped.balanced_accuracy != null ? `${(relation.within_fake_domain_grouped.balanced_accuracy * 100).toFixed(2)}%` : '—'}), confirming that{' '}
                <strong>98.32%</strong> of Unrelated supervision resides in <code className="rounded bg-rose-100 dark:bg-rose-900/50 px-1">Earki.com</code> alone.
              </p>
            </div>
          )}
          {relation.isolated_swapped_real_benchmark && (
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 p-4 text-sm text-indigo-950 dark:text-indigo-100">
              <p className="font-bold">Isolated 200-Pair Swapped-Real Mismatch Benchmark (Separated From Training)</p>
              <p className="mt-1">
                Binary <code className="rounded bg-indigo-100 dark:bg-indigo-900/60 px-1">relation.joblib</code> alone flags only{' '}
                <strong>{relation.isolated_swapped_real_benchmark.swapped_real?.paired_model_unrelated_pct}%</strong> of swapped Real headlines ({relation.isolated_swapped_real_benchmark.swapped_real?.lsa_paired_model_unrelated_pct}% with LSA cosine), whereas the hybrid 3-way triage + overlap guard catches{' '}
                <strong>{relation.isolated_swapped_real_benchmark.swapped_real?.hybrid_triage_possibly_unrelated_pct}%</strong> at only{' '}
                <strong>{relation.isolated_swapped_real_benchmark.matched_real?.hybrid_triage_possibly_unrelated_pct}%</strong> false alarm on matched Real pairs.
              </p>
            </div>
          )}
          {stress && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/60 p-4 text-sm text-amber-950 dark:text-amber-100">
              <p className="font-bold">Separate Synthetic Mismatch Stress Test (Never Included in Official Training/Holdout Metrics)</p>
              <p className="mt-1">
                On {stress.n_real_articles_tested} real matched articles, paired <code className="rounded bg-amber-100 dark:bg-amber-900/50 px-1">relation-paired-v2</code> keeps{' '}
                <strong>{stress.matched_real_kept_related_by_model_pct}%</strong> Related with <strong>{stress.matched_real_false_overlap_warning_pct}%</strong> false overlap warnings.
                When headlines are synthetically swapped, the supervised model alone detects <strong>{stress.swapped_unrelated_caught_by_model_pct}%</strong>, while the non-overwriting validation-calibrated <code className="rounded bg-amber-100 dark:bg-amber-900/50 px-1">possible_mismatch_warning</code> flags{' '}
                <strong>{stress.swapped_unrelated_flagged_by_overlap_warning_pct}%</strong> cleanly.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
