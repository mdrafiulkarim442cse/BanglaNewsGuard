import { Link } from 'react-router-dom'
import {
  BRANDING,
  PROJECT_IDENTITY,
  PROTECTED_DEVELOPER_ATTRIBUTION,
} from '../config/branding'

export default function Footer() {
  return (
    <footer
      data-testid="app-footer"
      className="relative mt-10 border-t border-slate-800/80 bg-ink-950 text-slate-300"
    >
      <div
        className="h-px w-full bg-gradient-to-r from-transparent via-indigo-400/60 to-transparent"
        aria-hidden="true"
      />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="max-w-lg space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-display text-base font-extrabold tracking-tight text-white">
                {PROJECT_IDENTITY.name} {PROJECT_IDENTITY.displayVersion}
              </span>
              <span className="rounded-md border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 text-xs font-semibold text-indigo-200">
                FYDP · CSE
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-200">
              {PROJECT_IDENTITY.title}
            </p>
            <p className="text-xs text-slate-400">
              {PROJECT_IDENTITY.department} · {PROJECT_IDENTITY.institution}
            </p>
          </div>

          <div className="space-y-1 text-sm sm:text-right">
            <p
              className="text-xs font-medium text-slate-400"
              data-testid="footer-credit-label"
            >
              {PROTECTED_DEVELOPER_ATTRIBUTION.creditLabel}
            </p>
            <p
              className="font-display text-base font-bold text-white"
              data-testid="footer-developer-name"
            >
              {PROTECTED_DEVELOPER_ATTRIBUTION.name}
            </p>
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-xs text-slate-400 sm:justify-end"
            >
              <Link to="/analyze" className="transition hover:text-white">Analyzer</Link>
              <Link to="/methodology" className="transition hover:text-white">Methodology</Link>
              <Link to="/limitations" className="transition hover:text-white">Limitations</Link>
              <Link to="/references" className="transition hover:text-white">Dataset &amp; References</Link>
              <Link to="/about" className="transition hover:text-white">About Project</Link>
            </nav>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-slate-800/90 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>{PROJECT_IDENTITY.copyrightNotice}</p>
          <p className="text-slate-400">
            Dataset: {BRANDING.datasetAttribution.name} ({BRANDING.datasetAttribution.license}) · ML predictions are not independent fact verification.
          </p>
        </div>
      </div>
    </footer>
  )
}
