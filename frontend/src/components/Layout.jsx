import { NavLink, Outlet } from 'react-router-dom'
import { useLang } from '../i18nContext'
import { useTheme } from '../themeContext'

export default function Layout() {
  const { t, toggle, lang } = useLang()
  const { theme, resolvedTheme, cycleTheme } = useTheme()
  const links = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/analyze', label: t('nav.analyzer') },
    { to: '/methodology', label: t('nav.methodology') },
    { to: '/limitations', label: t('nav.limitations') },
    { to: '/references', label: t('nav.references') },
    { to: '/dashboard', label: t('nav.dashboard') },
    { to: '/history', label: t('nav.history') },
    { to: '/about', label: t('nav.about') },
    { to: '/settings', label: t('nav.settings') },
  ]
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/60 bg-white/80 shadow-[0_1px_0_rgba(15,23,42,0.04),0_8px_24px_-16px_rgba(79,70,229,0.25)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85 dark:shadow-[0_1px_0_rgba(0,0,0,0.4),0_8px_24px_-16px_rgba(0,0,0,0.6)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <NavLink to="/" className="group flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-lg font-extrabold text-white shadow-lg shadow-indigo-600/30 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3" aria-hidden="true">বা</span>
            <span className="leading-tight">
              <span className="block font-display text-[1.05rem] font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                Bangla<span className="text-gradient">NewsGuard</span>
              </span>
              <span className="block text-[0.7rem] font-medium tracking-wide text-slate-500 dark:text-slate-400">বাংলা ভুয়া খবর শনাক্তকরণ · ML</span>
            </span>
          </NavLink>
          <nav aria-label="Main" className="flex flex-wrap items-center gap-1 rounded-2xl bg-slate-100/80 p-1 dark:bg-slate-800/80">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 hover:shadow-sm dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Theme: ${theme} (currently ${resolvedTheme}). Activate to change theme.`}
              title={`Theme: ${theme}`}
              data-testid="theme-toggle"
              className="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-bold text-slate-700 dark:text-slate-200 shadow-sm transition hover:bg-slate-50 dark:hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <span aria-hidden="true" className="inline-block align-[-2px]">
                {resolvedTheme === 'dark' ? (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" /></svg>
                ) : (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" /></svg>
                )}
              </span>
              {' '}
              <span className="capitalize">{theme}</span>
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={lang === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন'}
              className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {t('nav.language')}
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>
      <footer className="relative mt-8 overflow-hidden bg-ink-950 text-slate-400 dark:bg-slate-950 dark:text-slate-400">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400 to-transparent" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[36rem] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>
              <span className="font-display font-bold text-white">BanglaNewsGuard</span>
              {' · '}{t('footer.tag')}
            </p>
            <p className="text-slate-500 dark:text-slate-400">{t('footer.note')}</p>
          </div>
          <div className="flex flex-col gap-1 border-t border-white/10 pt-4 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p>{t('footer.credit')}</p>
            <p>{t('footer.copyright')}</p>
            <p>{t('footer.version')}</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
