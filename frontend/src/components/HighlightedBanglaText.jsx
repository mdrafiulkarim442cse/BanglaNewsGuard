import { useLang } from '../i18nContext'
import { buildHighlightedSegments } from '../utils/highlightBanglaTokens'

/**
 * Normalize feature token lists so optional headline prefixes (`"H: ..."`) match
 * cleanly against either the headline or the content body without altering Bangla ligatures.
 */
function selectFeaturesForScope(features = [], scope = 'content') {
  if (!Array.isArray(features)) return []
  if (scope === 'headline') {
    const headlineOnly = features
      .filter((f) => typeof f?.token === 'string' && f.token.startsWith('H: '))
      .map((f) => ({ ...f, token: f.token.slice(2).trimStart() }))
    if (headlineOnly.length > 0) return headlineOnly
    return features.filter((f) => typeof f?.token === 'string' && !f.token.startsWith('H: '))
  }
  return features.filter((f) => typeof f?.token === 'string' && !f.token.startsWith('H: '))
}

export function XaiHighlightLegend() {
  const { t } = useLang()
  return (
    <div
      data-testid="xai-highlight-legend"
      className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] px-3 py-2 text-xs text-[#63748A] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#A4B3C5]"
    >
      <span className="inline-flex items-center gap-1.5 font-medium text-[#145344] dark:text-[#7CE8C8]">
        <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[#25866E]/40 bg-[#EBF7F4] dark:border-[#34C79B]/50 dark:bg-[#34C79B]/30" aria-hidden="true" />
        + {t('result.xaiToward')}
      </span>
      <span className="inline-flex items-center gap-1.5 font-medium text-[#7F1D1D] dark:text-[#FCA5A5]">
        <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[#B84F55]/40 bg-[#FDECEC] dark:border-[#F07178]/50 dark:bg-[#F07178]/30" aria-hidden="true" />
        - {t('result.xaiAgainst')}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[#DFE6EF] bg-white dark:border-[#2A3C53] dark:bg-[#142238]" aria-hidden="true" />
        {t('result.xaiNeutral')}
      </span>
    </div>
  )
}

export default function HighlightedBanglaText({
  text,
  features = [],
  scope = 'content',
  as = 'div',
  className = '',
  showFallback = false,
}) {
  const { t } = useLang()
  if (!text) return null

  const scopedFeatures = selectFeaturesForScope(features, scope)
  const { segments, unmatchedTokens } = buildHighlightedSegments(text, scopedFeatures)
  const Tag = as === 'p' ? 'p' : 'div'

  return (
    <div data-testid={`highlighted-bangla-${scope}`}>
      <Tag className={className}>
        {segments.map((seg, idx) => {
          if (!seg.highlighted) return <span key={idx}>{seg.text}</span>
          const isFor = seg.direction === 'towards_predicted'
          const signed = typeof seg.contribution === 'number'
            ? `${seg.contribution > 0 ? '+' : ''}${seg.contribution.toFixed(3)}`
            : ''
          const dirLabel = isFor ? t('result.xaiToward') : t('result.xaiAgainst')
          return (
            <mark
              key={`${idx}-${seg.token}`}
              data-xai-direction={seg.direction}
              title={`${seg.token} · ${dirLabel}${signed ? ` (${signed})` : ''}`}
              className={`inline rounded px-1 py-0.5 font-medium transition-colors ${
                isFor
                  ? 'border border-[#25866E]/35 bg-[#EBF7F4] text-[#145344] dark:border-[#34C79B]/40 dark:bg-[#34C79B]/20 dark:text-[#7CE8C8]'
                  : 'border border-[#B84F55]/35 bg-[#FDECEC] text-[#7F1D1D] dark:border-[#F07178]/40 dark:bg-[#F07178]/20 dark:text-[#FCA5A5]'
              }`}
            >
              {seg.text}
            </mark>
          )
        })}
      </Tag>

      {showFallback && unmatchedTokens.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-[#63748A] dark:text-[#A4B3C5]">
          <span className="font-medium">
            {t('result.xaiExtraCues')}
          </span>
          {unmatchedTokens.map((tok) => (
            <span
              key={tok}
              className="chip border border-[#DFE6EF] bg-white font-bengali text-[#172B43] dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#EDF3FA]"
            >
              {tok}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
