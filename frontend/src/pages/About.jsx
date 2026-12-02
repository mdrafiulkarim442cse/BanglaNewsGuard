// About — the "Current status" section reads LIVE state from the
// backend (/api/health + /api/model/metrics). It must never hardcode
// a claim about whether a model exists: an earlier version of this
// page still said "no trained model exists yet" months after the real
// models were trained, which confused users. When the backend is down,
// the page says the backend is down — it does not invent a status.
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { PageHeader } from '../components/ui'

function StatusBox() {
  const [health, setHealth] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([api.getHealth(), api.getModelMetrics()]).then(([h, m]) => {
      if (cancelled) return
      if (h.status === 'fulfilled') setHealth(h.value)
      if (m.status === 'fulfilled') setMetrics(m.value)
      else setError(m.reason?.message || 'Could not reach the backend.')
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold text-slate-900">Current status</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">Checking the backend…</p>
      </section>
    )
  }

  if (!health) {
    return (
      <section className="rounded-3xl border border-red-200 bg-gradient-to-r from-red-50 to-orange-50 p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold text-red-900">Current status — backend is not running</h2>
        <p className="mt-3 text-sm leading-relaxed text-red-900">
          The frontend is up, but it cannot reach the FastAPI backend on 127.0.0.1:8000
          {error ? <> ({error})</> : null}.
          Start it (easiest: double-click <code className="rounded bg-red-100 px-1">start.bat</code> in the
          project root, which starts both servers), wait about 15 seconds, then refresh this page.
        </p>
      </section>
    )
  }

  if (metrics?.status === 'no_model' || health.model_loaded === false) {
    return (
      <section className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold text-amber-900">Current status — no trained model loaded</h2>
        <p className="mt-3 text-sm leading-relaxed text-amber-900">
          The backend is running, but no model file was found in <code className="rounded bg-amber-100 px-1">ml/artifacts/</code>.
          Analysis is disabled until a model is trained — see the Methodology page or run <code className="rounded bg-amber-100 px-1">python -m ml.experiments</code> with
          the BanglaFakeNews2025 dataset in <code className="rounded bg-amber-100 px-1">data/raw/</code>.
        </p>
      </section>
    )
  }

  const prod = metrics?.evaluation?.fake_real?.splits?.random_stratified?.logreg_headline_content
  const rel = metrics?.evaluation?.relation?.splits?.random_stratified?.logreg_relation

  return (
    <section className="rounded-3xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-6 shadow-sm">
      <h2 className="font-display text-lg font-bold text-emerald-900">Current status — models loaded and working</h2>
      <p className="mt-3 text-sm leading-relaxed text-emerald-900">
        The backend is running with the trained production models
        {health.model_version ? <> (version <code className="rounded bg-emerald-100 px-1">{health.model_version}</code>)</> : null}.
        {prod ? <> Module A (Fake/Real) scored {(prod.accuracy * 100).toFixed(2)}% accuracy on the random
        held-out split</> : null}
        {rel ? <> and Module B (Related/Unrelated) scored {(rel.accuracy * 100).toFixed(2)}%</> : null}.
        Full numbers, including the source-grouped split where the model does not generalise, are on the
        Methodology page.
      </p>
    </section>
  )
}

export default function About() {
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        eyebrow="About"
        title="About BanglaNewsGuard"
        subtitle="A local-first machine learning web app that estimates whether a Bangla news article looks fake-like or real-like."
      />

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">How it works</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
          <li><strong className="text-slate-900">Models:</strong> two TF-IDF + Logistic Regression models, trained on the BanglaFakeNews2025 v3 dataset (4,000 articles) and loaded once by the FastAPI backend — one for Fake/Real, one for headline–content Related/Unrelated.</li>
          <li><strong className="text-slate-900">Input:</strong> headline + article text, cleaned with the same Bangla preprocessing used in training (Unicode NFC, URLs/HTML removed, negations and numbers preserved).</li>
          <li><strong className="text-slate-900">Output:</strong> fake-like / real-like label with class probabilities and a model score, plus a Related/Unrelated verdict, word-level explanations and an uncertainty warning.</li>
          <li><strong className="text-slate-900">Stack:</strong> React + Vite + Tailwind CSS frontend, FastAPI + SQLite backend, scikit-learn ML.</li>
        </ul>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">Important limits</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          This is an automated ML prediction, not independent fact verification.
          The model learned patterns from its training dataset; it cannot verify
          a claim, check a source, or prove truth. Treat every result as a
          starting point for verification, not a verdict.
        </p>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">History &amp; privacy policy</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Analyses are stored only in a local SQLite file on the machine running
          the backend (<code className="rounded bg-slate-100 px-1">backend/data/app.db</code>).
          Nothing is uploaded to any server. Any record can be deleted from the
          History page, all history can be cleared, and storing can be disabled
          entirely with <code className="rounded bg-slate-100 px-1">BNG_HISTORY_ENABLED=0</code>.
        </p>
      </section>

      <StatusBox />
    </div>
  )
}
