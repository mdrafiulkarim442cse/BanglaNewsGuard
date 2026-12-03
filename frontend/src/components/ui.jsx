import { Link } from 'react-router-dom'
import { DISCLAIMER } from '../api/client'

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

export function LoadingSpinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-slate-500 dark:text-slate-400" role="status" aria-live="polite">
      <span className="h-6 w-6 animate-spin rounded-full border-[3px] border-indigo-200 dark:border-indigo-800 border-t-indigo-600" aria-hidden="true" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  )
}

export function ErrorBanner({ title, message, onRetry }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-red-200 dark:border-red-800 bg-gradient-to-r from-red-50 dark:from-red-950/60 to-rose-50 dark:to-rose-950/60 p-4 text-red-800 dark:text-red-200 shadow-sm animate-fade-up" role="alert">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-600/10 text-red-600 dark:text-red-400"><Icon name="alert" className="h-5 w-5" /></span>
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm">{message}</p>
        {onRetry && (
          <button onClick={onRetry} className="mt-3 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500">
            Try again
          </button>
        )}
      </div>
    </div>
  )
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="card p-10 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-100 to-violet-100 text-indigo-600 dark:text-indigo-400"><Icon name="search" className="h-7 w-7" /></span>
      <p className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-slate-100">{title}</p>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{message}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

const TONES = {
  indigo: {
    bar: 'from-indigo-500 to-violet-500',
    icon: 'from-indigo-600 to-violet-600 text-white shadow-indigo-600/30',
    chip: 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300',
    label: 'Total',
  },
  rose: {
    bar: 'from-rose-500 to-orange-400',
    icon: 'from-rose-600 to-orange-500 text-white shadow-rose-600/30',
    chip: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
    label: 'Fake-like',
  },
  emerald: {
    bar: 'from-emerald-500 to-teal-400',
    icon: 'from-emerald-600 to-teal-500 text-white shadow-emerald-600/30',
    chip: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
    label: 'Real-like',
  },
  slate: {
    bar: 'from-slate-500 to-slate-400',
    icon: 'from-slate-600 to-slate-500 text-white shadow-slate-600/30',
    chip: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200',
    label: 'Total',
  },
}

export function StatCard({ label, value, sub, tone = 'indigo', icon = 'chart' }) {
  const t = TONES[tone] || TONES.indigo
  return (
    <div className="card card-hover relative overflow-hidden p-5">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${t.bar}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">{value}</p>
          {sub && <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400" title={sub}>{sub}</p>}
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${t.icon} shadow-lg`}><Icon name={icon} className="h-6 w-6" /></span>
      </div>
      <span className={`chip mt-4 ${t.chip}`}>{t.label}</span>
    </div>
  )
}

function formatProbLabel(value) {
  if (value == null || Number.isNaN(value)) return '—'
  const pct = value * 100
  if (pct >= 99.9) return '99.9%'
  if (pct <= 0.1) return '0.1%'
  return `${pct.toFixed(1)}%`
}

function clampBarWidth(value) {
  if (value == null || Number.isNaN(value)) return 0
  return Math.min(99.5, Math.max(0.5, value * 100))
}

export function ConfidenceBar({ score }) {
  if (score == null) return <p className="text-sm text-slate-500 dark:text-slate-400">Model score not available.</p>
  const ariaPct = Math.min(99, Math.max(1, Math.round(score * 100)))
  const widthPct = clampBarWidth(score)
  return (
    <div>
      <div className="flex justify-between text-sm font-semibold">
        <span className="text-slate-700 dark:text-slate-200">Model confidence (capped at 99.9%)</span>
        <span className="font-display text-indigo-700 dark:text-indigo-300" data-testid="confidence-pct-label">{formatProbLabel(score)}</span>
      </div>
      <div className="mt-2 h-3.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700" role="progressbar" aria-valuenow={ariaPct} aria-valuemin="0" aria-valuemax="100" aria-label="Model confidence">
        <div className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-500 transition-all duration-700" style={{ width: `${widthPct}%` }}>
          <span className="animate-shimmer absolute inset-0" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}

function ProbabilityBar({ label, value, gradient }) {
  const widthPct = value != null ? clampBarWidth(value) : 0
  return (
    <div>
      <div className="flex justify-between text-sm font-semibold">
        <span className="text-slate-700 dark:text-slate-200">{label}</span>
        <span className="font-display text-slate-900 dark:text-slate-100">{formatProbLabel(value)}</span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700">
        <div className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-700`} style={{ width: `${widthPct}%` }} />
      </div>
    </div>
  )
}

