import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../../App'

async function renderAt(path) {
  window.history.pushState({}, '', path)
  return render(<App />)
}

describe('app navigation and routing', () => {
  beforeEach(() => {
    localStorage.clear()
    // A defaults to Bangla; these routing tests exercise the English
    // mode, where nav labels and page titles read in English.
    localStorage.setItem('bng-lang', 'en')
    document.documentElement.classList.remove('dark')
  })

  afterEach(() => {
    window.history.pushState({}, '', '/')
    localStorage.clear()
  })

  it('renders the brand and all nav links on the home page, including Settings', async () => {
    renderAt('/')
    // The header brand splits "Bangla" / "NewsGuard" across nested spans
    // (gradient on "NewsGuard") and its link name also carries the tagline,
    // so match it by regex.
    expect(screen.getByRole('link', { name: /BanglaNewsGuard/ })).toBeInTheDocument()
    // A's Footer also links to Analyzer/Methodology/… so scope the nav
    // check to the header nav (aria-label "Main").
    const mainNav = screen.getByRole('navigation', { name: 'Main' })
    for (const label of ['Home', 'Analyzer', 'Methodology', 'Limitations', 'References', 'Dashboard', 'History', 'About', 'Settings']) {
      expect(within(mainNav).getByRole('link', { name: label })).toBeInTheDocument()
    }
    // Footer branding is present on every page. A renders the credit as
    // two lines (label + developer name) and shows display version v1.0.
    expect(screen.getByTestId('footer-credit-label')).toHaveTextContent('Designed & Developed by')
    expect(screen.getByTestId('footer-developer-name')).toHaveTextContent('Md. Rafiul Karim')
    expect(screen.getByText('© 2026 Md. Rafiul Karim. All rights reserved.')).toBeInTheDocument()
    expect(screen.getByText('BanglaNewsGuard v1.0')).toBeInTheDocument()
  })

  it('routes to /settings and shows theme, language and app-info sections', async () => {
    renderAt('/settings')
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Theme' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Language' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'App information' })).toBeInTheDocument()
    expect(screen.getByText('v1.0.0')).toBeInTheDocument()
    // Theme choices are radio options.
    expect(screen.getByRole('radio', { name: /Light/ })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Dark/ })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /System/ })).toBeInTheDocument()
  })

  it('routes to /analyze and shows the English analyzer title', async () => {
    renderAt('/analyze')
    expect(await screen.findByRole('heading', { name: 'News Analyzer' })).toBeInTheDocument()
  })

  it('routes to /about and shows the developer credit and version', async () => {
    renderAt('/about')
    expect(await screen.findByRole('heading', { name: 'BanglaNewsGuard' })).toBeInTheDocument()
    expect(screen.getByTestId('protected-developer-credit')).toHaveTextContent('Designed & Developed by')
    expect(screen.getAllByText('Md. Rafiul Karim').length).toBeGreaterThan(0)
    expect(screen.getByText('Version v1.0')).toBeInTheDocument()
    expect(screen.getByText('v1.0 (1.0.0)')).toBeInTheDocument()
  })

  it('has a working theme toggle in the header', async () => {
    renderAt('/')
    const toggle = await screen.findByTestId('theme-toggle')
    // jsdom does not apply the CSS `capitalize` class, so match case-insensitively.
    expect(toggle).toHaveTextContent(/system/i)
    fireEvent.click(toggle)
    expect(toggle).toHaveTextContent(/light/i)
    expect(localStorage.getItem('bng-theme')).toBe('light')
    fireEvent.click(toggle)
    expect(toggle).toHaveTextContent(/dark/i)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('shows a not-found page for an unknown route', async () => {
    renderAt('/no-such-page')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})
