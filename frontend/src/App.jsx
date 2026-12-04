import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { LoadingSpinner } from './components/ui'
import Home from './pages/Home'
import { LanguageProvider } from './i18n'
import { useLang } from './i18nContext'
import { ThemeProvider } from './theme'

const Analyzer = lazy(() => import('./pages/Analyzer'))
const Result = lazy(() => import('./pages/Result'))
const Methodology = lazy(() => import('./pages/Methodology'))
const Limitations = lazy(() => import('./pages/Limitations'))
const References = lazy(() => import('./pages/References'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const History = lazy(() => import('./pages/History'))
const About = lazy(() => import('./pages/About'))
const Settings = lazy(() => import('./pages/Settings'))
const NotFound = lazy(() => import('./pages/NotFound'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function LocalizedFallback() {
  const { t } = useLang()
  return <LoadingSpinner label={t('common.loadingPage')} />
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter>
        <ScrollToTop />
        <Suspense fallback={<LocalizedFallback />}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/analyze" element={<Analyzer />} />
              <Route path="/result/:id" element={<Result />} />
              <Route path="/history/:id" element={<Result />} />
              <Route path="/methodology" element={<Methodology />} />
              <Route path="/limitations" element={<Limitations />} />
              <Route path="/references" element={<References />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/history" element={<History />} />
              <Route path="/about" element={<About />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </LanguageProvider>
    </ThemeProvider>
  )
}
