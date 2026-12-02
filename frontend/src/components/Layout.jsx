import { NavLink, Outlet } from 'react-router-dom'
import { useLang } from '../i18nContext'

export default function Layout() {
  const { t, toggle, lang } = useLang()
  const links = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/analyze', label: t('nav.analyzer') },
    { to: '/methodology', label: t('nav.methodology') },
    { to: '/limitations', label: t('nav.limitations') },
    { to: '/references', label: t('nav.references') },
    { to: '/dashboard', label: t('nav.dashboard') },
    { to: '/history', label: t('nav.history') },
    { to: '/about', label: t('nav.about') },
  ]
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/60 bg-white/80 shadow-[0_1px_0_rgba(15,23,42,0.04),0_8px_24px_-16px_rgba(79,70,229,0.25)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <NavLink to="/" className="group flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-lg font-extrabold text-white shadow-lg shadow-indigo-600/30 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3" aria-hidden="true">বা</span>
            <span className="leading-tight">
              <span className="block font-display text-[1.05rem] font-extrabold tracking-tight text-slate-900">
                Bangla<span className="text-gradient">NewsGuard</span>
              </span>
              <span className="block text-[0.7rem] font-medium tracking-wide text-slate-500">বাংলা ভুয়া খবর শনাক্তকরণ · ML</span>
            </span>
          </NavLink>
          <nav aria-label="Main" className="flex flex-wrap items-center gap-1 rounded-2xl bg-slate-100/80 p-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-sm'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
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
      <footer className="relative mt-8 overflow-hidden bg-ink-950 text-slate-400">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400 to-transparent" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[36rem] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <span className="font-display font-bold text-white">BanglaNewsGuard</span>
            {' · '}{t('footer.tag')}
          </p>
          <p className="text-slate-500">{t('footer.note')}</p>
        </div>
      </footer>
    </div>
  )
}
