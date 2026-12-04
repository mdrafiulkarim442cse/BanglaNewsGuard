import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import {
  ConfidenceBar,
  EmptyState,
  ErrorBanner,
  ExplanationCard,
  LoadingSpinner,
  RelationCard,
  ResultCard,
  StatCard,
} from '../ui'

const fakeResult = {
  prediction: 'fake_like',
  display_label: 'সম্ভাব্য ভুয়া',
  model_score: 0.943,
  probabilities: { real: 0.057, fake: 0.943 },
  model: 'Logistic Regression',
  model_version: 'fake-real-v3-sigmoid',
  model_calibration_method: 'sigmoid',
  prediction_status: 'Normal prediction',
  disclaimer: 'This is an automated ML prediction, not independent fact verification.',
  requires_verification: true,
}

const realResult = {
  ...fakeResult,
  prediction: 'real_like',
  display_label: 'সম্ভাব্য সত্য',
  model_score: 0.912,
  probabilities: { real: 0.912, fake: 0.088 },
}

describe('shared UI components', () => {
  it('renders a StatCard with its label and value', () => {
    render(<StatCard label="Total analyses" value={42} sub="All time" tone="indigo" icon="chart" />)
    expect(screen.getByText('Total analyses')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('All time')).toBeInTheDocument()
  })

  it('renders a LoadingSpinner with the given label and status role', () => {
    render(<LoadingSpinner label="Loading dashboard…" />)
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByText('Loading dashboard…')).toBeInTheDocument()
  })

  it('renders an EmptyState with title and message', () => {
    render(
      <MemoryRouter>
        <EmptyState title="No analyses yet" message="Analyze your first article." />
      </MemoryRouter>,
    )
    expect(screen.getByText('No analyses yet')).toBeInTheDocument()
    expect(screen.getByText('Analyze your first article.')).toBeInTheDocument()
  })

  it('renders an ErrorBanner and calls onRetry when the retry button is clicked', () => {
    const onRetry = vi.fn()
    render(<ErrorBanner title="History unavailable" message="Backend is down." onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText('History unavailable')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Try again'))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('renders a ConfidenceBar with the model score as a percentage', () => {
    render(<ConfidenceBar score={0.912} />)
    expect(screen.getByText('91.2%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '91')
  })

  it('caps the displayed confidence at 99.9% for near-certain scores', () => {
    render(<ConfidenceBar score={0.999} />)
    expect(screen.getByTestId('confidence-pct-label')).toHaveTextContent('99.9%')
  })
})

describe('ResultCard rendering', () => {
  it('renders a fake-like result with its display label, probabilities and model version', () => {
    render(
      <MemoryRouter>
        <ResultCard result={fakeResult} modelName="Logistic Regression" />
      </MemoryRouter>,
    )
    expect(screen.getByText('সম্ভাব্য ভুয়া')).toBeInTheDocument()
    expect(screen.getByText(/Fake-like/)).toBeInTheDocument()
    // 94.3% appears twice: the confidence label and the P (Fake) bar.
    expect(screen.getAllByText('94.3%')).toHaveLength(2)
    expect(screen.getByTestId('confidence-pct-label')).toHaveTextContent('94.3%')
    expect(screen.getByText(/fake-real-v3-sigmoid/)).toBeInTheDocument()
    expect(screen.getByText(/Calibrated: sigmoid/)).toBeInTheDocument()
  })

  it('renders a real-like result with the real label', () => {
    render(
      <MemoryRouter>
        <ResultCard result={realResult} modelName="Logistic Regression" />
      </MemoryRouter>,
    )
    expect(screen.getByText('সম্ভাব্য সত্য')).toBeInTheDocument()
    expect(screen.getByText(/Real-like/)).toBeInTheDocument()
    // 91.2% appears twice: the confidence label and the P (Real) bar.
    expect(screen.getAllByText('91.2%')).toHaveLength(2)
    expect(screen.getByTestId('confidence-pct-label')).toHaveTextContent('91.2%')
  })

  it('shows the extreme-confidence note for scores of 0.95 and above', () => {
    render(
      <MemoryRouter>
        <ResultCard result={{ ...fakeResult, model_score: 0.97 }} modelName="Logistic Regression" />
      </MemoryRouter>,
    )
    expect(screen.getByTestId('extreme-confidence-note')).toBeInTheDocument()
  })

  it('shows the disclaimer that the prediction is not fact verification', () => {
    render(
      <MemoryRouter>
        <ResultCard result={fakeResult} modelName="Logistic Regression" />
      </MemoryRouter>,
    )
    expect(screen.getByText(/not independent fact verification/)).toBeInTheDocument()
  })
})

describe('RelationCard and ExplanationCard rendering', () => {
  it('renders the relation triage and overlap details', () => {
    const relation = {
      relation_model_prediction: 'related',
      relation_assessment: 'Related',
      relation_assessment_bn: 'সম্পর্কিত',
      display_label: 'সম্পর্কিত',
      model_score: 0.98,
      probabilities: { related: 0.98, unrelated: 0.02 },
      overlap: {
        sufficient_inputs: true,
        lexical_overlap_score: 0.62,
        word_overlap: 0.6,
        stem_overlap: 0.65,
        char3_overlap: 0.55,
        matched_terms: ['ঢাকা', 'বৃষ্টি'],
        missing_terms: ['বন্যা'],
      },
    }
    render(<RelationCard relation={relation} mismatchWarning={null} />)
    expect(screen.getAllByText('Related').length).toBeGreaterThan(0)
    // "Related" appears in the triage badge, header heading, assessment line and P (Related) bar.
    expect(screen.getAllByText(/Related/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Matched headline terms/)).toBeInTheDocument()
  })

  it('renders influential-word chips from an explanation', () => {
    const explanation = {
      top_features: [
        { token: 'ভুয়া', contribution: 0.42, direction: 'towards_predicted' },
        { token: 'সত্য', contribution: -0.18, direction: 'against_predicted' },
      ],
    }
    render(
      <ExplanationCard
        title="Explanation: which words influenced the model"
        explanation={explanation}
        note="These words influenced the model’s decision."
      />,
    )
    expect(screen.getByText('ভুয়া')).toBeInTheDocument()
    expect(screen.getByText('সত্য')).toBeInTheDocument()
    expect(screen.getByText('Pushed toward this prediction')).toBeInTheDocument()
    expect(screen.getByText('Pushed against this prediction')).toBeInTheDocument()
  })

  it('renders nothing when an explanation has no features', () => {
    const { container } = render(
      <ExplanationCard title="Explanation" explanation={{ top_features: [] }} note="note" />,
    )
    expect(container).toBeEmptyDOMElement()
  })
})