export function ResultCard({ result, modelName }) {
  const isFake = result.prediction === 'fake_like'
  const probs = result.probabilities || {}
  const header = isFake
    ? 'from-rose-600 via-rose-500 to-orange-500'
    : 'from-emerald-600 via-teal-500 to-emerald-500'
  return (
    <div className="card overflow-hidden animate-fade-up">
      <div className={`relative overflow-hidden bg-gradient-to-r ${header} px-6 py-7 text-white sm:px-8`}>
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/15 blur-2xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <div className="relative">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-white/85">
            <Icon name={isFake ? 'alert' : 'shield'} className="h-4 w-4" /> Prediction
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold leading-tight sm:text-[2.75rem]">
            {result.display_label || (isFake ? 'সম্ভাব্য ভুয়া' : 'সম্ভাব্য সত্য')}
          </p>
          <p className="mt-2 text-sm font-medium text-white/90">
            {isFake ? 'Fake-like' : 'Real-like'} · {modelName || result.model || 'Logistic Regression'}
          </p>
        </div>
      </div>
      <div className="space-y-5 p-6 sm:p-7">
        <ConfidenceBar score={result.model_score} />
        <div className="space-y-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/80 p-4">
          <ProbabilityBar label="P (Real) · সম্ভাব্য সত্য" value={probs.real} gradient="from-emerald-500 to-teal-400" />
          <ProbabilityBar label="P (Fake) · সম্ভাব্য ভুয়া" value={probs.fake} gradient="from-rose-500 to-orange-400" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            {result.model_version && <span>Model version: <code className="font-mono">{result.model_version}</code></span>}
            {result.model_calibration_method && result.model_calibration_method !== 'none' && (
              <span className="chip bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
                Calibrated: {result.model_calibration_method}
              </span>
            )}
          </div>
          {result.prediction_status && (
            <span className={`chip ${result.prediction_status === 'Normal prediction' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200' : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200'}`}>
              Status: {result.prediction_status}
            </span>
          )}
        </div>
        {result.model_score != null && result.model_score >= 0.95 && (
          <div
            data-testid="extreme-confidence-note"
            className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/70 px-3.5 py-2.5 text-xs leading-relaxed text-indigo-950 dark:text-indigo-100"
          >
            <p className="font-semibold">
              নোট: উচ্চ স্কোর (৯৫%+) মানেই শতভাগ নিশ্চয়তা নয় — এটি কেবল প্রশিক্ষণ ডেটার শব্দ-প্যাটার্ন ও দৈর্ঘ্যের সাথে মিল নির্দেশ করে; অদেখা প্রকাশকের সংবাদেও উচ্চ স্কোর ভুল হতে পারে।
            </p>
            <p className="mt-0.5 text-indigo-900/85">
              High score note: Statistical probabilities are capped at 99.9% — even 99.5%+ scores still show ~0.5% errors on unseen test articles and can misclassify unfamiliar publishers.
            </p>
          </div>
        )}
        <p className="flex gap-2.5 rounded-2xl border border-amber-200 dark:border-amber-800 bg-gradient-to-r from-amber-50 dark:from-amber-950/60 to-orange-50 dark:to-orange-950/60 p-4 text-sm leading-relaxed text-amber-900 dark:text-amber-100">
          <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <span className="space-y-1">
            <span className="block font-semibold">
              এটি একটি স্বয়ংক্রিয় Machine Learning মডেলের পূর্বাভাস। এটি সংবাদটির সত্যতা স্বাধীনভাবে যাচাই করার প্রমাণ নয়। গুরুত্বপূর্ণ তথ্য গ্রহণের আগে নির্ভরযোগ্য উৎস থেকে যাচাই করুন।
            </span>
            <span className="block text-xs text-amber-800 dark:text-amber-200">
              {result.disclaimer || DISCLAIMER}{' '}
              {result.requires_verification !== false && 'Always consult reliable sources before accepting important information as true.'}
            </span>
          </span>
        </p>
      </div>
    </div>
  )
}

