// About Project — structured academic FYDP overview, objectives, features,
// stack, separated Project Developer and Academic Supervision credits,
// institutional version details, dataset attribution, AI disclaimer, and live API status.
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { Icon, PageHeader } from '../components/ui'
import {
  ACADEMIC_SUPERVISION,
  BRANDING,
  CORE_FEATURES,
  PROJECT_IDENTITY,
  PROJECT_OBJECTIVES,
  PROTECTED_DEVELOPER_ATTRIBUTION,
  TECH_STACK,
} from '../config/branding'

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
      <section className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Live System Status</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">Checking backend and model status…</p>
      </section>
    )
  }

  if (!health) {
    return (
      <section className="rounded-3xl border border-red-200 bg-red-50/70 p-6 shadow-sm dark:border-red-800 dark:bg-red-950/60">
        <h2 className="font-display text-lg font-bold text-red-900 dark:text-red-200">Live System Status — Backend Offline</h2>
        <p className="mt-3 text-sm leading-relaxed text-red-900 dark:text-red-200">
          The frontend is running ({PROJECT_IDENTITY.displayVersion}), but it cannot reach the FastAPI backend on 127.0.0.1:8000
          {error ? <> ({error})</> : null}.
          Start the local servers via <code className="rounded bg-red-100 px-1 dark:bg-red-900/60">npm.cmd run dev</code> or{' '}
          <code className="rounded bg-red-100 px-1 dark:bg-red-900/60">start.bat</code>, then refresh this page.
        </p>
      </section>
    )
  }

  if (metrics?.status === 'no_model' || health.model_loaded === false) {
    return (
      <section className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6 shadow-sm dark:border-amber-800 dark:bg-amber-950/60">
        <h2 className="font-display text-lg font-bold text-amber-900 dark:text-amber-200">Live System Status — No Trained Model Loaded</h2>
        <p className="mt-3 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
          The FastAPI backend ({health.app_version || PROJECT_IDENTITY.displayVersion}) is reachable, but no serialized pipeline was found in{' '}
          <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/60">ml/artifacts/</code>. Run{' '}
          <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/60">python -m ml.experiments</code> with BanglaFakeNews2025 v3 inside{' '}
          <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/60">data/raw/</code> to enable analysis.
        </p>
      </section>
    )
  }

  const calRand = metrics?.evaluation?.calibration?.calibration_comparison?.platt_sigmoid?.random_test
  const prod = calRand || metrics?.evaluation?.fake_real?.splits?.random_stratified?.logreg_reg_tuned
  const rel = metrics?.evaluation?.relation?.splits?.random_stratified?.logreg_relation

  return (
    <section className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/60">
      <h2 className="font-display text-lg font-bold text-emerald-900 dark:text-emerald-200">Live System Status — Operational</h2>
      <p className="mt-3 text-sm leading-relaxed text-emerald-900 dark:text-emerald-200">
        Application <code className="rounded bg-emerald-100 px-1 dark:bg-emerald-900/50">{health.app_version || PROJECT_IDENTITY.displayVersion}</code> is connected to the FastAPI backend
        {health.model_version ? <> with Fake/Real model <code className="rounded bg-emerald-100 dark:bg-emerald-900/50 px-1 dark:bg-emerald-900">{health.model_version}</code></> : null}.
        {prod ? <> Module A achieved {(prod.accuracy * 100).toFixed(2)}% random-split accuracy</> : null}
        {rel ? <> and Module B (Relation) achieved {(rel.accuracy * 100).toFixed(2)}%</> : null}.
        Complete holdout metrics, publisher-grouped CV, calibration audits, and limitations are visible on the Methodology and Limitations pages.
      </p>
    </section>
  )
}

