import { useState } from 'react'
import { useLang } from '../i18nContext'

function pct(val) {
  return val == null ? '—' : `${(val * 100).toFixed(2)}%`
}

export function DatasetOverviewSection({ audit }) {
  const { t } = useLang()
  if (!audit?.totals) return null
  const realStats = audit.files?.real?.content_stats || {}
  const fakeStats = audit.files?.fake?.content_stats || {}
  const maxMed = Math.max(realStats.words_median || 253, fakeStats.words_median || 53, 1)
  const relCov = audit.relation_coverage || {}
  const relTotal = (relCov.Related || 0) + (relCov.Unrelated || 0) || 4000
  const fakeTypes = audit.f_type_by_label?.fake || {}
  const topDomains = Object.entries(audit.domain_top10 || {}).slice(0, 8)
  const maxDomain = topDomains.length ? Math.max(...topDomains.map(([, v]) => v)) : 1

  return (
    <section className="card space-y-6 p-6" data-testid="methodology-dataset-overview">
      <div>
        <p className="eyebrow">{t('methodology.dsEyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {t('methodology.dsTitle')}
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]">
          <p className="text-xs font-medium text-[#63748A] dark:text-[#A4B3C5]">{t('methodology.dsRaw')}</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#172B43] tabular-nums dark:text-[#EDF3FA]">
            {(audit.totals.rows || 4000).toLocaleString()}
          </p>
          <p className="mt-0.5 text-xs text-[#63748A] tabular-nums dark:text-[#A4B3C5]">
            {t('methodology.dsRawSub', { real: audit.totals.real_rows, fake: audit.totals.fake_rows })}
          </p>
        </div>

        <div className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]">
          <p className="text-xs font-medium text-[#63748A] dark:text-[#A4B3C5]">{t('methodology.dsUnique')}</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#167C83] tabular-nums dark:text-[#42C8D3]">3,987</p>
          <p className="mt-0.5 text-xs text-[#63748A] dark:text-[#A4B3C5]">{t('methodology.dsUniqueSub')}</p>
        </div>

        <div className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]">
          <p className="text-xs font-medium text-[#63748A] dark:text-[#A4B3C5]">{t('methodology.dsPub')}</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#B84F55] tabular-nums dark:text-[#F07178]">
            V = {audit.domain_cramers_v ?? '0.9862'}
          </p>
          <p className="mt-0.5 text-xs text-[#63748A] dark:text-[#A4B3C5]">
            {t('methodology.dsPubSub', {
              domains: audit.domain_canonical_unique || 22,
              pureFake: audit.domain_purity_summary?.pure_fake_domains || 12,
            })}
          </p>
        </div>

        <div className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]">
          <p className="text-xs font-medium text-[#63748A] dark:text-[#A4B3C5]">{t('methodology.dsRel')}</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#8471D8] tabular-nums dark:text-[#9B86F5]">
            {Math.round(((relCov.Unrelated || 536) / relTotal) * 1000) / 10}% {t('methodology.dsRelUnrel')}
          </p>
          <p className="mt-0.5 text-xs text-[#63748A] tabular-nums dark:text-[#A4B3C5]">
            {t('methodology.dsRelSub', { rel: relCov.Related || 3464, unrel: relCov.Unrelated || 536 })}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <h3 className="font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA]">
            {t('methodology.dsLenTitle')}
          </h3>
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-medium text-[#172B43] tabular-nums dark:text-[#EDF3FA]">
                <span>{t('methodology.dsRealLen')}</span>
                <span className="font-mono">{realStats.words_median ?? 253}w / {realStats.words_mean ?? 326.7}w</span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[#DFE6EF] dark:bg-[#2A3C53]">
                <div className="h-full rounded-full bg-[#25866E] dark:bg-[#34C79B]" style={{ width: `${((realStats.words_median || 253) / maxMed) * 100}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-medium text-[#172B43] tabular-nums dark:text-[#EDF3FA]">
                <span>{t('methodology.dsFakeLen')}</span>
                <span className="font-mono">{fakeStats.words_median ?? 53}w / {fakeStats.words_mean ?? 101.3}w</span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[#DFE6EF] dark:bg-[#2A3C53]">
                <div className="h-full rounded-full bg-[#B84F55] dark:bg-[#F07178]" style={{ width: `${Math.max(4, ((fakeStats.words_median || 53) / maxMed) * 100)}%` }} />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <p className="mb-2 text-xs font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('methodology.dsFTypeTitle')}</p>
            <div className="flex flex-wrap gap-2 text-xs">
              {Object.entries(fakeTypes).map(([ftype, count]) => (
                <span key={ftype} className="chip border border-[#DFE6EF] bg-[#F5F7FB] font-mono text-[#172B43] tabular-nums dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#EDF3FA]">
                  {ftype}: {count}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA]">
            {t('methodology.dsTop8Title')}
          </h3>
          {topDomains.map(([domain, count]) => (
            <div key={domain} className="text-xs">
              <div className="flex justify-between font-medium text-[#172B43] tabular-nums dark:text-[#EDF3FA]">
                <span className="truncate">{domain}</span>
                <span className="font-mono text-[#63748A] dark:text-[#A4B3C5]">{count}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#DFE6EF] dark:bg-[#2A3C53]">
                <div
                  className="h-full rounded-full bg-[#167C83] dark:bg-[#42C8D3]"
                  style={{ width: `${Math.max(3, (count / maxDomain) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function GeneralizationSummaryVisual({ fakeReal }) {
  const { t } = useLang()
  if (!fakeReal?.splits) return null
  const splits = fakeReal.splits
  const gkf = fakeReal.publisher_generalization?.group_kfold_5?.logreg_reg_tuned
  const sgkf = fakeReal.publisher_generalization?.stratified_group_kfold_5?.logreg_reg_tuned
  const logoPool = fakeReal.publisher_generalization?.leave_one_publisher_out_pooled_oof?.all_domains_pooled_oof

  const bars = [
    {
      group: 'in',
      label: t('methodology.genBar1'),
      acc: splits.random_stratified?.logreg_reg_tuned?.accuracy,
      f1: splits.random_stratified?.logreg_reg_tuned?.macro_f1,
      tone: 'bg-[#25866E] dark:bg-[#34C79B]',
    },
    {
      group: 'in',
      label: t('methodology.genBar2'),
      acc: splits.near_duplicate_grouped?.logreg_reg_tuned?.accuracy,
      f1: splits.near_duplicate_grouped?.logreg_reg_tuned?.macro_f1,
      tone: 'bg-[#167C83] dark:bg-[#42C8D3]',
    },
    {
      group: 'out',
      label: t('methodology.genBar3'),
      acc: splits.source_grouped_domain?.logreg_reg_tuned?.accuracy,
      f1: splits.source_grouped_domain?.logreg_reg_tuned?.macro_f1,
      tone: 'bg-[#B84F55] dark:bg-[#F07178]',
    },
    {
      group: 'out',
      label: t('methodology.genBar4'),
      acc: splits.time_based?.logreg_reg_tuned?.accuracy,
      f1: splits.time_based?.logreg_reg_tuned?.macro_f1,
      tone: 'bg-[#B7791F] dark:bg-[#F2B65D]',
    },
    {
      group: 'out',
      label: t('methodology.genBar5'),
      acc: splits.time_based?.logreg_word_char_lsa?.accuracy,
      f1: splits.time_based?.logreg_word_char_lsa?.macro_f1,
      tone: 'bg-[#8471D8] dark:bg-[#9B86F5]',
    },
    {
      group: 'out',
      label: t('methodology.genBar6'),
      acc: sgkf?.pooled_oof?.accuracy,
      f1: sgkf?.pooled_oof?.macro_f1,
      tone: 'bg-[#B84F55]/85 dark:bg-[#F07178]/85',
    },
    {
      group: 'out',
      label: t('methodology.genBar7'),
      acc: gkf?.pooled_oof?.accuracy,
      f1: gkf?.pooled_oof?.macro_f1,
      tone: 'bg-[#B84F55]/75 dark:bg-[#F07178]/75',
    },
    {
      group: 'out',
      label: t('methodology.genBar8'),
      acc: logoPool?.accuracy,
      f1: logoPool?.macro_f1,
      tone: 'bg-[#B84F55]/70 dark:bg-[#F07178]/70',
    },
  ].filter((b) => b.acc != null)

  return (
    <section className="card space-y-4 p-6" data-testid="methodology-generalization-visual">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="eyebrow">{t('methodology.genEyebrow')}</p>
          <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
            {t('methodology.genTitle')}
          </h2>
        </div>
      </div>
      <div className="space-y-3">
        {bars.map((bar) => (
          <div key={bar.label} className="text-xs">
            <div className="flex flex-wrap justify-between gap-2 font-medium text-[#172B43] tabular-nums dark:text-[#EDF3FA]">
              <span>
                <span className={`mr-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                  bar.group === 'in'
                    ? 'bg-[#EBF7F4] text-[#145344] dark:bg-[#34C79B]/20 dark:text-[#34C79B]'
                    : 'bg-[#FDECEC] text-[#7F1D1D] dark:bg-[#F07178]/20 dark:text-[#F07178]'
                }`}>
                  {bar.group === 'in' ? t('methodology.genInDist') : t('methodology.genOod')}
                </span>
                {bar.label}
              </span>
              <span className="font-mono">
                {t('methodology.colAcc')} <strong>{pct(bar.acc)}</strong> · F1 {pct(bar.f1)}
              </span>
            </div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[#DFE6EF] dark:bg-[#2A3C53]">
              <div className={`h-full rounded-full ${bar.tone}`} style={{ width: `${Math.max(2, (bar.acc || 0) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function CalibrationReliabilitySvg({ calibration }) {
  const { t } = useLang()
  const [activePoint, setActivePoint] = useState(null)
  const rawBins = calibration?.calibration_comparison?.raw_logreg?.random_test?.reliability_bins || []
  const plattBins = calibration?.calibration_comparison?.platt_sigmoid?.random_test?.reliability_bins || []
  if (!rawBins.length && !plattBins.length) return null

  const w = 420
  const h = 250
  const padL = 44
  const padR = 20
  const padT = 18
  const padB = 38
  const plotW = w - padL - padR
  const plotH = h - padT - padB
  const sx = (v) => padL + v * plotW
  const sy = (v) => padT + (1 - v) * plotH

  const toPolyline = (bins) =>
    bins
      .filter((b) => b.mean_predicted != null && b.actual_rate != null)
      .map((b) => `${sx(b.mean_predicted).toFixed(1)},${sy(b.actual_rate).toFixed(1)}`)
      .join(' ')

  return (
    <div className="card space-y-4 p-6" data-testid="methodology-calibration-svg">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{t('methodology.curveEyebrow')}</p>
          <h3 className="mt-1 font-display text-base font-bold text-[#172B43] dark:text-[#EDF3FA]">
            {t('methodology.curveTitle')}
          </h3>
        </div>
        <div className="flex flex-wrap gap-3 text-xs font-semibold">
          <span className="flex items-center gap-1.5 text-[#167C83] dark:text-[#42C8D3]">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#167C83] dark:bg-[#42C8D3]" />
            Platt Sigmoid (ECE {calibration.calibration_comparison?.platt_sigmoid?.random_test?.ece ?? '—'})
          </span>
          <span className="flex items-center gap-1.5 text-[#B84F55] dark:text-[#F07178]">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#B84F55] dark:bg-[#F07178]" />
            Raw LogReg (ECE {calibration.calibration_comparison?.raw_logreg?.random_test?.ece ?? '—'})
          </span>
        </div>
      </div>

      <div className="grid items-center gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(220px,0.8fr)]">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-xl" role="img" aria-label={t('methodology.curveAria')}>
          {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
            <g key={tick}>
              <line x1={sx(0)} y1={sy(tick)} x2={sx(1)} y2={sy(tick)} className="stroke-[#DFE6EF] dark:stroke-[#2A3C53]" strokeWidth="1" />
              <line x1={sx(tick)} y1={sy(0)} x2={sx(tick)} y2={sy(1)} className="stroke-[#DFE6EF]/60 dark:stroke-[#2A3C53]/60" strokeWidth="1" />
              <text x={padL - 8} y={sy(tick) + 4} textAnchor="end" className="fill-[#63748A] text-[10px] dark:fill-[#A4B3C5]">
                {(tick * 100).toFixed(0)}%
              </text>
              <text x={sx(tick)} y={h - 16} textAnchor="middle" className="fill-[#63748A] text-[10px] dark:fill-[#A4B3C5]">
                {(tick * 100).toFixed(0)}%
              </text>
            </g>
          ))}
          <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} className="stroke-[#8EA0B5]" strokeWidth="1.5" strokeDasharray="4 4" />

          {rawBins.length > 1 && (
            <polyline fill="none" className="stroke-[#B84F55] dark:stroke-[#F07178]" strokeWidth="2" strokeDasharray="5 3" points={toPolyline(rawBins)} />
          )}
          {plattBins.length > 1 && (
            <polyline fill="none" className="stroke-[#167C83] dark:stroke-[#42C8D3]" strokeWidth="2.5" points={toPolyline(plattBins)} />
          )}

          {rawBins.map((b) => (
            <circle
              key={`r-${b.bin}`}
              cx={sx(b.mean_predicted)}
              cy={sy(b.actual_rate)}
              r="3.5"
              className="cursor-pointer fill-[#B84F55] dark:fill-[#F07178]"
              onMouseEnter={() => setActivePoint({ model: 'Raw LogReg', ...b })}
            />
          ))}
          {plattBins.map((b) => (
            <circle
              key={`p-${b.bin}`}
              cx={sx(b.mean_predicted)}
              cy={sy(b.actual_rate)}
              r="4.5"
              className="cursor-pointer fill-[#167C83] stroke-white dark:fill-[#42C8D3] dark:stroke-[#0B1422]"
              strokeWidth="1.5"
              onMouseEnter={() => setActivePoint({ model: 'Platt Sigmoid', ...b })}
            />
          ))}
          <text x={padL + plotW / 2} y={h - 2} textAnchor="middle" className="fill-[#63748A] text-[10px] dark:fill-[#A4B3C5]">
            {t('methodology.curveXLabel')}
          </text>
        </svg>

        <div className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 text-xs leading-relaxed text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
          <p className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">
            {activePoint
              ? t('methodology.curveBinSelected', { model: activePoint.model, bin: activePoint.bin })
              : t('methodology.curveBinTitle')}
          </p>
          {activePoint ? (
            <dl className="mt-2 space-y-1 tabular-nums">
              <div className="flex justify-between"><dt>{t('methodology.curveArticles')}</dt><dd className="font-mono font-semibold text-[#172B43] dark:text-[#EDF3FA]">{activePoint.n}</dd></div>
              <div className="flex justify-between"><dt>{t('methodology.curvePredMean')}</dt><dd className="font-mono">{(activePoint.mean_predicted * 100).toFixed(1)}%</dd></div>
              <div className="flex justify-between"><dt>{t('methodology.curveActualRate')}</dt><dd className="font-mono font-semibold text-[#167C83] dark:text-[#42C8D3]">{(activePoint.actual_rate * 100).toFixed(1)}%</dd></div>
            </dl>
          ) : (
            <p className="mt-2">
              {t('methodology.curveHint')}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export function ConfusionAndErrorVisual({ calibration }) {
  const { t } = useLang()
  const platt = calibration?.calibration_comparison?.platt_sigmoid
  if (!platt?.random_test?.confusion_matrix && !platt?.time_test?.confusion_matrix) return null

  const matrices = [
    { key: 'random', title: t('methodology.cmRandTitle'), data: platt.random_test },
    { key: 'time', title: t('methodology.cmTimeTitle'), data: platt.time_test },
  ].filter((m) => m.data?.confusion_matrix)

  return (
    <section className="card space-y-4 p-6" data-testid="methodology-confusion-matrices">
      <div>
        <p className="eyebrow">{t('methodology.cmEyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {t('methodology.cmTitle')}
        </h2>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {matrices.map(({ key, title, data }) => {
          const [[tn, fp], [fn, tp]] = data.confusion_matrix
          return (
            <div key={key} className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]">
              <p className="text-xs font-bold text-[#172B43] dark:text-[#EDF3FA]">{title} (n={data.n_test})</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs tabular-nums">
                <div className="rounded-lg border border-[#25866E]/25 bg-[#EBF7F4] p-2.5 text-[#145344] dark:border-[#34C79B]/35 dark:bg-[#0E2923] dark:text-[#34C79B]">
                  <span className="block font-mono text-[11px] opacity-80">{t('methodology.cmTn')}</span>
                  <strong className="text-lg font-extrabold">{tn}</strong>
                </div>
                <div className="rounded-lg border border-[#B84F55]/30 bg-[#FDECEC] p-2.5 text-[#7F1D1D] dark:border-[#F07178]/35 dark:bg-[#2B1218] dark:text-[#F07178]">
                  <span className="block font-mono text-[11px] opacity-80">{t('methodology.cmFp')}</span>
                  <strong className="text-lg font-extrabold">{fp}</strong>
                </div>
                <div className="rounded-lg border border-[#B7791F]/30 bg-[#FEF6E7] p-2.5 text-[#78350F] dark:border-[#F2B65D]/35 dark:bg-[#231B12] dark:text-[#F2B65D]">
                  <span className="block font-mono text-[11px] opacity-80">{t('methodology.cmFn')}</span>
                  <strong className="text-lg font-extrabold">{fn}</strong>
                </div>
                <div className="rounded-lg border border-[#25866E]/25 bg-[#EBF7F4] p-2.5 text-[#145344] dark:border-[#34C79B]/35 dark:bg-[#0E2923] dark:text-[#34C79B]">
                  <span className="block font-mono text-[11px] opacity-80">{t('methodology.cmTp')}</span>
                  <strong className="text-lg font-extrabold">{tp}</strong>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function CandidateComparisonSection({ calData, fakeReal, modelSel }) {
  const { t } = useLang()
  const plattProd = calData?.calibration_comparison?.platt_sigmoid
  const lsaPlatt = calData?.candidate_comparison?.word_char_lsa_platt
  if (!plattProd || !lsaPlatt) return null

  const groupedProd = fakeReal?.splits?.source_grouped_domain?.logreg_word_char_lsa
  const groupedLsa = fakeReal?.splits?.source_grouped_domain?.logreg_word_char_lsa

  const rows = [
    {
      name: t('methodology.candProdName'),
      status: t('methodology.candStatusActive'),
      randomAcc: pct(plattProd.random_test?.accuracy),
      timeAcc: pct(plattProd.time_test?.accuracy),
      randEce: plattProd.random_test?.ece ?? '—',
      timeEce: plattProd.time_test?.ece ?? '—',
      rocAuc: plattProd.time_test?.roc_auc ?? '—',
      groupedAcc: pct(groupedProd?.accuracy),
      latencyMs: plattProd.random_test?.single_article_latency_ms != null ? `${plattProd.random_test.single_article_latency_ms} ms` : '—',
      xai: t('methodology.candXaiYes'),
      tone: 'border-[#167C83]/30 bg-[#EAF7F8]/60 dark:border-[#42C8D3]/30 dark:bg-[#0D252C]/50',
    },
    {
      name: t('methodology.candLsaName'),
      status: modelSel?.candidate_lsa_status === 'experimental_candidate'
        ? t('methodology.candStatusExp')
        : t('methodology.candStatusExp'),
      randomAcc: pct(lsaPlatt.random_test?.accuracy),
      timeAcc: pct(lsaPlatt.time_test?.accuracy),
      randEce: lsaPlatt.random_test?.ece ?? '—',
      timeEce: lsaPlatt.time_test?.ece ?? '—',
      rocAuc: lsaPlatt.time_test?.roc_auc ?? '—',
      groupedAcc: pct(groupedLsa?.accuracy),
      latencyMs: lsaPlatt.random_test?.single_article_latency_ms != null ? `${lsaPlatt.random_test.single_article_latency_ms} ms` : '—',
      xai: t('methodology.candXaiPartial'),
      tone: 'border-[#DFE6EF] bg-[#F5F7FB] dark:border-[#2A3C53] dark:bg-[#0B1422]',
    },
  ]

  return (
    <section className="card space-y-4 p-6" data-testid="methodology-candidate-comparison">
      <div>
        <p className="eyebrow">{t('methodology.candEyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {t('methodology.candTitle')}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          {t('methodology.candSub')}
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#DFE6EF] dark:border-[#2A3C53]">
        <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
          <thead className="border-b border-[#DFE6EF] bg-[#F5F7FB] text-xs uppercase text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]">
            <tr>
              <th className="px-3.5 py-2.5">{t('methodology.candColPipe')}</th>
              <th className="px-3.5 py-2.5">{t('methodology.candColStatus')}</th>
              <th className="px-3.5 py-2.5">{t('methodology.candColRandAcc')}</th>
              <th className="px-3.5 py-2.5">{t('methodology.candColTimeAcc')}</th>
              <th className="px-3.5 py-2.5">{t('methodology.candColEce')}</th>
              <th className="px-3.5 py-2.5">{t('methodology.candColAuc')}</th>
              <th className="px-3.5 py-2.5">{t('methodology.candColGrouped')}</th>
              <th className="px-3.5 py-2.5">{t('methodology.candColLatency')}</th>
              <th className="px-3.5 py-2.5">{t('methodology.candColXai')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className={`border-b border-[#DFE6EF] last:border-0 dark:border-[#2A3C53] ${r.tone}`}>
                <td className="px-3.5 py-2.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">{r.name}</td>
                <td className="px-3.5 py-2.5 font-mono text-xs">{r.status}</td>
                <td className="px-3.5 py-2.5 tabular-nums">{r.randomAcc}</td>
                <td className="px-3.5 py-2.5 font-semibold tabular-nums">{r.timeAcc}</td>
                <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums">{r.randEce} / {r.timeEce}</td>
                <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums">{r.rocAuc}</td>
                <td className="px-3.5 py-2.5 tabular-nums">{r.groupedAcc}</td>
                <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums">{r.latencyMs}</td>
                <td className="px-3.5 py-2.5 text-xs">{r.xai}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

