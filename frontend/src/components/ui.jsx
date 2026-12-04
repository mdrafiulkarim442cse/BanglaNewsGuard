import { Link } from 'react-router-dom'
import { DISCLAIMER } from '../api/client'
import { BRANDING } from '../config/branding'
import { useLang } from '../i18nContext'
import { clampBarWidth, formatConfidencePct } from '../utils/formatConfidence'

const ICON_PATHS = {
  shield: 'M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z',
  alert: 'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z',
  chart: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z',
  doc: 'M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z',
  sparkles: 'M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z',
  check: 'M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  search: 'M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z',
}

export function Icon({ name, className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS[name] || ICON_PATHS.sparkles} />
    </svg>
  )
}

export function LoadingSpinner({ label }) {
  const { t } = useLang()
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-[#63748A] dark:text-[#A4B3C5]" role="status" aria-live="polite">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#DFE6EF] border-t-[#167C83] dark:border-[#2A3C53] dark:border-t-[#42C8D3]" aria-hidden="true" />
      <span className="text-sm font-medium">{label || t('common.loading')}</span>
    </div>
  )
}

export function ErrorBanner({ title, message, onRetry }) {
  const { t } = useLang()
  return (
    <div className="flex gap-3 rounded-2xl border border-[#B84F55]/35 bg-[#FDECEC]/85 p-4 text-[#7F1D1D] animate-fade-up dark:border-[#F07178]/40 dark:bg-[#2B1218]/80 dark:text-[#FECACA]" role="alert">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#B84F55]/15 text-[#B84F55] dark:text-[#F07178]">
        <Icon name="alert" className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm">{message}</p>
        {onRetry && (
          <button onClick={onRetry} className="mt-3 rounded-xl bg-[#B84F55] px-3.5 py-1.5 text-sm font-semibold text-white transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B84F55]">
            {t('common.tryAgain')}
          </button>
        )}
      </div>
    </div>
  )
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="card p-10 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#DFE6EF] bg-[#EAF7F8] text-[#167C83] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#42C8D3]">
        <Icon name="search" className="h-6 w-6" />
      </span>
      <p className="mt-4 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{title}</p>
      <p className="mt-1 text-sm text-[#63748A] dark:text-[#A4B3C5]">{message}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

const TONES = {
  indigo: {
    bar: 'bg-[#167C83] dark:bg-[#42C8D3]',
    icon: 'bg-[#EAF7F8] text-[#167C83] dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]',
    chip: 'border border-[#167C83]/25 bg-[#EAF7F8] text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]',
    labelKey: 'tone.total',
  },
  rose: {
    bar: 'bg-[#B84F55] dark:bg-[#F07178]',
    icon: 'bg-[#FDECEC] text-[#B84F55] dark:bg-[#F07178]/15 dark:text-[#F07178]',
    chip: 'border border-[#B84F55]/25 bg-[#FDECEC] text-[#7F1D1D] dark:border-[#F07178]/30 dark:bg-[#F07178]/15 dark:text-[#F07178]',
    labelKey: 'tone.fake',
  },
  emerald: {
    bar: 'bg-[#25866E] dark:bg-[#34C79B]',
    icon: 'bg-[#EBF7F4] text-[#25866E] dark:bg-[#34C79B]/15 dark:text-[#34C79B]',
    chip: 'border border-[#25866E]/25 bg-[#EBF7F4] text-[#145344] dark:border-[#34C79B]/30 dark:bg-[#34C79B]/15 dark:text-[#34C79B]',
    labelKey: 'tone.real',
  },
  slate: {
    bar: 'bg-[#8471D8] dark:bg-[#9B86F5]',
    icon: 'bg-[#F3F0FC] text-[#8471D8] dark:bg-[#9B86F5]/15 dark:text-[#9B86F5]',
    chip: 'border border-[#8471D8]/25 bg-[#F3F0FC] text-[#3B2682] dark:border-[#9B86F5]/30 dark:bg-[#9B86F5]/15 dark:text-[#9B86F5]',
    labelKey: 'tone.metric',
  },
}

export function StatCard({ label, value, sub, tone = 'indigo', icon = 'chart' }) {
  const { t } = useLang()
  const toneStyle = TONES[tone] || TONES.indigo
  return (
    <div className="card card-hover relative overflow-hidden p-5">
      <div className={`absolute inset-x-0 top-0 h-0.5 ${toneStyle.bar}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#63748A] dark:text-[#A4B3C5]">{label}</p>
          <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#172B43] tabular-nums dark:text-[#EDF3FA] sm:text-4xl">{value}</p>
          {sub && <p className="mt-1 truncate text-xs text-[#63748A] dark:text-[#8EA0B5]" title={sub}>{sub}</p>}
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneStyle.icon}`}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <span className={`chip mt-4 ${toneStyle.chip}`}>{t(toneStyle.labelKey)}</span>
    </div>
  )
}

export function ConfidenceBar({ score }) {
  const { t } = useLang()
  if (score == null) return <p className="text-sm text-[#63748A] dark:text-[#8EA0B5]">{t('result.scoreUnavailable')}</p>
  const ariaPct = Math.min(99, Math.max(1, Math.round(score * 100)))
  const widthPct = clampBarWidth(score)
  return (
    <div>
      <div className="flex justify-between text-sm font-semibold">
        <span className="text-[#172B43] dark:text-[#EDF3FA]">{t('result.confidenceBarLabel')}</span>
        <span className="font-mono text-[#167C83] tabular-nums dark:text-[#42C8D3]" data-testid="confidence-pct-label">
          {formatConfidencePct(score)}
        </span>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#F0F4F8] dark:bg-[#0B1422]"
        role="progressbar"
        aria-valuenow={ariaPct}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label={t('result.confidenceAriaLabel')}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#167C83] to-[#24A8B4] transition-all duration-300 dark:from-[#42C8D3] dark:to-[#8097FF]"
          style={{ width: `${widthPct}%` }}
        />
      </div>
    </div>
  )
}

function ProbabilityBar({ label, value, barClass }) {
  const widthPct = value != null ? clampBarWidth(value) : 0
  return (
    <div>
      <div className="flex justify-between text-sm font-medium">
        <span className="text-[#172B43] dark:text-[#EDF3FA]">{label}</span>
        <span className="font-mono font-semibold text-[#172B43] tabular-nums dark:text-[#EDF3FA]">
          {formatConfidencePct(value)}
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#DFE6EF] dark:bg-[#1A2B42]">
        <div className={`h-full rounded-full transition-all duration-300 ${barClass}`} style={{ width: `${widthPct}%` }} />
      </div>
    </div>
  )
}

export function ResultCard({ result, modelName }) {
  const { lang, t } = useLang()
  const isBn = lang === 'bn'
  const isFake = result.prediction === 'fake_like'
  const probs = result.probabilities || {}
  const statusDisplay =
    result.prediction_status === 'Normal prediction' ? t('result.statusNormal') : result.prediction_status
  return (
    <div className="card overflow-hidden animate-fade-up">
      <div className={`border-b border-[#DFE6EF] px-6 py-5 dark:border-[#2A3C53] sm:px-7 ${
        isFake
          ? 'bg-gradient-to-r from-[#FDECEC]/65 via-white to-white dark:from-[#2B1218]/65 dark:via-[#142238] dark:to-[#142238]'
          : 'bg-gradient-to-r from-[#EBF7F4]/70 via-white to-white dark:from-[#0E2923]/65 dark:via-[#142238] dark:to-[#142238]'
      }`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow flex items-center gap-1.5">
            <Icon name={isFake ? 'alert' : 'shield'} className="h-4 w-4" />
            {t('result.fakeRealHeader')}
          </p>
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
              isFake
                ? 'border-[#B84F55]/30 bg-[#FDECEC] text-[#7F1D1D] dark:border-[#F07178]/35 dark:bg-[#F07178]/15 dark:text-[#F07178]'
                : 'border-[#25866E]/25 bg-[#EBF7F4] text-[#145344] dark:border-[#34C79B]/35 dark:bg-[#34C79B]/15 dark:text-[#34C79B]'
            }`}
          >
            {isFake ? t('result.fakeLikeBadge') : t('result.realLikeBadge')} · {modelName || result.model || 'Logistic Regression'}
          </span>
        </div>
        <p className={`mt-2.5 font-display text-3xl font-extrabold leading-tight sm:text-4xl ${
          isFake ? 'text-[#B84F55] dark:text-[#F07178]' : 'text-[#25866E] dark:text-[#34C79B]'
        }`}>
          {result.display_label || (isFake ? 'সম্ভাব্য ভুয়া' : 'সম্ভাব্য সত্য')}
        </p>
      </div>

      <div className="space-y-5 p-6 sm:p-7">
        <ConfidenceBar score={result.model_score} />

        <div className="space-y-3 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]">
          <ProbabilityBar label={t('result.probReal')} value={probs.real} barClass="bg-[#25866E] dark:bg-[#34C79B]" />
          <ProbabilityBar label={t('result.probFake')} value={probs.fake} barClass="bg-[#B84F55] dark:bg-[#F07178]" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#63748A] dark:text-[#A4B3C5]">
          <div className="flex flex-wrap items-center gap-2">
            {result.model_version && (
              <span>
                {t('result.modelVersionLabel')}{' '}
                <code className="rounded-md border border-[#DFE6EF] bg-[#F5F7FB] px-1.5 py-0.5 font-mono text-[#167C83] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#42C8D3]">
                  {result.model_version}
                </code>
              </span>
            )}
            {result.model_calibration_method && result.model_calibration_method !== 'none' && (
              <span className="chip border border-[#167C83]/25 bg-[#EAF7F8] text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                {t('result.calibratedLabel')} {result.model_calibration_method}
              </span>
            )}
          </div>
          {result.prediction_status && (
            <span
              className={`chip ${
                result.prediction_status === 'Normal prediction'
                  ? 'border border-[#25866E]/25 bg-[#EBF7F4] text-[#145344] dark:border-[#34C79B]/30 dark:bg-[#34C79B]/15 dark:text-[#34C79B]'
                  : 'border border-[#B7791F]/30 bg-[#FEF6E7] text-[#78350F] dark:border-[#F2B65D]/35 dark:bg-[#F2B65D]/15 dark:text-[#F2B65D]'
              }`}
            >
              {t('result.statusLabel')} {statusDisplay}
            </span>
          )}
        </div>

        {result.model_score != null && result.model_score >= 0.95 && (
          <div
            data-testid="extreme-confidence-note"
            className="rounded-xl border border-[#5978D8]/30 bg-[#EEF2FC]/85 px-4 py-3 text-xs leading-relaxed text-[#1E3A8A] dark:border-[#8097FF]/35 dark:bg-[#131F3A] dark:text-[#C7D2FE]"
          >
            <p className="font-semibold">
              {t('result.extremeNote')}
            </p>
            <p className="mt-1 opacity-90">
              {t('result.extremeNoteSub')}
            </p>
          </div>
        )}

        <p className="flex gap-2.5 rounded-xl border border-[#B7791F]/30 bg-[#FEF6E7]/85 p-4 text-sm leading-relaxed text-[#78350F] dark:border-[#F2B65D]/35 dark:bg-[#231B12]/75 dark:text-[#F5D6A0]">
          <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-[#B7791F] dark:text-[#F2B65D]" />
          <span className="space-y-1">
            <span className="block font-semibold">
              {t('result.aiDisclaimerPrimary')}
            </span>
            {!isBn && (
              <span className="block text-xs opacity-90">
                {result.disclaimer || DISCLAIMER}
              </span>
            )}
            <span className="block text-xs opacity-90" data-testid="result-ai-disclaimer">
              {isBn ? t('result.aiDisclaimerSub') : BRANDING.aiDisclaimer}
            </span>
          </span>
        </p>
      </div>
    </div>
  )
}

export function UncertaintyBanner({ uncertainty }) {
  const { lang, t } = useLang()
  const isBn = lang === 'bn'
  if (!uncertainty?.uncertain) return null
  return (
    <div className="flex gap-3 rounded-2xl border border-[#B7791F]/35 bg-[#FEF6E7]/90 p-4 text-[#78350F] animate-fade-up dark:border-[#F2B65D]/40 dark:bg-[#231B12]/80 dark:text-[#F5D6A0]" role="alert">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#B7791F]/15 text-[#B7791F] dark:text-[#F2B65D]">
        <Icon name="alert" className="h-5 w-5" />
      </span>
      <div>
        <p className="font-semibold">{t('result.uncertain')}</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">
          {uncertainty.reasons.map((r, idx) => (
            <li key={r}>
              <span>{isBn ? (uncertainty.reasons_bn?.[idx] || r) : r}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm">{t('result.uncertainFooter')}</p>
      </div>
    </div>
  )
}

export function RelationCard({ relation, mismatchWarning }) {
  const { lang, t } = useLang()
  const isBn = lang === 'bn'
  if (!relation) {
    return (
      <div className="card p-6">
        <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('relation.unavailableHeading')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          {t('relation.unavailableMsg')}
        </p>
      </div>
    )
  }
  const modelVerdict = relation.relation_model_prediction || relation.prediction
  const triage = relation.relation_assessment || (modelVerdict === 'related' ? 'Related' : 'Possibly Unrelated')
  const isRelatedTriage = triage === 'Related'
  const isInsufficient = triage === 'Insufficient Evidence'
  const probs = relation.probabilities || {}
  const overlapScore = relation.lexical_overlap_score ?? relation.overlap?.lexical_overlap_score
  const warnActive = Boolean(mismatchWarning?.triggered || relation.possible_mismatch_warning)
  const matchedTerms = relation.matched_terms || relation.overlap?.matched_terms || []
  const missingTerms = relation.missing_terms || relation.overlap?.missing_terms || []
  const matchedDigits = relation.matched_digits || relation.overlap?.matched_digits || []
  const missingDigits = relation.missing_digits || relation.overlap?.missing_digits || []

  const triageDisplay = isInsufficient
    ? t('relation.stateInsufficient')
    : isRelatedTriage
      ? t('relation.stateRelated')
      : t('relation.statePossiblyUnrelated')
  const pairedVerdictDisplay = modelVerdict === 'related' ? t('relation.pairedRelated') : t('relation.pairedUnrelated')
  const reasonText = isBn
    ? (relation.assessment_reason_bn || relation.assessment_reason)
    : (relation.assessment_reason || relation.assessment_reason_bn)
  const warnText = isBn
    ? (mismatchWarning?.message_bn || relation.overlap?.warning_message_bn || mismatchWarning?.message || relation.overlap?.warning_message)
    : (mismatchWarning?.message || relation.overlap?.warning_message || mismatchWarning?.message_bn || relation.overlap?.warning_message_bn)

  const badgeTone = isInsufficient
    ? 'border-[#DFE6EF] bg-white text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]'
    : isRelatedTriage
      ? 'border-[#25866E]/25 bg-[#EBF7F4] text-[#145344] dark:border-[#34C79B]/35 dark:bg-[#34C79B]/15 dark:text-[#34C79B]'
      : 'border-[#B7791F]/30 bg-[#FEF6E7] text-[#78350F] dark:border-[#F2B65D]/35 dark:bg-[#F2B65D]/15 dark:text-[#F2B65D]'

  return (
    <div className="card overflow-hidden animate-fade-up">
      <div className="border-b border-[#DFE6EF] bg-[#F5F7FB] px-6 py-5 dark:border-[#2A3C53] dark:bg-[#0B1422]/75 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#8471D8] dark:text-[#9B86F5]">
            <Icon name="doc" className="h-4 w-4" /> {t('relation.cardTitle')}
          </p>
          <span className={`chip border font-semibold ${badgeTone}`}>
            {triageDisplay}
          </span>
        </div>
        <p className="mt-2 font-display text-2xl font-bold leading-tight text-[#172B43] dark:text-[#EDF3FA] sm:text-3xl">
          {isBn ? (relation.relation_assessment_bn || relation.display_label) : triageDisplay}
        </p>
        <p className="mt-1 text-sm font-medium text-[#63748A] tabular-nums dark:text-[#A4B3C5]">
          {t('relation.combinedPrefix')} {triageDisplay} · {t('relation.pairedModelPrefix')} {pairedVerdictDisplay}{' '}
          ({relation.model_score != null ? `${formatConfidencePct(relation.model_score)} ${t('relation.confidenceSuffix')}` : ''})
        </p>
      </div>

      <div className="space-y-4 p-6 sm:p-7">
        <ProbabilityBar label={t('relation.probRelated')} value={probs.related} barClass="bg-[#8471D8] dark:bg-[#9B86F5]" />
        <ProbabilityBar label={t('relation.probUnrelated')} value={probs.unrelated} barClass="bg-[#B7791F] dark:bg-[#F2B65D]" />

        {relation.overlap?.sufficient_inputs && (
          <div className="space-y-2 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] px-4 py-3 text-xs text-[#172B43] tabular-nums dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#EDF3FA]">
            <div>
              {t('relation.overlapScoreLabel')} <strong>{overlapScore != null ? `${Math.round(overlapScore * 100)}%` : '—'}</strong>
              {' · '}<strong>{Math.round((relation.overlap.word_overlap || 0) * 100)}%</strong> {t('relation.wordsUnit')}
              {relation.overlap.stem_overlap != null && (
                <>
                  {' · '}<strong>{Math.round(relation.overlap.stem_overlap * 100)}%</strong> {t('relation.stemsUnit')}
                </>
              )}
              {' · '}<strong>{Math.round((relation.overlap.char3_overlap || 0) * 100)}%</strong> {t('relation.char3Unit')}
            </div>
            {(matchedTerms.length > 0 || missingTerms.length > 0) && (
              <div className="grid gap-2 pt-1 sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-[#25866E] dark:text-[#34C79B]">{t('relation.matchedTerms')}</span>{' '}
                  <span>{matchedTerms.length ? matchedTerms.join(', ') : t('common.none')}</span>
                </div>
                <div>
                  <span className="font-semibold text-[#B7791F] dark:text-[#F2B65D]">{t('relation.unmatchedTerms')}</span>{' '}
                  <span>{missingTerms.length ? missingTerms.join(', ') : t('common.none')}</span>
                </div>
              </div>
            )}
            {(matchedDigits.length > 0 || missingDigits.length > 0) && (
              <div className="text-xs text-[#63748A] dark:text-[#A4B3C5]">
                {matchedDigits.length > 0 && <span className="mr-3"><strong>{t('relation.matchedNumbers')}</strong> {matchedDigits.join(', ')}</span>}
                {missingDigits.length > 0 && <span className="text-[#B7791F] dark:text-[#F2B65D]"><strong>{t('relation.unmatchedNumbers')}</strong> {missingDigits.join(', ')}</span>}
              </div>
            )}
          </div>
        )}

        {reasonText && (
          <div className="rounded-xl border border-[#DFE6EF] bg-[#F0F4F8]/70 p-3.5 text-xs leading-relaxed dark:border-[#2A3C53] dark:bg-[#0B1422]/80">
            <p className="font-medium text-[#172B43] dark:text-[#EDF3FA]">{reasonText}</p>
          </div>
        )}

        {warnActive && (
          <div className="flex gap-2.5 rounded-xl border border-[#B7791F]/35 bg-[#FEF6E7]/90 p-3.5 text-xs leading-relaxed text-[#78350F] dark:border-[#F2B65D]/40 dark:bg-[#231B12]/75 dark:text-[#F5D6A0]" role="alert">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-[#B7791F] dark:text-[#F2B65D]" />
            <div>
              <p className="font-bold">{t('relation.mismatchWarningTitle')}</p>
              <p className="mt-0.5">{warnText}</p>
            </div>
          </div>
        )}

        <p className="text-xs leading-relaxed text-[#63748A] dark:text-[#8EA0B5]">
          {t('relation.lexicalDisclaimer')}
        </p>
      </div>
    </div>
  )
}

export function ExplanationCard({ title, explanation, note }) {
  const { t } = useLang()
  const features = explanation?.top_features || []
  if (!features.length) return null
  const towards = features.filter((f) => f.direction === 'towards_predicted')
  const against = features.filter((f) => f.direction === 'against_predicted')
  const Chip = ({ f, tone }) => (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm font-semibold tabular-nums ${
        tone === 'for'
          ? 'border-[#25866E]/25 bg-[#EBF7F4] text-[#145344] dark:border-[#34C79B]/35 dark:bg-[#34C79B]/15 dark:text-[#34C79B]'
          : 'border-[#B84F55]/25 bg-[#FDECEC] text-[#7F1D1D] dark:border-[#F07178]/35 dark:bg-[#F07178]/15 dark:text-[#F07178]'
      }`}
      title={`${t('explain.tooltipPrefix')} ${f.contribution}`}
    >
      {f.token}
      <span className="font-mono text-xs font-medium opacity-80">{f.contribution > 0 ? '+' : ''}{f.contribution.toFixed(3)}</span>
    </span>
  )
  return (
    <section className="card p-6">
      <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">{note}</p>
      {towards.length > 0 && (
        <div className="mt-4">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#25866E] dark:text-[#34C79B]">{t('explain.towards')}</p>
          <div className="mt-2 flex flex-wrap gap-2">{towards.map((f) => <Chip key={f.token} f={f} tone="for" />)}</div>
        </div>
      )}
      {against.length > 0 && (
        <div className="mt-4">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B84F55] dark:text-[#F07178]">{t('explain.against')}</p>
          <div className="mt-2 flex flex-wrap gap-2">{against.map((f) => <Chip key={f.token} f={f} tone="against" />)}</div>
        </div>
      )}
      <p className="mt-4 text-xs leading-relaxed text-[#63748A] dark:text-[#8EA0B5]">
        {t('explain.footerNote')}
      </p>
    </section>
  )
}

