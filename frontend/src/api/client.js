// Real FastAPI client. No fake predictions, no hardcoded statistics.
// API base: "/api" in dev/preview (Vite proxies to 127.0.0.1:8000),
// or VITE_API_URL when the frontend is served elsewhere.
const API_BASE = import.meta.env.VITE_API_URL || '/api'

export const DISCLAIMER =
  'This is an automated ML prediction, not independent fact verification.'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function parseDetail(data) {
  if (!data) return null
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.detail)) {
    return data.detail.map((d) => d.msg || d.message || 'Invalid input').join('; ')
  }
  return null
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    })
  } catch {
    throw new ApiError(0, 'Could not reach the backend. Make sure the FastAPI server is running on 127.0.0.1:8000.')
  }
  let data = null
  try { data = await response.json() } catch { /* empty body, e.g. 204 */ }
  if (!response.ok) {
    throw new ApiError(response.status, parseDetail(data) || `Request failed (${response.status}).`)
  }
  return data
}

function buildHistoryParams({ limit = 20, offset = 0, q = '', prediction = 'all', sort = 'created_at_desc' } = {}) {
  const params = new URLSearchParams()
  params.set('limit', String(limit))
  params.set('offset', String(offset))
  if (q && q.trim()) params.set('q', q.trim())
  if (prediction && prediction !== 'all') params.set('prediction', prediction)
  if (sort) params.set('sort', sort)
  return params
}

export const api = {
  getHealth: () => request('/health'),
  analyzeNews: ({ headline, content }) =>
    request('/analyze', {
      method: 'POST',
      body: JSON.stringify({ headline: headline || null, content: content || null }),
    }),
  analyzeRelation: ({ headline, content }) =>
    request('/relation', {
      method: 'POST',
      body: JSON.stringify({ headline: headline || null, content: content || null }),
    }),
  getModelMetrics: () => request('/model/metrics'),
  getHistory: (limitOrOpts = 20, offset = 0) => {
    const opts = typeof limitOrOpts === 'object' && limitOrOpts !== null
      ? limitOrOpts
      : { limit: limitOrOpts, offset }
    const params = buildHistoryParams(opts)
    return request(`/history?${params.toString()}`)
  },
  getHistoryExportUrl: ({
    format = 'json',
    q = '',
    prediction = 'all',
    sort = 'created_at_desc',
    includeContent = false,
    scope = 'all',
    limit = 20,
    offset = 0,
  } = {}) => {
    const params = buildHistoryParams({ limit, offset, q, prediction, sort })
    params.set('format', format)
    params.set('include_content', includeContent ? 'true' : 'false')
    params.set('scope', scope)
    return `${API_BASE}/history/export?${params.toString()}`
  },
  getHistoryItem: (id) => request(`/history/${id}`),
  deleteHistoryItem: (id) => request(`/history/${id}`, { method: 'DELETE' }),
  clearHistory: () => request('/history', { method: 'DELETE' }),
  getStatistics: () => request('/statistics'),
  getSampleStatus: () => request('/samples/status'),
  getNextSample: ({
    lastType = null,
    datasetType = null,
    seenFakeIndices = [],
    seenRealIndices = [],
  } = {}) =>
    request('/samples/next', {
      method: 'POST',
      body: JSON.stringify({
        last_type: lastType,
        dataset_type: datasetType,
        seen_fake_indices: seenFakeIndices,
        seen_real_indices: seenRealIndices,
      }),
    }),
}
