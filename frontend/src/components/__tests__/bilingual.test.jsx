import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Layout from '../Layout'
import About from '../../pages/About'
import Home from '../../pages/Home'
import Settings from '../../pages/Settings'
import Analyzer from '../../pages/Analyzer'
import Dashboard from '../../pages/Dashboard'
import History from '../../pages/History'
import Limitations from '../../pages/Limitations'
import References from '../../pages/References'
import { LanguageProvider } from '../../i18n'
import { ThemeProvider } from '../../theme'
import { buildOfflineNewsPreview, NEWS_TRANSLATION_STORAGE_KEY } from '../../utils/newsTranslator'

function mockApiFetch() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
    const u = String(url)
    let payload = {}
    if (u.includes('/health')) {
      payload = { status: 'ok', service: 'BanglaNewsGuard', app_version: 'v1.0', model_loaded: true, model: 'Logistic Regression', model_version: 'fake-real-v3-sigmoid' }
    } else if (u.includes('/statistics')) {
      payload = { total_analyses: 4, fake_like: 2, real_like: 2, average_model_score: 0.91, last_analyzed_at: '2026-12-01T10:00:00Z' }
    } else if (u.includes('/history')) {
      payload = { items: [], total: 0 }
    } else if (u.includes('/samples/status')) {
      payload = { fake_available: true, real_available: true, fake_count: 2000, real_count: 2000, fake_source: 'excel', real_source: 'excel' }
    } else if (u.includes('/model/metrics')) {
      payload = {
        status: 'ok',
        evaluation: {
          calibration: { calibration_comparison: { platt_sigmoid: { random_test: { accuracy: 0.954 } } } },
          relation: { splits: { random_stratified: { logreg_relation: { accuracy: 0.9862 } } } },
        },
      }
    }
    return Promise.resolve(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
  })
}