export function UncertaintyBanner({ uncertainty }) {
  if (!uncertainty?.uncertain) return null
  return (
    <div className="flex gap-3 rounded-2xl border border-amber-300 dark:border-amber-700 bg-gradient-to-r from-amber-50 dark:from-amber-950/60 to-orange-50 dark:to-orange-950/60 p-4 text-amber-900 dark:text-amber-100 shadow-sm animate-fade-up" role="alert">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-600/10 text-amber-700 dark:text-amber-300"><Icon name="alert" className="h-5 w-5" /></span>
      <div>
        <p className="font-semibold">Caution: uncertain result — অনিশ্চিত ফলাফল</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">
          {uncertainty.reasons.map((r, idx) => (
            <li key={r}>
              <span>{r}</span>
              {uncertainty.reasons_bn?.[idx] && (
                <span className="block text-xs text-amber-800 dark:text-amber-200">{uncertainty.reasons_bn[idx]}</span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm">Confidence is not a guarantee of truth. Verify important claims with trusted sources.</p>
      </div>
    </div>
  )
}

export function RelationCard({ relation, mismatchWarning }) {
  if (!relation) {
    return (
      <div className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Headline–Content Consistency</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          The relation model is not loaded, so no consistency verdict is available for this analysis.
          The Fake/Real result above is unaffected.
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
  const headerTone = isInsufficient
    ? 'bg-gradient-to-r from-slate-600 via-slate-500 to-slate-600'
    : isRelatedTriage
      ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600'
      : 'bg-gradient-to-r from-amber-600 via-orange-500 to-amber-600'
  return (
    <div className="card overflow-hidden animate-fade-up">
      <div className={`px-6 py-6 text-white sm:px-7 ${headerTone}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-white/85">
            <Icon name="doc" className="h-4 w-4" /> Headline–Content Consistency (Paired Model + Lexical Check)
          </p>
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">
            {triage}
          </span>
        </div>
        <p className="mt-2 font-display text-3xl font-extrabold leading-tight">
          {relation.relation_assessment_bn || relation.display_label}
        </p>
        <p className="mt-1 text-sm font-medium text-white/90">
          Combined Assessment: {triage} · Paired model: {modelVerdict === 'related' ? 'Related' : 'Unrelated'} ({relation.model_score != null ? `${formatProbLabel(relation.model_score)} confidence` : ''})
        </p>
      </div>
      <div className="space-y-4 p-6 sm:p-7">
        <ProbabilityBar label="P (Related) · সম্পর্কিত" value={probs.related} gradient="from-indigo-500 to-violet-400" />
        <ProbabilityBar label="P (Unrelated) · অসম্পর্কিত" value={probs.unrelated} gradient="from-amber-500 to-orange-400" />
        {relation.overlap?.sufficient_inputs && (
          <div className="space-y-2 rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-3 text-xs text-slate-700 dark:text-slate-200">
            <div>
              Lexical overlap score: <strong>{overlapScore != null ? `${Math.round(overlapScore * 100)}%` : '—'}</strong>
              {' · '}<strong>{Math.round((relation.overlap.word_overlap || 0) * 100)}%</strong> words
              {relation.overlap.stem_overlap != null && (
                <>
                  {' · '}<strong>{Math.round(relation.overlap.stem_overlap * 100)}%</strong> stems
                </>
              )}
              {' · '}<strong>{Math.round((relation.overlap.char3_overlap || 0) * 100)}%</strong> character roots
            </div>
            {(matchedTerms.length > 0 || missingTerms.length > 0) && (
              <div className="grid gap-2 pt-1 sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">Matched headline terms:</span>{' '}
                  <span>{matchedTerms.length ? matchedTerms.join(', ') : 'None'}</span>
                </div>
                <div>
                  <span className="font-semibold text-amber-800 dark:text-amber-200">Unmatched headline terms:</span>{' '}
                  <span>{missingTerms.length ? missingTerms.join(', ') : 'None'}</span>
                </div>
              </div>
            )}
            {(matchedDigits.length > 0 || missingDigits.length > 0) && (
              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                {matchedDigits.length > 0 && <span className="mr-3"><strong>Matched numbers:</strong> {matchedDigits.join(', ')}</span>}
                {missingDigits.length > 0 && <span className="text-amber-800 dark:text-amber-200"><strong>Unmatched numbers:</strong> {missingDigits.join(', ')}</span>}
              </div>
            )}
          </div>
        )}
        {(relation.assessment_reason_bn || relation.assessment_reason) && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 p-3.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            {relation.assessment_reason_bn && <p className="font-medium text-slate-900 dark:text-slate-100">{relation.assessment_reason_bn}</p>}
            {relation.assessment_reason && <p className="mt-1 text-slate-600 dark:text-slate-300">{relation.assessment_reason}</p>}
          </div>
        )}
        {warnActive && (
          <div className="flex gap-2.5 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 p-3.5 text-xs leading-relaxed text-amber-950 dark:text-amber-100" role="alert">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">Possible Headline–Content Mismatch Warning</p>
              <p className="mt-0.5">{mismatchWarning?.message_bn || relation.overlap?.warning_message_bn}</p>
              <p className="mt-1 opacity-85">{mismatchWarning?.message || relation.overlap?.warning_message}</p>
            </div>
          </div>
        )}
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Lexical &amp; morphological stem overlap captures word/root consistency only — paraphrased headlines or synonyms can still match in meaning without exact word overlap, and Relatedness never proves factual truth.
        </p>
      </div>
    </div>
  )
}

export function ExplanationCard({ title, explanation, note }) {
  const features = explanation?.top_features || []
  if (!features.length) return null
  const towards = features.filter((f) => f.direction === 'towards_predicted')
  const against = features.filter((f) => f.direction === 'against_predicted')
  const Chip = ({ f, tone }) => (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${tone === 'for' ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200' : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'}`} title={`contribution ${f.contribution}`}>
      {f.token}
      <span className="text-xs font-medium opacity-70">{f.contribution > 0 ? '+' : ''}{f.contribution.toFixed(3)}</span>
    </span>
  )
  return (
    <section className="card p-6">
      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{note}</p>
      {towards.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Pushed toward this prediction</p>
          <div className="mt-2 flex flex-wrap gap-2">{towards.map((f) => <Chip key={f.token} f={f} tone="for" />)}</div>
        </div>
      )}
      {against.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">Pushed against this prediction</p>
          <div className="mt-2 flex flex-wrap gap-2">{against.map((f) => <Chip key={f.token} f={f} tone="against" />)}</div>
        </div>
      )}
      <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Contributions are TF-IDF value × Logistic Regression coefficient for each word — an exact
        description of what the linear model did, not factual evidence about the news.
      </p>
    </section>
  )
}

export function ModelStatusBanner({ health, error }) {
  if (error) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-red-200 dark:border-red-800 bg-gradient-to-r from-red-50 dark:from-red-950/60 to-rose-50 dark:to-rose-950/60 px-4 py-3.5 text-sm text-red-800 dark:text-red-200 shadow-sm" role="alert">
        <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
        <p><strong>Backend unavailable.</strong> {error} Start the FastAPI server on 127.0.0.1:8000 and refresh.</p>
      </div>
    )
  }
  if (health && !health.model_loaded) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 dark:border-amber-800 bg-gradient-to-r from-amber-50 dark:from-amber-950/60 to-orange-50 dark:to-orange-950/60 px-4 py-3.5 text-sm text-amber-900 dark:text-amber-100 shadow-sm" role="alert">
        <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <p>
          <strong>Model not loaded.</strong> The backend is running, but no trained model was found.
          Train it with <code className="rounded bg-amber-100 dark:bg-amber-900/50 px-1 font-semibold">python -m ml.experiments</code> (needs the BanglaFakeNews2025 dataset in <code className="rounded bg-amber-100 dark:bg-amber-900/50 px-1 font-semibold">data/raw/</code>), then restart the backend. Analysis is unavailable until then.
        </p>
      </div>
    )
  }
  if (health?.model_loaded) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-gradient-to-r from-emerald-50 dark:from-emerald-950/60 to-teal-50 dark:to-teal-950/60 px-4 py-3.5 text-sm text-emerald-900 dark:text-emerald-100 shadow-sm">
        <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
        </span>
        <p>
          <strong>Model ready:</strong> {health.model || 'Logistic Regression'}
          {health.model_version ? ` · version ${health.model_version}` : ''}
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
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl leading-relaxed text-slate-600 dark:text-slate-300">{subtitle}</p>}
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