export default function About() {
  return (
    <div className="mx-auto max-w-4xl space-y-6" data-testid="about-page">
      <PageHeader
        eyebrow={`About Project · ${PROJECT_IDENTITY.displayVersion}`}
        title={PROJECT_IDENTITY.name}
        subtitle={PROJECT_IDENTITY.title}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip border border-indigo-200 bg-indigo-50 font-semibold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
              Version {PROJECT_IDENTITY.displayVersion}
            </span>
            <span className="chip border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              {PROJECT_IDENTITY.projectType}
            </span>
          </div>
        }
      />

      {/* 1. Project Introduction */}
      <section className="card p-6 sm:p-7" id="project-introduction">
        <p className="eyebrow">01 · Overview</p>
        <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">Project Introduction</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <strong className="text-slate-900 dark:text-slate-100">{PROJECT_IDENTITY.name}</strong> ({PROJECT_IDENTITY.title}) is an explainable, local-first machine learning system built as an undergraduate{' '}
          <strong className="font-semibold text-slate-800 dark:text-slate-200">{PROJECT_IDENTITY.projectType}</strong> for the{' '}
          {PROJECT_IDENTITY.department} at {PROJECT_IDENTITY.institution}. Bangla digital misinformation spreads through both fabricated news articles and misleading headlines disconnected from article bodies. {PROJECT_IDENTITY.name} processes headlines and full article text on local CPU hardware to deliver dual statistical predictions, token-level explanations, and calibrated uncertainty cautions without claiming independent factual verification.
        </p>
      </section>

      {/* 2. Project Objectives */}
      <section className="card p-6 sm:p-7" id="project-objectives">
        <p className="eyebrow">02 · Goals</p>
        <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">Project Objectives</h2>
        <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {PROJECT_OBJECTIVES.map((obj, index) => (
            <li
              key={obj}
              className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 dark:border-slate-700/80 dark:bg-slate-800/60"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-100 font-display text-xs font-bold text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                0{index + 1}
              </span>
              <span>{obj}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. Key Features */}
      <section className="card p-6 sm:p-7" id="key-features">
        <p className="eyebrow">03 · Capabilities</p>
        <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">Key Features</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {CORE_FEATURES.map((feat) => (
            <div key={feat.title} className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-700/80 dark:bg-slate-800/60">
              <p className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                  <Icon name="check" className="h-4 w-4" />
                </span>
                {feat.title}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{feat.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Technology Stack */}
      <section className="card p-6 sm:p-7" id="technology-stack">
        <p className="eyebrow">04 · Architecture</p>
        <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">Technology Stack</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {TECH_STACK.map((group) => (
            <div key={group.group} className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4 dark:border-slate-700 dark:bg-slate-800/40">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">{group.group}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <span key={item} className="chip border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Project Developer — Completely Separate From Academic Supervision */}
      <section
        id="project-developer"
        data-testid="developer-info-card"
        className="card border border-indigo-200/80 bg-white p-6 sm:p-7 dark:border-indigo-800/80 dark:bg-slate-900"
      >
        <p className="eyebrow">05 · Authorship &amp; Engineering</p>
        <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">Project Developer</h2>

        <div className="mt-4 flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-800/70">
          <div className="flex items-start gap-4">
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 font-display text-sm font-extrabold tracking-wide text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              RK
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {PROTECTED_DEVELOPER_ATTRIBUTION.name}
              </h3>
              <p className="mt-0.5 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                {PROTECTED_DEVELOPER_ATTRIBUTION.role}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {PROTECTED_DEVELOPER_ATTRIBUTION.responsibility}
              </p>
            </div>
          </div>

          <div
            data-testid="protected-developer-credit"
            className="shrink-0 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left sm:text-right dark:border-slate-700 dark:bg-slate-900"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {PROTECTED_DEVELOPER_ATTRIBUTION.creditLabel}
            </p>
            <p className="mt-0.5 font-display text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {PROTECTED_DEVELOPER_ATTRIBUTION.name}
            </p>
          </div>
        </div>
      </section>

      {/* 6. Academic Supervision — Completely Separate From Project Developer */}
      <section
        id="academic-supervision"
        data-testid="academic-supervision-section"
        className="card p-6 sm:p-7"
      >
        <p className="eyebrow">06 · Faculty Guidance</p>
        <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">Academic Supervision</h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Academic thesis guidance and methodological oversight provided under the {PROJECT_IDENTITY.department} FYDP framework.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {ACADEMIC_SUPERVISION.map((faculty) => (
            <article
              key={faculty.id}
              data-testid={`supervisor-card-${faculty.id}`}
              className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/70"
            >
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-300/80 bg-white font-display text-sm font-bold text-slate-700 shadow-xs dark:border-slate-600/80 dark:bg-slate-900 dark:text-slate-200"
              >
                {faculty.initials}
              </div>
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[0.7rem] font-bold uppercase tracking-wider text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  {faculty.academicRole}
                </span>
                <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {faculty.name}
                </h3>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  Designation: {faculty.designation}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {faculty.department}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {faculty.institution}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 7. Project Version and Institutional Information */}
      <section
        id="project-version-institution"
        data-testid="institutional-info-card"
        className="card p-6 sm:p-7"
      >
        <p className="eyebrow">07 · Institutional Record</p>
        <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          Project Version and Institutional Information
        </h2>

        <dl className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-700 dark:bg-slate-800/70">
          <div>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Project Name</dt>
            <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{PROJECT_IDENTITY.name}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Official Version</dt>
            <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
              {PROJECT_IDENTITY.displayVersion} ({PROJECT_IDENTITY.version})
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Project Type</dt>
            <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{PROJECT_IDENTITY.projectType}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Department</dt>
            <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{PROJECT_IDENTITY.department}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Institution</dt>
            <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{PROJECT_IDENTITY.institution}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Copyright Notice</dt>
            <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{PROJECT_IDENTITY.copyrightNotice}</dd>
          </div>
        </dl>

        <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Academic identification reflects the undergraduate course context within the {PROJECT_IDENTITY.department} at {PROJECT_IDENTITY.institution} and does not imply official institutional endorsement. Original code, UI design, and original project documentation remain {PROJECT_IDENTITY.copyrightNotice}
        </p>
      </section>

      {/* Dataset Attribution */}
      <section data-testid="dataset-attribution-card" className="card p-6 sm:p-7">
        <p className="eyebrow">Dataset Attribution</p>
        <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          {BRANDING.datasetAttribution.name}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Model training and holdout evaluations use the unmodified Bangla records from{' '}
          <strong className="text-slate-900 dark:text-slate-100">{BRANDING.datasetAttribution.name}</strong> ({BRANDING.datasetAttribution.source}).{' '}
          {BRANDING.datasetAttribution.creatorsNote} BanglaNewsGuard does not claim ownership over this third-party dataset.
        </p>
        <dl className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-4 dark:border-slate-700 dark:bg-slate-800/70">
          <div>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Dataset</dt>
            <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{BRANDING.datasetAttribution.name}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Source</dt>
            <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{BRANDING.datasetAttribution.source}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Official DOI</dt>
            <dd className="mt-0.5">
              <a
                href={BRANDING.datasetAttribution.url}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-indigo-700 underline-offset-2 hover:underline dark:text-indigo-300"
              >
                {BRANDING.datasetAttribution.doi}
              </a>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500 dark:text-slate-400">License</dt>
            <dd className="mt-0.5 font-semibold text-emerald-800 dark:text-emerald-300">{BRANDING.datasetAttribution.license}</dd>
          </div>
        </dl>
      </section>

      {/* AI Prediction Disclaimer */}
      <section
        data-testid="ai-disclaimer-card"
        className="card border border-amber-200 bg-amber-50/70 p-6 dark:border-amber-800 dark:bg-amber-950/60"
      >
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-amber-950 dark:text-amber-100">
          <Icon name="alert" className="h-5 w-5 text-amber-700 dark:text-amber-300" />
          AI Prediction Disclaimer
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-amber-950 dark:text-amber-100">{BRANDING.aiDisclaimer}</p>
      </section>

      {/* History & Privacy */}
      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">History &amp; Local Privacy Policy</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Submitted articles and predictions are saved strictly in a local SQLite database on the host running the backend (<code className="rounded bg-slate-100 px-1 dark:bg-slate-800">backend/data/app.db</code>). Individual or all history entries can be deleted from the History page, or history storage can be disabled cleanly with <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">BNG_HISTORY_ENABLED=0</code>.
        </p>
      </section>

      <StatusBox />
    </div>
  )
}
