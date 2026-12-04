/**
 * Deterministic inline token highlighting for Bangla (and mixed English/Bangla) news text.
 *
 * Preserves the original submitted string verbatim (never replaces it with cleaned/NFC text).
 * Handles:
 *  - Unicode NFC vs NFD forms without shifting displayed character offsets
 *  - Zero-width joiners / non-joiners (ZWJ U+200D, ZWNJ U+200C) inside words
 *  - Whole-word boundary protection against partial substring matches
 *  - Unigrams and multi-word n-grams (whitespace/punctuation separated)
 *  - Non-overlapping greedy resolution prioritized by |contribution|, plus safe guard against invalid offsets
 */

const ZW_RE = /[\u200C\u200D]/g
const NON_BOUNDARY_RE = /[\p{L}\p{M}\p{N}_]/u

function buildNormalizedIndex(original) {
  let normalized = ''
  const normToOrig = []
  let i = 0
  while (i < original.length) {
    const ch = original[i]
    // Preserve cluster boundaries while stripping ZWJ/ZWNJ in lookup key only
    if (ch === '\u200C' || ch === '\u200D') {
      i += 1
      continue
    }
    // Group base char + combining marks (e.g. Nukta U+09BC or vowel signs) cleanly before NFC
    let end = i + 1
    while (end < original.length && /\p{M}/u.test(original[end])) {
      end += 1
    }
    const cluster = original.slice(i, end).normalize('NFC')
    const lowerCluster = cluster.toLowerCase()
    for (let k = 0; k < lowerCluster.length; k += 1) {
      normalized += lowerCluster[k]
      normToOrig.push([i, end])
    }
    i = end
  }
  return { normalized, normToOrig }
}

function isZwChar(ch) {
  return ch === '\u200C' || ch === '\u200D'
}

function isWordBoundary(original, start, end) {
  const prevChar = start > 0 ? original[start - 1] : ''
  const nextChar = end < original.length ? original[end] : ''
  const prevBlocked = prevChar && !isZwChar(prevChar) && NON_BOUNDARY_RE.test(prevChar)
  const nextBlocked = nextChar && !isZwChar(nextChar) && NON_BOUNDARY_RE.test(nextChar)
  return !prevBlocked && !nextBlocked
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isValidFeature(f) {
  if (!f || typeof f.token !== 'string') return false
  const tok = f.token.trim()
  if (!tok) return false
  // Skip internal dense/char/pairwise labels that are not word tokens in raw prose
  if (/^(semantic:|char:|pair:|H:|C:)/i.test(tok)) return false
  return Number.isFinite(Number(f.contribution))
}

/**
 * Compute ordered non-overlapping highlight segments covering `originalText` verbatim.
 *
 * @param {string} originalText
 * @param {Array<{token: string, contribution: number, direction?: string, start?: number, end?: number}>} features
 * @returns {{ segments: Array<{text: string, highlighted: boolean, token?: string, contribution?: number, direction?: string}>, matchedTokens: string[], unmatchedTokens: string[] }}
 */
export function buildHighlightedSegments(originalText, features = []) {
  const text = typeof originalText === 'string' ? originalText : ''
  if (!text) {
    return { segments: [], matchedTokens: [], unmatchedTokens: [] }
  }
  const validFeatures = (Array.isArray(features) ? features : []).filter(isValidFeature)
  if (validFeatures.length === 0) {
    return {
      segments: [{ text, highlighted: false }],
      matchedTokens: [],
      unmatchedTokens: [],
    }
  }

  const { normalized, normToOrig } = buildNormalizedIndex(text)
  const sorted = [...validFeatures].sort(
    (a, b) => Math.abs(Number(b.contribution)) - Math.abs(Number(a.contribution)),
  )

  const candidates = []
  const unmatchedTokens = []
  const matchedSet = new Set()

  for (const feat of sorted) {
    const rawTok = feat.token.trim()
    // Trust explicit character offsets ONLY when bounds & normalized text match safely
    if (
      Number.isInteger(feat.start) &&
      Number.isInteger(feat.end) &&
      feat.start >= 0 &&
      feat.end > feat.start &&
      feat.end <= text.length
    ) {
      const sliceNorm = text.slice(feat.start, feat.end).replace(ZW_RE, '').normalize('NFC').toLowerCase()
      const targetNorm = rawTok.replace(ZW_RE, '').normalize('NFC').toLowerCase()
      if (sliceNorm === targetNorm && isWordBoundary(text, feat.start, feat.end)) {
        candidates.push({
          start: feat.start,
          end: feat.end,
          token: rawTok,
          contribution: Number(feat.contribution),
          direction: feat.direction || (Number(feat.contribution) >= 0 ? 'towards_predicted' : 'against_predicted'),
          absScore: Math.abs(Number(feat.contribution)),
        })
        matchedSet.add(rawTok)
        continue
      }
    }

    const parts = rawTok
      .replace(ZW_RE, '')
      .normalize('NFC')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
    if (parts.length === 0) continue

    const patternStr = parts.map(escapeRegex).join('[\\s.,!?;:\'"()\\-/%।]+')
    const re = new RegExp(patternStr, 'gu')
    let foundAny = false
    let match
    while ((match = re.exec(normalized)) !== null) {
      const normStart = match.index
      const normEnd = normStart + match[0].length
      if (normEnd - 1 >= normToOrig.length) continue
      const origStart = normToOrig[normStart][0]
      const origEnd = normToOrig[normEnd - 1][1]
      if (origStart < 0 || origEnd <= origStart || origEnd > text.length) continue
      if (!isWordBoundary(text, origStart, origEnd)) continue
      candidates.push({
        start: origStart,
        end: origEnd,
        token: rawTok,
        contribution: Number(feat.contribution),
        direction: feat.direction || (Number(feat.contribution) >= 0 ? 'towards_predicted' : 'against_predicted'),
        absScore: Math.abs(Number(feat.contribution)),
      })
      foundAny = true
      matchedSet.add(rawTok)
    }
    if (!foundAny) {
      unmatchedTokens.push(rawTok)
    }
  }

  // Resolve overlaps deterministically: higher |contribution|, then longer span, then earlier offset
  candidates.sort((a, b) => {
    if (b.absScore !== a.absScore) return b.absScore - a.absScore
    if (b.end - b.start !== a.end - a.start) return (b.end - b.start) - (a.end - a.start)
    return a.start - b.start
  })

  const chosen = []
  for (const cand of candidates) {
    const overlaps = chosen.some((c) => cand.start < c.end && cand.end > c.start)
    if (!overlaps) chosen.push(cand)
  }
  chosen.sort((a, b) => a.start - b.start)

  const segments = []
  let cursor = 0
  for (const span of chosen) {
    if (span.start > cursor) {
      segments.push({ text: text.slice(cursor, span.start), highlighted: false })
    }
    segments.push({
      text: text.slice(span.start, span.end),
      highlighted: true,
      token: span.token,
      contribution: span.contribution,
      direction: span.direction,
    })
    cursor = span.end
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlighted: false })
  }

  return {
    segments,
    matchedTokens: Array.from(matchedSet),
    unmatchedTokens,
  }
}
