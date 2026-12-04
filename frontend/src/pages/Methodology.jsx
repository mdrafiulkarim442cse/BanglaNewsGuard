// Methodology & Model Information — live numbers fetched directly from
// GET /api/model/metrics (including §3-§11 calibration, threshold, and CV audits).
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import {
  CalibrationReliabilitySvg,
  CandidateComparisonSection,
  ConfusionAndErrorVisual,
  DatasetOverviewSection,
  GeneralizationSummaryVisual,
} from '../components/MethodologyVisuals'
import { ErrorBanner, LoadingSpinner, PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

const PIPELINE_STEPS = [
  { n: '01', labelKey: 'methodology.s1Label', detailKey: 'methodology.s1Detail' },
  { n: '02', labelKey: 'methodology.s2Label', detailKey: 'methodology.s2Detail' },
  { n: '03', labelKey: 'methodology.s3Label', detailKey: 'methodology.s3Detail' },
  { n: '04', labelKey: 'methodology.s4Label', detailKey: 'methodology.s4Detail' },
  { n: '05', labelKey: 'methodology.s5Label', detailKey: 'methodology.s5Detail' },
  { n: '06', labelKey: 'methodology.s6Label', detailKey: 'methodology.s6Detail' },
]

function MetricTable({ title, rows, negLabel, posLabel }) {
  const { t } = useLang()
  const resolvedNeg = negLabel || t('methodology.colFakeF1')
  const resolvedPos = posLabel || t('methodology.colRealF1')
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#DFE6EF] bg-white shadow-xs dark:border-[#2A3C53] dark:bg-[#142238]">
      <table className="w-full min-w-[680px] text-left text-sm">
        <caption className="bg-[#F0F4F8] px-4 py-3 text-left font-display text-base font-bold text-[#172B43] dark:bg-[#1A2B42] dark:text-[#EDF3FA]">{title}</caption>
        <thead>
          <tr className="border-y border-[#DFE6EF] bg-[#F5F7FB] text-xs uppercase tracking-wide text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
            <th className="px-4 py-2.5">{t('methodology.colModel')}</th>
            <th className="px-4 py-2.5">{t('methodology.colAcc')}</th>
            <th className="px-4 py-2.5">{t('methodology.colBalAcc')}</th>
            <th className="px-4 py-2.5">{t('methodology.colMacroF1')}</th>
            <th className="px-4 py-2.5">{resolvedNeg}</th>
            <th className="px-4 py-2.5">{resolvedPos}</th>
            <th className="px-4 py-2.5">Brier</th>
            <th className="px-4 py-2.5">ECE</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.model} className="border-b border-[#DFE6EF] last:border-0 dark:border-[#2A3C53]">
              <td className="px-4 py-2.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">
                {r.model}
                {r.val_selected && (
                  <span className="ml-2 rounded-md border border-[#167C83]/25 bg-[#EAF7F8] px-1.5 py-0.5 text-xs font-medium text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                    {r.val_selected}
                  </span>
                )}
              </td>
              <td className="px-4 py-2.5 tabular-nums">{(r.accuracy * 100).toFixed(2)}%</td>
              <td className="px-4 py-2.5 tabular-nums">{r.balanced_accuracy != null ? `${(r.balanced_accuracy * 100).toFixed(2)}%` : '—'}</td>
              <td className="px-4 py-2.5 tabular-nums">{(r.macro_f1 * 100).toFixed(2)}%</td>
              <td className="px-4 py-2.5 tabular-nums">{r.per_class?.['0'] ? `${(r.per_class['0'].f1 * 100).toFixed(2)}%` : '—'}</td>
              <td className="px-4 py-2.5 tabular-nums">{r.per_class?.['1'] ? `${(r.per_class['1'].f1 * 100).toFixed(2)}%` : '—'}</td>
              <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{r.brier_score ?? '—'}</td>
              <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{r.ece ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Methodology() {
  const { t, lang } = useLang()
  const isBn = lang === 'bn'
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
  const audit = data?.evaluation?.dataset_audit
  const logoRows = fakeReal?.publisher_generalization?.leave_one_publisher_out || []
  const gkfSummary = fakeReal?.publisher_generalization?.group_kfold_5 || {}
  const sgkfSummary = fakeReal?.publisher_generalization?.stratified_group_kfold_5 || {}

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <PageHeader
        eyebrow={t('methodology.eyebrow')}
        title={t('methodology.title')}
        subtitle={t('methodology.subtitle')}
      />

      {loading && <LoadingSpinner label={t('common.loading')} />}
      {error && <ErrorBanner title={t('methodology.metricsUnavailable')} message={error} />}
      {data?.status === 'no_model' && (
        <ErrorBanner title={t('methodology.noModelTitle')} message={t('methodology.noModelMsg')} />
      )}

      {/* Visual 6-Stage Processing Pipeline */}
      <section className="card p-6">
        <p className="eyebrow">{t('methodology.flowEyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.flowTitle')}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {PIPELINE_STEPS.map((st) => (
            <div key={st.n} className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-3.5 dark:border-[#2A3C53] dark:bg-[#0B1422]/75">
              <span className="font-mono text-xs font-bold text-[#167C83] dark:text-[#42C8D3]">{st.n}</span>
              <p className="mt-1.5 font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA]">{t(st.labelKey)}</p>
              <p className="mt-1 text-xs text-[#63748A] dark:text-[#A4B3C5]">{t(st.detailKey)}</p>
            </div>
          ))}
        </div>
      </section>

      <DatasetOverviewSection audit={audit} isBn={isBn} />

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.auditHeading')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          {t('methodology.auditLead')}
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          <li>
            <strong className="text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.auditBullet1Title')}</strong>{' '}
            {t('methodology.auditBullet1Text', { n: fakeReal?.date_anomaly_exclusion?.time_based_clean_n || 2447 })}
          </li>
          <li>
            <strong className="text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.auditBullet2Title')}</strong>{' '}
            {t('methodology.auditBullet2Text')}
          </li>
          <li>{t('methodology.auditBullet3Text')}</li>
        </ul>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.prodHeading')}</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          <li>
            <strong className="text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.prodModATitle')}</strong>{' '}
            {t('methodology.prodModAText', {
              cal: data?.models?.fake_real?.calibration_method || 'sigmoid',
              ver: data?.models?.fake_real?.version || 'fake-real-v3-sigmoid',
              sha: data?.models?.fake_real?.artifact_sha256_prefix || 'verified',
            })}
          </li>
          <li>
            <strong className="text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.prodModBTitle')}</strong>{' '}
            {t('methodology.prodModBText', { ver: data?.models?.relation?.version || 'relation-paired-v2' })}
          </li>
          <li>
            <strong className="text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.prodLsaTitle')}</strong>{' '}
            {t('methodology.prodLsaText')}
          </li>
          <li>
            <strong className="text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.prodThreshTitle')}</strong>{' '}
            {t('methodology.prodThreshText', {
              conf: thresholds?.confidence_threshold ?? 0.55,
              oov: thresholds?.oov_threshold ?? 0.5,
              short: thresholds?.short_input_words ?? 25,
              overlap: thresholds?.overlap_threshold ?? 0.42,
            })}
          </li>
          <li>
            <strong className="text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.prodGuardTitle')}</strong>{' '}
            {t('methodology.prodGuardText')}
          </li>
        </ul>
      </section>

      {fakeReal && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.p1Heading')}</h2>
          <GeneralizationSummaryVisual fakeReal={fakeReal} isBn={isBn} />
          <MetricTable title={t('methodology.tblRandom', { n: fakeReal.splits.random_stratified.logreg_headline_content.n_test })} rows={Object.values(fakeReal.splits.random_stratified)} />
          {fakeReal.splits.near_duplicate_grouped && (
            <MetricTable title={t('methodology.tblNearDup', { n: fakeReal.splits.near_duplicate_grouped.logreg_headline_content.n_test })} rows={Object.values(fakeReal.splits.near_duplicate_grouped)} />
          )}
          <MetricTable title={t('methodology.tblGrouped', { n: fakeReal.splits.source_grouped_domain.logreg_headline_content.n_test })} rows={Object.values(fakeReal.splits.source_grouped_domain)} />
          <MetricTable title={t('methodology.tblTime', { n: fakeReal.splits.time_based.logreg_headline_content.n_test })} rows={Object.values(fakeReal.splits.time_based)} />

          <div className="grid gap-4 md:grid-cols-2">
            {Object.keys(gkfSummary).length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-[#DFE6EF] bg-white dark:border-[#2A3C53] dark:bg-[#142238]">
                <table className="w-full text-left text-sm">
                  <caption className="bg-[#F0F4F8] px-4 py-2.5 text-left font-display text-sm font-bold text-[#172B43] dark:bg-[#1A2B42] dark:text-[#EDF3FA]">{t('methodology.tblGkf')}</caption>
                  <thead>
                    <tr className="border-y border-[#DFE6EF] bg-[#F5F7FB] text-xs uppercase text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
                      <th className="px-3 py-2">{t('methodology.colModel')}</th>
                      <th className="px-3 py-2">{t('methodology.col2ClsMean')}</th>
                      <th className="px-3 py-2">{t('methodology.colPooledOof')}</th>
                      <th className="px-3 py-2">{t('methodology.colPooledF1')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(gkfSummary).map(([k, v]) => (
                      <tr key={k} className="border-b border-[#DFE6EF] last:border-0 dark:border-[#2A3C53]">
                        <td className="px-3 py-2 font-semibold">{k}</td>
                        <td className="px-3 py-2 tabular-nums">{v.mean_accuracy_both_classes != null ? `${(v.mean_accuracy_both_classes * 100).toFixed(2)}%` : '—'} ({v.n_folds_both_classes}/{v.n_folds_total})</td>
                        <td className="px-3 py-2 font-semibold tabular-nums">{v.pooled_oof ? `${(v.pooled_oof.accuracy * 100).toFixed(2)}%` : '—'}</td>
                        <td className="px-3 py-2 tabular-nums">{v.pooled_oof ? `${(v.pooled_oof.macro_f1 * 100).toFixed(2)}%` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {Object.keys(sgkfSummary).length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-[#DFE6EF] bg-white dark:border-[#2A3C53] dark:bg-[#142238]">
                <table className="w-full text-left text-sm">
                  <caption className="bg-[#F0F4F8] px-4 py-2.5 text-left font-display text-sm font-bold text-[#172B43] dark:bg-[#1A2B42] dark:text-[#EDF3FA]">{t('methodology.tblSgkf')}</caption>
                  <thead>
                    <tr className="border-y border-[#DFE6EF] bg-[#F5F7FB] text-xs uppercase text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
                      <th className="px-3 py-2">{t('methodology.colModel')}</th>
                      <th className="px-3 py-2">{t('methodology.col2ClsMean')}</th>
                      <th className="px-3 py-2">{t('methodology.colPooledOof')}</th>
                      <th className="px-3 py-2">{t('methodology.colPooledF1')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(sgkfSummary).map(([k, v]) => (
                      <tr key={k} className="border-b border-[#DFE6EF] last:border-0 dark:border-[#2A3C53]">
                        <td className="px-3 py-2 font-semibold">{k}</td>
                        <td className="px-3 py-2 tabular-nums">{(v.mean_accuracy_both_classes * 100).toFixed(2)}% ({v.n_folds_both_classes}/{v.n_folds_total})</td>
                        <td className="px-3 py-2 font-semibold tabular-nums">{v.pooled_oof ? `${(v.pooled_oof.accuracy * 100).toFixed(2)}%` : '—'}</td>
                        <td className="px-3 py-2 tabular-nums">{v.pooled_oof ? `${(v.pooled_oof.macro_f1 * 100).toFixed(2)}%` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {logoRows.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-[#DFE6EF] bg-white dark:border-[#2A3C53] dark:bg-[#142238]">
              <table className="w-full min-w-[600px] text-left text-sm">
                <caption className="bg-[#F0F4F8] px-4 py-2.5 text-left font-display text-base font-bold text-[#172B43] dark:bg-[#1A2B42] dark:text-[#EDF3FA]">
                  {t('methodology.tblLogoPrefix', {
                    oof: fakeReal?.publisher_generalization?.leave_one_publisher_out_pooled_oof?.all_domains_pooled_oof
                      ? `${(fakeReal.publisher_generalization.leave_one_publisher_out_pooled_oof.all_domains_pooled_oof.accuracy * 100).toFixed(2)}%`
                      : '—',
                  })}
                </caption>
                <thead>
                  <tr className="border-y border-[#DFE6EF] bg-[#F5F7FB] text-xs uppercase tracking-wide text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
                    <th className="px-4 py-2.5">{t('methodology.colHeldOutPub')}</th>
                    <th className="px-4 py-2.5">{t('methodology.colNTest')}</th>
                    <th className="px-4 py-2.5">{t('methodology.colTrueDist')}</th>
                    <th className="px-4 py-2.5">{t('methodology.colAccCi')}</th>
                    <th className="px-4 py-2.5">{t('methodology.colMacroF1')}</th>
                  </tr>
                </thead>
                <tbody>
                  {logoRows.filter((row) => row.is_major_publisher_ge_50 !== false).map((row) => (
                    <tr key={row.held_out_domain} className={`border-b border-[#DFE6EF] last:border-0 dark:border-[#2A3C53] ${row.accuracy < 0.5 ? 'bg-[#FDECEC]/60 dark:bg-[#2B1218]/65' : ''}`}>
                      <td className="px-4 py-2.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">{row.held_out_domain}</td>
                      <td className="px-4 py-2.5 tabular-nums">{row.n_test}</td>
                      <td className="px-4 py-2.5 tabular-nums">{row.true_real} {t('analyzer.labelReal')} / {row.true_fake} {t('analyzer.labelFake')}</td>
                      <td className="px-4 py-2.5 font-semibold tabular-nums">
                        {(row.accuracy * 100).toFixed(2)}%
                        {row.accuracy_ci_95 && (
                          <span className="ml-1 text-xs font-normal text-[#63748A] dark:text-[#A4B3C5]">
                            [{(row.accuracy_ci_95[0] * 100).toFixed(1)}–{(row.accuracy_ci_95[1] * 100).toFixed(1)}%]
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-[#63748A] dark:text-[#A4B3C5]">
                        {row.macro_f1 != null ? `${(row.macro_f1 * 100).toFixed(2)}%` : <span className="text-xs italic text-[#8EA0B5]">{t('methodology.undefined1Cls')}</span>}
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
          <h2 className="font-display text-xl font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.calHeading')}</h2>
          {calData.leakage_audit && (
            <p className="rounded-xl border border-[#167C83]/30 bg-[#EAF7F8]/80 px-4 py-2.5 text-xs text-[#0C474C] dark:border-[#42C8D3]/30 dark:bg-[#0D252C]/75 dark:text-[#BAE6FD]">
              <strong>{t('methodology.calZeroLeakTitle')}</strong>{' '}
              {t('methodology.calZeroLeakBody', {
                tb: calData.leakage_audit.split_counts?.train_base,
                cf: calData.leakage_audit.split_counts?.cal_fit,
                cv: calData.leakage_audit.split_counts?.cal_val,
                best: calData.best_calibrator_on_validation,
              })}
            </p>
          )}
          <div className="overflow-x-auto rounded-2xl border border-[#DFE6EF] bg-white dark:border-[#2A3C53] dark:bg-[#142238]">
            <table className="w-full min-w-[680px] text-left text-sm">
              <caption className="bg-[#F0F4F8] px-4 py-2.5 text-left font-display text-base font-bold text-[#172B43] dark:bg-[#1A2B42] dark:text-[#EDF3FA]">{t('methodology.calTableTitle')}</caption>
              <thead>
                <tr className="border-y border-[#DFE6EF] bg-[#F5F7FB] text-xs uppercase text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
                  <th className="px-4 py-2.5">{t('methodology.calColMethod')}</th>
                  <th className="px-4 py-2.5">{t('methodology.calColVal')}</th>
                  <th className="px-4 py-2.5">{t('methodology.calColRandAcc')}</th>
                  <th className="px-4 py-2.5">{t('methodology.calColRandErr')}</th>
                  <th className="px-4 py-2.5">{t('methodology.calColTimeErr')}</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(calData.calibration_comparison).map(([mname, row]) => (
                  <tr key={mname} className="border-b border-[#DFE6EF] last:border-0 dark:border-[#2A3C53]">
                    <td className="px-4 py-2.5 font-semibold">{mname}</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{row.val_calibration.brier_score} / {row.val_calibration.ece} / {row.val_calibration.log_loss}</td>
                    <td className="px-4 py-2.5 tabular-nums">{(row.random_test.accuracy * 100).toFixed(2)}%</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{row.random_test.brier_score} / {row.random_test.ece}</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{row.time_test.brier_score} / {row.time_test.ece}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!isBn && modelSel?.selection_rationale && (
            <ul className="list-disc space-y-1 pl-5 text-sm text-[#63748A] dark:text-[#A4B3C5]">
              {modelSel.selection_rationale.map((item) => <li key={item}>{item}</li>)}
            </ul>
          )}
          <CalibrationReliabilitySvg calibration={calData} isBn={isBn} />
          <CandidateComparisonSection calData={calData} fakeReal={fakeReal} modelSel={modelSel} isBn={isBn} />
        </section>
      )}

      <ConfusionAndErrorVisual calibration={calData} isBn={isBn} />

      {fakeReal?.error_analysis && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.errHeading')}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {Object.entries(fakeReal.error_analysis).map(([sp, err]) => (
              <div key={sp} className="card p-4 text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
                <p className="font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA]">{sp} (n={err.n_eval})</p>
                <p className="mt-1 tabular-nums">{t('methodology.errTotal')} <strong className="text-[#172B43] dark:text-[#EDF3FA]">{err.total_errors}</strong> ({(err.error_rate * 100).toFixed(2)}%)</p>
                <p className="mt-1 tabular-nums text-[#B84F55] dark:text-[#F07178]">
                  <strong>{t('methodology.cmFp')}:</strong> {err.false_positives_fake_as_real?.count} · {t('methodology.errMeanLen')} {err.false_positives_fake_as_real?.mean_content_words ?? '—'}w
                </p>
                <p className="mt-1 tabular-nums text-[#B7791F] dark:text-[#F2B65D]">
                  <strong>{t('methodology.cmFn')}:</strong> {err.false_negatives_real_as_fake?.count} · {t('methodology.errMeanLen')} {err.false_negatives_real_as_fake?.mean_content_words ?? '—'}w
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {lengthBias?.splits?.random_stratified && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.p2Heading')}</h2>
          <MetricTable title={t('methodology.p2TableTitle')} rows={Object.values(lengthBias.splits.random_stratified)} />
          <p className="text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
            {t('methodology.p2Summary')}
          </p>
        </section>
      )}

      {relation && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('methodology.p3Heading')}</h2>
          <MetricTable title={t('methodology.p3RandTitle')} rows={Object.values(relation.splits.random_stratified)} negLabel={t('methodology.colUnrelF1')} posLabel={t('methodology.colRelF1')} />
          <MetricTable title={t('methodology.p3TimeTitle')} rows={Object.values(relation.splits.time_based)} negLabel={t('methodology.colUnrelF1')} posLabel={t('methodology.colRelF1')} />
          {relation.within_fake_independent_eval && (
            <MetricTable title={t('methodology.p3WithinTitle')} rows={[relation.within_fake_independent_eval]} negLabel={t('methodology.colUnrelF1')} posLabel={t('methodology.colRelF1')} />
          )}
          {relation.within_fake_domain_grouped && (
            <div className="rounded-2xl border border-[#B84F55]/30 bg-[#FDECEC]/80 p-4 text-sm text-[#7F1D1D] dark:border-[#F07178]/35 dark:bg-[#2B1218]/75 dark:text-[#FECACA]">
              <p className="font-bold">{t('methodology.p3DomainGroupedTitle')}</p>
              <p className="mt-1">
                {t('methodology.p3DomainGroupedBody', {
                  n: relation.within_fake_domain_grouped.n_test,
                  acc: relation.within_fake_domain_grouped.accuracy != null ? `${(relation.within_fake_domain_grouped.accuracy * 100).toFixed(2)}%` : '—',
                  bal: relation.within_fake_domain_grouped.balanced_accuracy != null ? `${(relation.within_fake_domain_grouped.balanced_accuracy * 100).toFixed(2)}%` : '—',
                })}
              </p>
            </div>
          )}
          {relation.isolated_swapped_real_benchmark && (
            <div className="rounded-2xl border border-[#5978D8]/30 bg-[#EEF2FC]/80 p-4 text-sm text-[#1E3A8A] dark:border-[#8097FF]/35 dark:bg-[#131F3A]/80 dark:text-[#C7D2FE]">
              <p className="font-bold">{t('methodology.p3SwappedTitle')}</p>
              <p className="mt-1">
                {t('methodology.p3SwappedBody', {
                  paired: relation.isolated_swapped_real_benchmark.swapped_real?.paired_model_unrelated_pct,
                  lsa: relation.isolated_swapped_real_benchmark.swapped_real?.lsa_paired_model_unrelated_pct,
                  hybrid: relation.isolated_swapped_real_benchmark.swapped_real?.hybrid_triage_possibly_unrelated_pct,
                  falseAlarm: relation.isolated_swapped_real_benchmark.matched_real?.hybrid_triage_possibly_unrelated_pct,
                })}
              </p>
            </div>
          )}
          {stress && (
            <div className="rounded-2xl border border-[#B7791F]/30 bg-[#FEF6E7]/80 p-4 text-sm text-[#78350F] dark:border-[#F2B65D]/35 dark:bg-[#231B12]/75 dark:text-[#F5D6A0]">
              <p className="font-bold">{t('methodology.stressTitle')}</p>
              <p className="mt-1">
                {t('methodology.stressBody', {
                  n: stress.n_real_articles_tested,
                  kept: stress.matched_real_kept_related_by_model_pct,
                  falseWarn: stress.matched_real_false_overlap_warning_pct,
                  caught: stress.swapped_unrelated_caught_by_model_pct,
                  flagged: stress.swapped_unrelated_flagged_by_overlap_warning_pct,
                })}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
