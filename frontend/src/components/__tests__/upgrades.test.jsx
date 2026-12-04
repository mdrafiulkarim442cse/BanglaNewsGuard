import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { api } from '../../api/client'
import { LanguageProvider } from '../../i18n'
import { ThemeProvider } from '../../theme'
import HighlightedBanglaText, { XaiHighlightLegend } from '../HighlightedBanglaText'
import Analyzer from '../../pages/Analyzer'
import Dashboard from '../../pages/Dashboard'
import History from '../../pages/History'
import Result from '../../pages/Result'

function wrap(ui) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </LanguageProvider>
    </ThemeProvider>
  )
}

beforeEach(() => {
  localStorage.setItem('bng-lang', 'en')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('HighlightedBanglaText (Part 6 Inline XAI)', () => {
  it('renders positive, negative, and fallback cues without breaking Bangla conjuncts', () => {
    const features = [
      { token: 'H: ঢাকা', contribution: 0.412, direction: 'towards_predicted' },
      { token: 'আবহাওয়া', contribution: 0.35, direction: 'towards_predicted' },
      { token: 'ভাইরাল', contribution: -0.28, direction: 'against_predicted' },
      { token: 'অনুপস্থিত_শব্দ', contribution: 0.12, direction: 'towards_predicted' },
    ]
    render(
      wrap(
        <div>
          <XaiHighlightLegend />
          <HighlightedBanglaText text="ঢাকা মেট্রো" features={features} scope="headline" as="p" />
          <HighlightedBanglaText
            text="বাংলাদেশ আবহাওয়া অধিদপ্তর জানিয়েছে ভাইরাল গুজব নয়।"
            features={features}
            scope="content"
            showFallback
          />
        </div>,
      ),
    )

    expect(screen.getByTestId('xai-highlight-legend')).toBeInTheDocument()
    const headlineMark = screen.getByTestId('highlighted-bangla-headline').querySelector('mark')
    expect(headlineMark).toHaveTextContent('ঢাকা')
    expect(headlineMark).toHaveAttribute('data-xai-direction', 'towards_predicted')

    const contentEl = screen.getByTestId('highlighted-bangla-content')
    const marks = Array.from(contentEl.querySelectorAll('mark'))
    expect(marks.map((m) => m.textContent)).toEqual(['আবহাওয়া', 'ভাইরাল'])
    expect(marks[1]).toHaveAttribute('data-xai-direction', 'against_predicted')
    expect(contentEl.textContent).toContain('অধিদপ্তর')
    expect(contentEl.textContent).toContain('অনুপস্থিত_শব্দ')
  })
})

describe('History upgrades (Part 9 server filter/sort/export)', () => {
  it('wires server query params and privacy-safe export links', async () => {
    const spy = vi.spyOn(api, 'getHistory').mockResolvedValue({
      total: 1,
      items: [
        {
          id: 9,
          headline: 'ঢাকার আবহাওয়া',
          text_excerpt: 'আজ হালকা বৃষ্টি হতে পারে',
          prediction: 'real_like',
          display_label: 'সম্ভাব্য সত্য',
          model_score: 0.87,
          created_at: '2026-12-01T10:00:00Z',
        },
      ],
    })

    render(wrap(<History />))
    await waitFor(() => expect(screen.getByText('ঢাকার আবহাওয়া')).toBeInTheDocument())

    fireEvent.click(screen.getByTestId('history-filter-fake_like'))
    fireEvent.change(screen.getByTestId('history-sort-select'), { target: { value: 'score_desc' } })

    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({
          prediction: 'fake_like',
          sort: 'score_desc',
        }),
      ),
    )

    const csvLink = screen.getByTestId('history-export-csv')
    expect(csvLink.getAttribute('href')).toContain('format=csv')
    expect(csvLink.getAttribute('href')).toContain('include_content=false')
    expect(csvLink.getAttribute('href')).toContain('prediction=fake_like')
    expect(csvLink.getAttribute('href')).toContain('sort=score_desc')

    fireEvent.click(screen.getByTestId('history-export-include-content'))
    expect(screen.getByTestId('history-export-csv').getAttribute('href')).toContain('include_content=true')
  })
})

