// About Project — structured academic FYDP overview, objectives, features,
// stack, separated Project Developer and Academic Supervision credits,
// institutional version details, dataset attribution, AI disclaimer, and live API status.
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import SignalLens from '../components/SignalLens'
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

import { useLang } from '../i18nContext'

function StatusBox() {
  const { lang, t } = useLang()
  const isBn = lang === 'bn'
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
      else setError(m.reason?.message || t('model.backendUnavailable'))
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [t])

  if (loading) {
    return (
      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('about.statusCheckingTitle')}</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">{t('about.statusCheckingBody')}</p>
      </section>
    )
  }

  if (!health) {
    return (
      <section className="rounded-2xl border border-[#B84F55]/35 bg-[#FDECEC]/85 p-6 shadow-xs dark:border-[#F07178]/40 dark:bg-[#2B1218]/80">
        <h2 className="font-display text-lg font-bold text-[#7F1D1D] dark:text-[#FECACA]">{t('about.statusOfflineTitle')}</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#7F1D1D] dark:text-[#FCA5A5]">
          {isBn ? (
            <>
              ফ্রন্টএন্ড ({PROJECT_IDENTITY.displayVersion}) চলছে, কিন্তু 127.0.0.1:8000-এ FastAPI ব্যাকএন্ডের সাথে সংযোগ পাওয়া যাচ্ছে না
              {error ? <> ({error})</> : null}। লোকাল সার্ভার চালু করতে{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs dark:bg-[#142238]">npm.cmd run dev</code> বা{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs dark:bg-[#142238]">start.bat</code> চালিয়ে পাতাটি রিফ্রেশ করুন।
            </>
          ) : (
            <>
              The frontend is running ({PROJECT_IDENTITY.displayVersion}), but it cannot reach the FastAPI backend on 127.0.0.1:8000
              {error ? <> ({error})</> : null}.
              Start the local servers via <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs dark:bg-[#142238]">npm.cmd run dev</code> or{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs dark:bg-[#142238]">start.bat</code>, then refresh this page.
            </>
          )}
        </p>
      </section>
    )
  }

  if (metrics?.status === 'no_model' || health.model_loaded === false) {
    return (
      <section className="rounded-2xl border border-[#B7791F]/35 bg-[#FEF6E7]/85 p-6 shadow-xs dark:border-[#F2B65D]/40 dark:bg-[#231B12]/80">
        <h2 className="font-display text-lg font-bold text-[#78350F] dark:text-[#F2B65D]">{t('about.statusNoModelTitle')}</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#78350F] dark:text-[#F5D6A0]">
          {isBn ? (
            <>
              FastAPI ব্যাকএন্ড ({health.app_version || PROJECT_IDENTITY.displayVersion}) সচল আছে, কিন্তু{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs dark:bg-[#142238]">ml/artifacts/</code> ফোল্ডারে কোনো সিরিয়ালাইজড পাইপলাইন পাওয়া যায়নি। বিশ্লেষণ সক্রিয় করতে{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs dark:bg-[#142238]">data/raw/</code> ফোল্ডারে BanglaFakeNews2025 v3 রেখে{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs dark:bg-[#142238]">python -m ml.experiments</code> চালান।
            </>
          ) : (
            <>
              The FastAPI backend ({health.app_version || PROJECT_IDENTITY.displayVersion}) is reachable, but no serialized pipeline was found in{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs dark:bg-[#142238]">ml/artifacts/</code>. Run{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs dark:bg-[#142238]">python -m ml.experiments</code> with BanglaFakeNews2025 v3 inside{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs dark:bg-[#142238]">data/raw/</code> to enable analysis.
            </>
          )}
        </p>
      </section>
    )
  }

  const calRand = metrics?.evaluation?.calibration?.calibration_comparison?.platt_sigmoid?.random_test
  const prod = calRand || metrics?.evaluation?.fake_real?.splits?.random_stratified?.logreg_reg_tuned
  const rel = metrics?.evaluation?.relation?.splits?.random_stratified?.logreg_relation
  const ver = health.app_version || PROJECT_IDENTITY.displayVersion
  const modelPart = health.model_version ? t('about.statusModelPart', { model: health.model_version }) : ''
  const modAPart = prod ? t('about.statusModAPart', { acc: `${(prod.accuracy * 100).toFixed(2)}%` }) : ''
  const modBPart = rel ? t('about.statusModBPart', { acc: `${(rel.accuracy * 100).toFixed(2)}%` }) : ''

  return (
    <section className="rounded-2xl border border-[#25866E]/30 bg-[#EBF7F4]/80 p-6 shadow-xs dark:border-[#34C79B]/35 dark:bg-[#0E2923]/75">
      <h2 className="font-display text-lg font-bold text-[#145344] dark:text-[#34C79B]">{t('about.statusOkTitle')}</h2>
      <p className="mt-3 text-sm leading-relaxed text-[#145344] dark:text-[#A7F3D0]">
        {t('about.statusOkBody', { version: ver, modelPart, modAPart, modBPart })}
      </p>
    </section>
  )
}

export default function About() {
  const { lang, t } = useLang()
  const isBn = lang === 'bn'
  const stackKeys = ['about.stack1', 'about.stack2', 'about.stack3']

  return (
    <div className="mx-auto max-w-4xl space-y-6" data-testid="about-page">
      <PageHeader
        eyebrow={t('about.eyebrow', { version: PROJECT_IDENTITY.displayVersion })}
        title={isBn ? t('brand.name') : PROJECT_IDENTITY.name}
        subtitle={isBn ? t('brand.projectTitle') : PROJECT_IDENTITY.title}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip border border-[#167C83]/30 bg-[#EAF7F8] font-semibold text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
              {t('about.versionChip', { version: PROJECT_IDENTITY.displayVersion })}
            </span>
            <span className="chip border border-[#DFE6EF] bg-white text-[#172B43] dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#EDF3FA]">
              {isBn ? t('brand.projectType') : PROJECT_IDENTITY.projectType}
            </span>
          </div>
        }
      />

      {/* 1. Project Introduction */}
      <section className="card relative overflow-hidden p-6 sm:p-7" id="project-introduction">
        <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_180px]">
          <div>
            <p className="eyebrow">{t('about.sec1.eyebrow')}</p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
              {isBn ? t('about.sec1.title') : <>Project Introduction</>}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
              {isBn ? (
                t('about.sec1.body', {
                  title: t('brand.projectTitle'),
                  institution: t('brand.institution'),
                  department: t('brand.department'),
                  projectType: t('brand.projectType'),
                })
              ) : (
                <>
                  <strong className="text-[#172B43] dark:text-[#EDF3FA]">{PROJECT_IDENTITY.name}</strong> ({PROJECT_IDENTITY.title}) is an explainable, local-first machine learning system built as an undergraduate{' '}
                  <strong className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">{PROJECT_IDENTITY.projectType}</strong> for the{' '}
                  {PROJECT_IDENTITY.department} at {PROJECT_IDENTITY.institution}. Bangla digital misinformation spreads through both fabricated news articles and misleading headlines disconnected from article bodies. {PROJECT_IDENTITY.name} processes headlines and full article text on local CPU hardware to deliver dual statistical predictions, token-level explanations, and calibrated uncertainty cautions without claiming independent factual verification.
                </>
              )}
            </p>
          </div>
          <div className="hidden justify-center md:flex">
            <SignalLens variant="compact" decorative />
          </div>
        </div>
      </section>

      {/* 2. Project Objectives */}
      <section className="card p-6 sm:p-7" id="project-objectives">
        <p className="eyebrow">{t('about.sec2.eyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {isBn ? t('about.sec2.title') : <>Project Objectives</>}
        </h2>
        <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          {PROJECT_OBJECTIVES.map((obj, index) => (
            <li
              key={obj}
              className="flex items-start gap-3 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] px-4 py-3 dark:border-[#2A3C53] dark:bg-[#0B1422]/75"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#167C83]/25 bg-[#EAF7F8] font-mono text-xs font-bold tabular-nums text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                0{index + 1}
              </span>
              <span>{isBn ? t(`about.obj${index + 1}`) : obj}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. Key Features */}
      <section className="card p-6 sm:p-7" id="key-features">
        <p className="eyebrow">{t('about.sec3.eyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {isBn ? t('about.sec3.title') : <>Key Features</>}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {CORE_FEATURES.map((feat, index) => (
            <div key={feat.title} className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]/75">
              <p className="flex items-center gap-2 font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#167C83]/25 bg-[#EAF7F8] text-[#167C83] dark:border-[#42C8D3]/30 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]">
                  <Icon name="check" className="h-4 w-4" />
                </span>
                {isBn ? t(`about.feat${index + 1}.title`) : feat.title}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
                {isBn ? t(`about.feat${index + 1}.desc`) : feat.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Technology Stack */}
      <section className="card p-6 sm:p-7" id="technology-stack">
        <p className="eyebrow">{t('about.sec4.eyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {isBn ? t('about.sec4.title') : <>Technology Stack</>}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {TECH_STACK.map((group, index) => (
            <div key={group.group} className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]/75">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#167C83] dark:text-[#42C8D3]">
                {isBn ? t(stackKeys[index]) : group.group}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <span key={item} className="chip border border-[#DFE6EF] bg-white text-[#172B43] dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#EDF3FA]">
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
        className="card border-[#167C83]/35 p-6 dark:border-[#42C8D3]/35 sm:p-7"
      >
        <p className="eyebrow">{t('about.sec5.eyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {isBn ? t('about.sec5.title') : <>Project Developer</>}
        </h2>

        <div className="mt-4 flex flex-col justify-between gap-5 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-5 sm:flex-row sm:items-center dark:border-[#2A3C53] dark:bg-[#0B1422]/75">
          <div className="flex items-start gap-4">
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#167C83]/30 bg-[#EAF7F8] font-display text-sm font-extrabold tracking-wide text-[#167C83] dark:border-[#42C8D3]/35 dark:bg-[#42C8D3]/15 dark:text-[#42C8D3]"
            >
              RK
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-extrabold text-[#172B43] dark:text-[#EDF3FA]">
                {PROTECTED_DEVELOPER_ATTRIBUTION.name}
              </h3>
              <p className="mt-0.5 text-sm font-semibold text-[#167C83] dark:text-[#42C8D3]">
                {isBn ? t('about.devRole') : PROTECTED_DEVELOPER_ATTRIBUTION.role}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
                {isBn ? t('about.devResponsibility') : PROTECTED_DEVELOPER_ATTRIBUTION.responsibility}
              </p>
            </div>
          </div>

          <div
            data-testid="protected-developer-credit"
            className="shrink-0 rounded-xl border border-[#DFE6EF] bg-white px-4 py-3 text-left sm:text-right dark:border-[#2A3C53] dark:bg-[#142238]"
          >
            <p className="text-xs font-medium text-[#63748A] dark:text-[#A4B3C5]">
              {isBn ? t('about.devCreditLabel') : PROTECTED_DEVELOPER_ATTRIBUTION.creditLabel}
            </p>
            <p className="mt-0.5 font-display text-sm font-extrabold text-[#172B43] dark:text-[#EDF3FA]">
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
        <p className="eyebrow">{t('about.sec6.eyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {isBn ? t('about.sec6.title') : <>Academic Supervision</>}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          {t('about.supIntro', { department: isBn ? t('brand.department') : PROJECT_IDENTITY.department })}
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {ACADEMIC_SUPERVISION.map((faculty) => (
            <article
              key={faculty.id}
              data-testid={`supervisor-card-${faculty.id}`}
              className="flex items-start gap-4 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]/75"
            >
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#DFE6EF] bg-white font-display text-sm font-bold text-[#172B43] shadow-xs dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#EDF3FA]"
              >
                {faculty.initials}
              </div>
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center rounded-full border border-[#DFE6EF] bg-white px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[#5978D8] dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#8097FF]">
                  {isBn
                    ? (faculty.id === 'supervisor' ? t('about.supRoleSupervisor') : t('about.supRoleCoSupervisor'))
                    : faculty.academicRole}
                </span>
                <h3 className="font-display text-base font-extrabold text-[#172B43] dark:text-[#EDF3FA]">
                  {faculty.name}
                </h3>
                <p className="text-xs font-medium text-[#172B43] dark:text-[#EDF3FA]">
                  {t('about.supDesignationLabel')} {isBn ? t('about.supLecturer') : faculty.designation}
                </p>
                <p className="text-xs text-[#63748A] dark:text-[#A4B3C5]">
                  {isBn ? t('brand.department') : faculty.department}
                </p>
                <p className="text-xs text-[#63748A] dark:text-[#A4B3C5]">
                  {isBn ? t('brand.institution') : faculty.institution}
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
        <p className="eyebrow">{isBn ? t('about.sec7.eyebrow') : '07 · Institutional Record'}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {isBn ? t('about.sec7.title') : 'Project Version and Institutional Information'}
        </h2>

        <dl className="mt-4 grid gap-3 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 text-xs sm:grid-cols-2 lg:grid-cols-3 dark:border-[#2A3C53] dark:bg-[#0B1422]/75">
          <div>
            <dt className="font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('about.recName')}</dt>
            <dd className="mt-0.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">{isBn ? t('brand.name') : PROJECT_IDENTITY.name}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('about.recVersion')}</dt>
            <dd className="mt-0.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">
              {PROJECT_IDENTITY.displayVersion} ({PROJECT_IDENTITY.version})
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('about.recType')}</dt>
            <dd className="mt-0.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">{isBn ? t('brand.projectType') : PROJECT_IDENTITY.projectType}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('about.recDept')}</dt>
            <dd className="mt-0.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">{isBn ? t('brand.department') : PROJECT_IDENTITY.department}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('about.recInst')}</dt>
            <dd className="mt-0.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">{isBn ? t('brand.institution') : PROJECT_IDENTITY.institution}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('about.recCopy')}</dt>
            <dd className="mt-0.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">{isBn ? t('brand.copyright') : PROJECT_IDENTITY.copyrightNotice}</dd>
          </div>
        </dl>

        <p className="mt-3 text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          {t('about.recNote', {
            department: isBn ? t('brand.department') : PROJECT_IDENTITY.department,
            institution: isBn ? t('brand.institution') : PROJECT_IDENTITY.institution,
            copy: isBn ? t('brand.copyright') : PROJECT_IDENTITY.copyrightNotice,
          })}
        </p>
      </section>

      {/* Dataset Attribution */}
      <section data-testid="dataset-attribution-card" className="card p-6 sm:p-7">
        <p className="eyebrow">{t('about.dsEyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {BRANDING.datasetAttribution.name}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          {t('about.dsBody', {
            name: BRANDING.datasetAttribution.name,
            source: BRANDING.datasetAttribution.source,
            creators: isBn ? t('about.dsCreators') : BRANDING.datasetAttribution.creatorsNote,
          })}
        </p>
        <dl className="mt-4 grid gap-3 rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 text-xs sm:grid-cols-4 dark:border-[#2A3C53] dark:bg-[#0B1422]/75">
          <div>
            <dt className="font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('about.dsFieldDataset')}</dt>
            <dd className="mt-0.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">{BRANDING.datasetAttribution.name}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('about.dsFieldSource')}</dt>
            <dd className="mt-0.5 font-semibold text-[#172B43] dark:text-[#EDF3FA]">{BRANDING.datasetAttribution.source}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('about.dsFieldDoi')}</dt>
            <dd className="mt-0.5">
              <a
                href={BRANDING.datasetAttribution.url}
                target="_blank"
                rel="noreferrer"
                className="break-all font-semibold text-[#167C83] underline-offset-2 hover:underline dark:text-[#42C8D3]"
              >
                {BRANDING.datasetAttribution.doi}
              </a>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#63748A] dark:text-[#A4B3C5]">{t('about.dsFieldLicense')}</dt>
            <dd className="mt-0.5 font-semibold text-[#25866E] dark:text-[#34C79B]">{BRANDING.datasetAttribution.license}</dd>
          </div>
        </dl>
      </section>

      {/* AI Prediction Disclaimer */}
      <section
        data-testid="ai-disclaimer-card"
        className="rounded-2xl border border-[#B7791F]/30 bg-[#FEF6E7]/85 p-6 dark:border-[#F2B65D]/35 dark:bg-[#231B12]/75"
      >
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#78350F] dark:text-[#F2B65D]">
          <Icon name="alert" className="h-5 w-5 text-[#B7791F] dark:text-[#F2B65D]" />
          {t('about.aiTitle')}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#78350F] dark:text-[#F5D6A0]">
          {isBn ? t('about.aiBody') : BRANDING.aiDisclaimer}
        </p>
      </section>

      {/* History & Privacy */}
      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">{t('about.privacyTitle')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          {isBn ? (
            <>
              জমা দেওয়া সংবাদ ও ফলাফল কেবল আপনার ব্যাকএন্ড হোস্টের লোকাল SQLite ডাটাবেজে (<code className="rounded bg-[#F0F4F8] px-1.5 py-0.5 font-mono text-xs dark:bg-[#0B1422]">backend/data/app.db</code>) সংরক্ষিত থাকে। ইতিহাস পাতা থেকে একক বা সব রেকর্ড মুছে ফেলা যায়, অথবা <code className="rounded bg-[#F0F4F8] px-1.5 py-0.5 font-mono text-xs dark:bg-[#0B1422]">BNG_HISTORY_ENABLED=0</code> সেট করে সংরক্ষণ বন্ধ রাখা যায়।
            </>
          ) : (
            <>
              Submitted articles and predictions are saved strictly in a local SQLite database on the host running the backend (<code className="rounded bg-[#F0F4F8] px-1.5 py-0.5 font-mono text-xs dark:bg-[#0B1422]">backend/data/app.db</code>). Individual or all history entries can be deleted from the History page, or history storage can be disabled cleanly with <code className="rounded bg-[#F0F4F8] px-1.5 py-0.5 font-mono text-xs dark:bg-[#0B1422]">BNG_HISTORY_ENABLED=0</code>.
            </>
          )}
        </p>
      </section>

      <StatusBox />
    </div>
  )
}
