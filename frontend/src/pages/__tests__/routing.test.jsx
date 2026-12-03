import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../../App'

async function renderAt(path) {
  window.history.pushState({}, '', path)
  return render(<App />)
}

describe('app navigation and routing', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })

  afterEach(() => {
    window.history.pushState({}, '', '/')
    localStorage.clear()
  })

  it('renders the brand and all nav links on the home page, including Settings', async () => {
    renderAt('/')
    expect(await screen.findByText('BanglaNewsGuard', { selector: 'span' })).toBeInTheDocument()
    for (const label of ['Home', 'Analyzer', 'Methodology', 'Limitations', 'References', 'Dashboard', 'History', 'About', 'Settings']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
    }
    // Footer branding is present on every page.
    expect(screen.getByText('Designed & Developed by Md. Rafiul Karim')).toBeInTheDocument()
    expect(screen.getByText('© 2026 Md. Rafiul Karim. All rights reserved.')).toBeInTheDocument()
    expect(screen.getByText('Version v1.0.0')).toBeInTheDocument()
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
    expect(await screen.findByRole('heading', { name: 'About BanglaNewsGuard' })).toBeInTheDocument()
    expect(screen.getAllByText('Designed & Developed by Md. Rafiul Karim').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Version v1.0.0').length).toBeGreaterThan(0)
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