function renderWithAppShell(initialPath = '/about') {
  return render(
    <ThemeProvider>
      <LanguageProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/analyze" element={<Analyzer />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/history" element={<History />} />
              <Route path="/limitations" element={<Limitations />} />
              <Route path="/references" element={<References />} />
              <Route path="/about" element={<About />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </LanguageProvider>
    </ThemeProvider>,
  )
}

describe('Complete global bilingual UI switching and independent news translation', () => {
  beforeEach(() => {
    localStorage.clear()
    mockApiFetch()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('translates the entire About page and Footer into Bangla in bn mode and back to English when switched', async () => {
    renderWithAppShell('/about')

    await waitFor(() => {
      expect(screen.getByText('প্রকল্প পরিচিতি')).toBeInTheDocument()
    })

    // All 7 About sections + paragraphs + developer + supervision + institutional card + footer in Bangla
    expect(screen.getByText('প্রকল্পের উদ্দেশ্য')).toBeInTheDocument()
    expect(screen.getByText('মূল বৈশিষ্ট্য')).toBeInTheDocument()
    expect(screen.getByText('প্রযুক্তি স্ট্যাক')).toBeInTheDocument()
    expect(screen.getByText('প্রজেক্ট ডেভেলপার')).toBeInTheDocument()
    expect(screen.getByText('একাডেমিক তত্ত্বাবধান')).toBeInTheDocument()
    expect(screen.getByText('প্রকল্পের সংস্করণ ও প্রাতিষ্ঠানিক বিবরণ')).toBeInTheDocument()
    expect(screen.getByText('এআই পূর্বাভাস সতর্কবার্তা')).toBeInTheDocument()
    expect(screen.getByText(/স্নাতক পর্যায়ের একটি/)).toBeInTheDocument()

    // No English About headings lingering in Bangla mode
    expect(screen.queryByText('Project Introduction')).not.toBeInTheDocument()
    expect(screen.queryByText('Academic Supervision')).not.toBeInTheDocument()
    expect(screen.queryByText('Designed & Developed by')).not.toBeInTheDocument()

    // Footer uses Bangla navigation links and attribution label
    const footer = screen.getByTestId('app-footer')
    expect(footer).toHaveTextContent('নকশা ও উন্নয়নে')
    expect(footer).toHaveTextContent('ডেটাসেট ও তথ্যসূত্র')
    expect(footer).toHaveTextContent('প্রজেক্ট পরিচিতি')

    // Switch globally to English without reload
    fireEvent.click(screen.getByRole('button', { name: 'Switch to English' }))

    await waitFor(() => {
      expect(screen.getByText('Project Introduction')).toBeInTheDocument()
    })
    expect(screen.getByText('Project Objectives')).toBeInTheDocument()
    expect(screen.getByText('Key Features')).toBeInTheDocument()
    expect(screen.getByText('Technology Stack')).toBeInTheDocument()
    expect(screen.getByText('Project Developer')).toBeInTheDocument()
    expect(screen.getByText('Academic Supervision')).toBeInTheDocument()
    expect(screen.getByText('Project Version and Institutional Information')).toBeInTheDocument()
    expect(screen.getByText('AI Prediction Disclaimer')).toBeInTheDocument()
    expect(screen.queryByText('প্রকল্প পরিচিতি')).not.toBeInTheDocument()
    expect(footer).toHaveTextContent('Designed & Developed by')
    expect(localStorage.getItem('bng-lang')).toBe('en')
  })

  it('persists News Content Translation independently from global UI language and defaults to Never Translate', async () => {
    renderWithAppShell('/settings')

    await waitFor(() => {
      expect(screen.getByTestId('news-translation-group')).toBeInTheDocument()
    })

    const neverRadio = screen.getByRole('radio', { name: /Never Translate/i })
    const enToBnRadio = screen.getByRole('radio', { name: /English → Bangla/i })
    const bnToEnRadio = screen.getByRole('radio', { name: /Bangla → English/i })

    expect(neverRadio).toBeChecked()
    expect(localStorage.getItem(NEWS_TRANSLATION_STORAGE_KEY)).toBe('never')

    // Explicitly pick Bangla -> English news content translation
    fireEvent.click(bnToEnRadio)
    expect(bnToEnRadio).toBeChecked()
    expect(localStorage.getItem(NEWS_TRANSLATION_STORAGE_KEY)).toBe('bn-to-en')

    // Toggle UI language bn <-> en: News Content Translation must remain completely untouched
    fireEvent.click(screen.getByRole('button', { name: 'Switch to English' }))
    await waitFor(() => {
      expect(localStorage.getItem('bng-lang')).toBe('en')
    })
    expect(screen.getByRole('radio', { name: /Bangla → English/i })).toBeChecked()
    expect(localStorage.getItem(NEWS_TRANSLATION_STORAGE_KEY)).toBe('bn-to-en')

    fireEvent.click(enToBnRadio)
    expect(localStorage.getItem(NEWS_TRANSLATION_STORAGE_KEY)).toBe('en-to-bn')
  })

  it('keeps Analyzer input text verbatim regardless of UI language and only builds optional previews when news translation != never', async () => {
    localStorage.setItem('bng-lang', 'bn')
    localStorage.setItem(NEWS_TRANSLATION_STORAGE_KEY, 'never')
    renderWithAppShell('/analyze')

    const headlineInput = await screen.findByLabelText(/বাংলা সংবাদের শিরোনাম/i)
    const sampleHeadline = 'ঢাকায় আজ ভারী বৃষ্টি হয়েছে'
    fireEvent.change(headlineInput, { target: { value: sampleHeadline } })

    // Never Translate produces no preview block and leaves input text untouched
    expect(screen.queryByTestId('analyzer-news-translation-preview')).not.toBeInTheDocument()
    expect(buildOfflineNewsPreview(sampleHeadline, 'never')).toBeNull()

    // Switch UI to English — submitted headline stays identical in Bangla
    fireEvent.click(screen.getByRole('button', { name: 'Switch to English' }))
    await waitFor(() => {
      expect(screen.getByText('News Analyzer')).toBeInTheDocument()
    })
    expect(screen.getByDisplayValue(sampleHeadline)).toBeInTheDocument()

    // Offline preview helper produces readable keyword preview when enabled without mutating original
    const preview = buildOfflineNewsPreview('বাংলাদেশ ক্রিকেট দল আজ ম্যাচ জিতেছে', 'bn-to-en')
    expect(preview).toContain('bangladesh')
    expect(preview).toContain('cricket')
  })

  it('renders Limitations, References, Home, Dashboard, and History without leaking raw i18n keys', async () => {
    for (const path of ['/', '/limitations', '/references', '/dashboard', '/history']) {
      localStorage.setItem('bng-lang', 'bn')
      const { container, unmount } = renderWithAppShell(path)
      await waitFor(() => {
        expect(container.textContent.trim().length).toBeGreaterThan(40)
      })
      expect(container.textContent).not.toMatch(/\b(?:nav|home|analyzer|result|dashboard|history|methodology|limitations|references|about|settings|footer|tone)\.[a-zA-Z0-9_]+\b/)
      unmount()
    }
  })
})