describe('Analyzer standalone relation mode (Part 12)', () => {
  it('calls POST /api/relation directly in standalone mode with experimental caveat', async () => {
    vi.spyOn(api, 'getHealth').mockResolvedValue({ status: 'ok', model_loaded: true })
    vi.spyOn(api, 'getSampleStatus').mockResolvedValue({
      fake_count: 0,
      real_count: 0,
      total_count: 0,
      fake_available: false,
      real_available: false,
    })
    const analyzeSpy = vi.spyOn(api, 'analyzeNews')
    const relSpy = vi.spyOn(api, 'analyzeRelation').mockResolvedValue({
      headline: 'শিরোনাম',
      relation: {
        prediction: 'related',
        display_label: 'সম্পর্কিত',
        model_score: 0.91,
        probabilities: { related: 0.91, unrelated: 0.09 },
        relation_assessment: 'Related',
        relation_assessment_bn: 'সম্পর্কিত',
        matched_terms: ['বৃষ্টি'],
        missing_terms: [],
        overlap: { sufficient_inputs: true, lexical_overlap_score: 0.72, word_overlap: 0.75, stem_overlap: 0.75, char3_overlap: 0.68 },
      },
      explanation_relation: { top_features: [{ token: 'বৃষ্টি', contribution: 0.34, direction: 'towards_predicted' }] },
      possible_mismatch_warning: { triggered: false },
    })

    render(wrap(<Analyzer />))
    await waitFor(() => expect(screen.getByTestId('mode-relation-only')).toBeInTheDocument())

    fireEvent.click(screen.getByTestId('mode-relation-only'))
    expect(screen.getByTestId('relation-mode-caveat')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Headline/i), { target: { value: 'ঢাকায় বৃষ্টি' } })
    fireEvent.change(screen.getByLabelText(/Complete News Content/i), { target: { value: 'ঢাকায় আজ সারাদিন বৃষ্টি হয়েছে।' } })
    fireEvent.click(screen.getByRole('button', { name: /Check Consistency/i }))

    await waitFor(() => expect(screen.getByTestId('standalone-relation-result')).toBeInTheDocument())
    expect(relSpy).toHaveBeenCalledTimes(1)
    expect(analyzeSpy).not.toHaveBeenCalled()
  })
})

describe('Result inline XAI integration (Part 6)', () => {
  it('renders submitted headline and content highlights from router state', () => {
    const fakeResult = {
      id: 1,
      prediction: 'real_like',
      display_label: 'সম্ভাব্য সত্য',
      model_score: 0.89,
      probabilities: { real_like: 0.89, fake_like: 0.11 },
      model: 'Logistic Regression',
      model_version: 'fake-real-v3-sigmoid',
      explanation_fake_real: {
        top_features: [
          { token: 'H: ঢাকায়', contribution: 0.42, direction: 'towards_predicted' },
          { token: 'বৃষ্টি', contribution: 0.31, direction: 'towards_predicted' },
        ],
      },
      uncertainty: { uncertain: false, reasons: [] },
    }
    render(
      <ThemeProvider>
        <LanguageProvider>
          <MemoryRouter
            initialEntries={[
              {
                pathname: '/result/1',
                state: {
                  result: fakeResult,
                  submitted: {
                    headline: 'ঢাকায় ভারী বৃষ্টি',
                    content: 'আজ রাজধানীতে বৃষ্টি হয়েছে।',
                  },
                },
              },
            ]}
          >
            <Result />
          </MemoryRouter>
        </LanguageProvider>
      </ThemeProvider>,
    )
    const card = screen.getByTestId('submitted-record-card')
    expect(card).toBeInTheDocument()
    const marks = Array.from(card.querySelectorAll('mark'))
    expect(marks.map((m) => m.textContent)).toEqual(['ঢাকায়', 'বৃষ্টি'])
  })
})

describe('Dashboard lightweight SVG Donut (Part 10)', () => {
  it('renders accessible inline SVG prediction split chart', async () => {
    vi.spyOn(api, 'getStatistics').mockResolvedValue({
      total_analyses: 12,
      fake_like: 5,
      real_like: 7,
      average_model_score: 0.81,
    })
    vi.spyOn(api, 'getHistory').mockResolvedValue({ total: 0, items: [] })

    render(wrap(<Dashboard />))
    const chartImg = await screen.findByRole('img', { name: /Fake-like 5 \(42%\), Real-like 7 \(58%\)/i })
    expect(chartImg).toBeInTheDocument()
  })
})
