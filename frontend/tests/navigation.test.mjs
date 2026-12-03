import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const FRONTEND_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function readSrc(relPath) {
  return fs.readFileSync(path.join(FRONTEND_DIR, 'src', relPath), 'utf8')
}

test('Home.jsx uses React Router Link for internal /dashboard navigation (no hard reload anchor)', () => {
  const home = readSrc('pages/Home.jsx')
  assert.match(home, /import\s+\{\s*Link\s*\}\s+from\s+['"]react-router-dom['"]/)
  assert.match(home, /<Link\s+to=["']\/dashboard["']/)
  assert.doesNotMatch(home, /<a\s+href=["']\/[^"']*["']/)
})

test('App.jsx defines /dashboard, /history, /analyze, and /result/:id routes', () => {
  const app = readSrc('App.jsx')
  for (const route of ['/', '/analyze', '/result/:id', '/dashboard', '/history', '/about']) {
    assert.ok(app.includes(`path="${route}"`), `Expected route ${route} in App.jsx`)
  }
})

test('Prediction percentage displays share formatConfidencePct consistently', () => {
  for (const file of ['components/ui.jsx', 'components/HistoryTable.jsx', 'pages/Dashboard.jsx']) {
    const code = readSrc(file)
    assert.ok(code.includes('formatConfidencePct'), `${file} must use shared formatConfidencePct`)
    assert.doesNotMatch(code, /Math\.round\([^)]*model_score\s*\*\s*100\)/)
  }
})
