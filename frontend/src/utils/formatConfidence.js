// Single source of truth for user-facing prediction score/confidence percentages.
// Raw API/database probabilities remain exact unclipped floats in [0, 1];
// display values cap at 99.9% (floor 0.1%) to prevent misleading 100% certainty.

export function formatConfidencePct(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return '—'
  }
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return '—'
  }
  const pct = Math.max(0, Math.min(100, num * 100))
  if (pct >= 99.9) return '99.9%'
  if (pct <= 0.1) return '0.1%'
  return `${pct.toFixed(1)}%`
}

export function clampBarWidth(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return 0
  }
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return 0
  }
  return Math.min(99.5, Math.max(0.5, num * 100))
}
