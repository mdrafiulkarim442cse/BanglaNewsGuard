import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { PROJECT_IDENTITY } from '../config/branding'
import { useLang } from '../i18nContext'
import { useTheme } from '../themeContext'
import Footer from './Footer'

const NAV_PATHS = {
  home: 'M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25',
  analyzer: 'M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z',
  methodology: 'M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z',
  limitations: 'M12 9v3.75m9.303 3.376c-.866 1.5-.217 3.374-1.948 3.374H4.645c-1.73 0-2.813-1.874-1.948-3.374L10.051 3.378c.866-1.5 3.032-1.5 3.898 0l7.354 12.748zM12 15.75h.007v.008H12v-.008z',
  references: 'M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25',
  dashboard: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z',
  history: 'M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z',
  about: 'M4.26 10.147a60.438 60.438 0 00-.491 6.347A48.62 48.62 0 0112 20.904a48.62 48.62 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.636 50.636 0 00-2.658-.813A59.906 59.906 0 0112 3.493a59.903 59.903 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5',
  settings: 'M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
}

function NavIcon({ name }) {
  return (
    <svg className="h-[18px] w-[18px] shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={NAV_PATHS[name]} />
    </svg>
  )
}

export default function Layout() {
  const { t, toggle, lang } = useLang()
  const { theme, resolvedTheme, cycleTheme } = useTheme()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const location = useLocation()

  const links = [
    { to: '/', label: t('nav.home'), icon: 'home', end: true },
    { to: '/analyze', label: t('nav.analyzer'), icon: 'analyzer' },
    { to: '/methodology', label: t('nav.methodology'), icon: 'methodology' },
    { to: '/limitations', label: t('nav.limitations'), icon: 'limitations' },
    { to: '/references', label: t('nav.references'), icon: 'references' },
    { to: '/dashboard', label: t('nav.dashboard'), icon: 'dashboard' },
    { to: '/history', label: t('nav.history'), icon: 'history' },
    { to: '/about', label: t('nav.about'), icon: 'about' },
    { to: '/settings', label: t('nav.settings'), icon: 'settings' },
  ]

  const activeLink = links.find((l) => (l.end ? location.pathname === l.to : location.pathname.startsWith(l.to)))
  const currentTitle = activeLink?.label
    || (location.pathname.startsWith('/result/') || location.pathname.startsWith('/history/')
      ? t('result.title')
      : PROJECT_IDENTITY.name)

  return (
    <div className="bng-ambient-backdrop flex min-h-screen flex-col lg:flex-row">
      {/* Left Sidebar Navigation (260px on desktop, slide-down/toggleable panel on < lg) */}
      <aside
        className={`${
          mobileNavOpen ? 'flex' : 'hidden lg:flex'
        } w-full shrink-0 flex-col justify-between border-b border-[#DFE6EF] bg-white/95 backdrop-blur-md dark:border-[#2A3C53] dark:bg-[#142238]/95 lg:sticky lg:top-0 lg:h-screen lg:w-[260px] lg:border-b-0 lg:border-r`}
      >
        <div className="flex flex-col gap-5 overflow-y-auto p-4">
          <NavLink
            to="/"
            onClick={() => setMobileNavOpen(false)}
            className="group flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-[#F0F4F8] dark:hover:bg-[#1A2B42]"
          >
            <span
              className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#167C83]/30 bg-gradient-to-br from-[#167C83]/15 via-[#24A8B4]/10 to-[#5978D8]/15 font-bengali text-base font-bold text-[#167C83] shadow-xs dark:border-[#42C8D3]/35 dark:from-[#42C8D3]/20 dark:to-[#8097FF]/20 dark:text-[#42C8D3]"
              aria-hidden="true"
            >
              <span className="absolute inset-1 rounded-lg border border-[#167C83]/20 dark:border-[#42C8D3]/20" />
              বা
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-[1.02rem] font-extrabold tracking-tight text-[#172B43] dark:text-[#EDF3FA]">
                Bangla<span className="text-[#167C83] dark:text-[#42C8D3]">NewsGuard</span>
              </span>
              <span className="block truncate font-mono text-xs text-[#63748A] dark:text-[#A4B3C5]">
                {t('brand.fydpResearch')}
              </span>
            </span>
          </NavLink>

          <nav aria-label="Main" className="flex flex-col gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'border border-[#167C83]/25 bg-[#167C83]/10 font-semibold text-[#167C83] dark:border-[#42C8D3]/25 dark:bg-[#42C8D3]/14 dark:text-[#42C8D3]'
                      : 'border border-transparent text-[#63748A] hover:bg-[#F0F4F8] hover:text-[#172B43] dark:text-[#A4B3C5] dark:hover:bg-[#1A2B42] dark:hover:text-[#EDF3FA]'
                  }`
                }
              >
                <NavIcon name={l.icon} />
                <span className="truncate">{l.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden border-t border-[#DFE6EF] p-4 text-xs dark:border-[#2A3C53] lg:flex lg:flex-col lg:gap-0.5">
          <span className="font-semibold text-[#172B43] dark:text-[#EDF3FA]">
            {lang === 'bn' ? t('brand.institution') : PROJECT_IDENTITY.institution}
          </span>
          <span className="text-[#63748A] dark:text-[#A4B3C5]">
            {t('brand.deptThesis')}
          </span>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-[#DFE6EF] bg-[#F5F7FB]/85 px-4 backdrop-blur-md dark:border-[#2A3C53] dark:bg-[#0B1422]/85 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label={t('nav.toggleMenu')}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DFE6EF] bg-white text-[#172B43] transition-colors hover:bg-[#F0F4F8] dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#EDF3FA] dark:hover:bg-[#1A2B42] lg:hidden"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d={mobileNavOpen ? 'M6 18L18 6M6 6l12 12' : 'M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5'} />
              </svg>
            </button>
            <div className="min-w-0">
              <span className="block truncate font-display text-sm font-bold text-[#172B43] dark:text-[#EDF3FA] sm:text-base">
                {currentTitle}
              </span>
              <span className="block truncate text-xs text-[#63748A] dark:text-[#A4B3C5] lg:hidden">
                {t('brand.mobileSub')}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={t('theme.toggleAria', { theme: t(`theme.${theme}`), resolved: t(`theme.${resolvedTheme}`) })}
              title={t('theme.toggleTitle', { theme: t(`theme.${theme}`) })}
              data-testid="theme-toggle"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFE6EF] bg-white px-3 text-xs font-semibold text-[#172B43] transition-colors duration-150 hover:border-[#167C83]/40 hover:bg-[#F0F4F8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167C83] dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#EDF3FA] dark:hover:border-[#42C8D3]/40 dark:hover:bg-[#1A2B42] dark:focus-visible:ring-[#42C8D3] sm:text-sm"
            >
              <span aria-hidden="true" className="inline-block align-[-2px]">
                {resolvedTheme === 'dark' ? (
                  <svg className="h-4 w-4 text-[#42C8D3]" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" /></svg>
                ) : (
                  <svg className="h-4 w-4 text-[#167C83]" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" /></svg>
                )}
              </span>
              <span>{t(`theme.${theme}`)}</span>
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={lang === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন'}
              className="inline-flex h-10 items-center rounded-xl bg-[#167C83] px-3.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#116268] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167C83] dark:bg-[#42C8D3] dark:text-[#0B1422] dark:hover:bg-[#4ADBE5] dark:focus-visible:ring-[#42C8D3] sm:text-sm"
            >
              {t('nav.language')}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  )
}
