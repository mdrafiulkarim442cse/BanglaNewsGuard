import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LanguageProvider } from '../../i18n'
import { useLang } from '../../i18nContext'

function Probe() {
  const { t, toggle, lang } = useLang()
  return (
    <div>
      <p data-testid="lang">{lang}</p>
      <p data-testid="sub">{t('analyzer.sub')}</p>
      <p data-testid="nav-analyzer">{t('nav.analyzer')}</p>
      <p data-testid="analyzer-title">{t('analyzer.title')}</p>
      <p data-testid="result-title">{t('result.title')}</p>
      <p data-testid="result-fake-real">{t('result.fakeReal')}</p>
      <p data-testid="result-explanation">{t('result.explanation')}</p>
      <p data-testid="dashboard-subtitle">{t('dashboard.subtitle')}</p>
      <p data-testid="settings-desc">{t('settings.themeDesc')}</p>
      <button type="button" onClick={toggle}>toggle language</button>
    </div>
  )
}

// User-provided news text must pass through the language system untouched.
function HeadlineProbe({ headline }) {
  const { lang } = useLang()
  return <p data-testid="headline" data-lang={lang}>{headline}</p>
}

describe('language switcher', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('defaults to Bangla and shows Bangla supporting text', () => {
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    )
    expect(screen.getByTestId('lang')).toHaveTextContent('bn')
    expect(screen.getByTestId('sub')).toHaveTextContent('বাংলা সংবাদ লিখুন')
  })

  it('toggles to English, translates supporting text, and persists the choice', () => {
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    )
    fireEvent.click(screen.getByText('toggle language'))
    expect(screen.getByTestId('lang')).toHaveTextContent('en')
    expect(screen.getByTestId('sub')).toHaveTextContent('Paste Bangla news')
    expect(localStorage.getItem('bng-lang')).toBe('en')
  })

  it('restores the persisted language on a fresh mount', () => {
    localStorage.setItem('bng-lang', 'en')
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    )
    expect(screen.getByTestId('lang')).toHaveTextContent('en')
    expect(screen.getByTestId('sub')).toHaveTextContent('Paste Bangla news')
  })

  // A (v1.0.0) is Bangla-first: nav labels and page/section headings
  // translate into Bangla in bn mode and read in English in en mode.
  // (B's English-title policy does not apply here.)
  it('translates nav labels and page headings into Bangla in Bangla mode, English after toggle', () => {
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    )
    expect(screen.getByTestId('lang')).toHaveTextContent('bn')
    expect(screen.getByTestId('nav-analyzer')).toHaveTextContent('বিশ্লেষক')
    expect(screen.getByTestId('analyzer-title')).toHaveTextContent('সংবাদ বিশ্লেষক')
    expect(screen.getByTestId('result-title')).toHaveTextContent('বিশ্লেষণের ফলাফল')
    expect(screen.getByTestId('result-fake-real')).toHaveTextContent('ভুয়া / সত্য মূল্যায়ন')
    expect(screen.getByTestId('result-explanation')).toHaveTextContent(
      'ব্যাখ্যা: কোন শব্দগুলো প্রভাব ফেলেছে',
    )
    fireEvent.click(screen.getByText('toggle language'))
    expect(screen.getByTestId('nav-analyzer')).toHaveTextContent('Analyzer')
    expect(screen.getByTestId('analyzer-title')).toHaveTextContent('News Analyzer')
    expect(screen.getByTestId('result-title')).toHaveTextContent('Analysis Result')
    expect(screen.getByTestId('result-fake-real')).toHaveTextContent('Fake / Real Assessment')
    expect(screen.getByTestId('result-explanation')).toHaveTextContent(
      'Explanation: which words influenced the model',
    )
  })

  it('translates supporting text on the Dashboard and Settings pages', () => {
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    )
    expect(screen.getByTestId('dashboard-subtitle')).toHaveTextContent('ব্যাকএন্ড API থেকে সরাসরি')
    expect(screen.getByTestId('settings-desc')).toHaveTextContent('অ্যাপের রঙের ধরন')
    fireEvent.click(screen.getByText('toggle language'))
    expect(screen.getByTestId('dashboard-subtitle')).toHaveTextContent('Live numbers from the backend API')
    expect(screen.getByTestId('settings-desc')).toHaveTextContent('Choose the app colour scheme')
  })

  it('never translates user-provided news headlines', () => {
    const headline = 'ঢাকায় আজ ভারী বৃষ্টি হয়েছে'
    const { rerender } = render(
      <LanguageProvider>
        <HeadlineProbe headline={headline} />
      </LanguageProvider>,
    )
    expect(screen.getByTestId('headline')).toHaveTextContent(headline)
    // Switch the UI to English: the headline must stay byte-identical.
    localStorage.setItem('bng-lang', 'en')
    rerender(
      <LanguageProvider>
        <HeadlineProbe headline={headline} />
      </LanguageProvider>,
    )
    expect(screen.getByTestId('headline')).toHaveTextContent(headline)
  })
})