export function ModelStatusBanner({ health, error }) {
  const { t } = useLang()
  if (error) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-[#B84F55]/35 bg-[#FDECEC]/85 px-4 py-3 text-sm text-[#7F1D1D] dark:border-[#F07178]/40 dark:bg-[#2B1218]/80 dark:text-[#FECACA]" role="alert">
        <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-[#B84F55] dark:text-[#F07178]" />
        <p><strong>{t('model.backendUnavailable')}</strong> {error} {t('model.backendUnavailableHint')}</p>
      </div>
    )
  }
  if (health && !health.model_loaded) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-[#B7791F]/35 bg-[#FEF6E7]/85 px-4 py-3 text-sm text-[#78350F] dark:border-[#F2B65D]/40 dark:bg-[#231B12]/75 dark:text-[#F5D6A0]" role="alert">
        <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-[#B7791F] dark:text-[#F2B65D]" />
        <p>
          <strong>{t('model.notLoadedTitle')}</strong> {t('model.notLoadedBody')}
        </p>
      </div>
    )
  }
  if (health?.model_loaded) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl border border-[#25866E]/25 bg-[#EBF7F4]/85 px-4 py-2.5 text-sm text-[#145344] dark:border-[#34C79B]/35 dark:bg-[#0E2923]/75 dark:text-[#34C79B]">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#25866E] dark:bg-[#34C79B]" aria-hidden="true" />
        <p>
          <strong>{t('model.readyTitle')}</strong> {health.model || 'Logistic Regression'}
          {health.model_version ? <span className="font-mono"> · {health.model_version}</span> : ''}
        </p>
      </div>
    )
  }
  return null
}

export function PageHeader({ title, subtitle, action, eyebrow }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
      <div>
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#172B43] dark:text-[#EDF3FA] sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5] sm:text-base">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function PrimaryLink({ to, children }) {
  return (
    <Link to={to} className="btn-primary">
      {children}
    </Link>
  )
}
