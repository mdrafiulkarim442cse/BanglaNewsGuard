#!/usr/bin/env node
/**
 * Cross-platform project CLI for BanglaNewsGuard.
 *
 * Allows a fresh user to extract the ZIP and run just:
 *   npm.cmd run setup
 *   npm.cmd run dev
 * without juggling multiple terminals or manual .venv activation.
 */
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const IS_WIN = process.platform === 'win32'
const NPM = IS_WIN ? 'npm.cmd' : 'npm'
const VENV_DIR = path.join(ROOT, '.venv')
const VENV_PY = IS_WIN
  ? path.join(VENV_DIR, 'Scripts', 'python.exe')
  : path.join(VENV_DIR, 'bin', 'python')

function runSync(cmd, args, opts = {}) {
  const useCmdWrapper = IS_WIN && cmd.toLowerCase().endsWith('.cmd')
  const bin = useCmdWrapper ? 'cmd.exe' : cmd
  const finalArgs = useCmdWrapper ? ['/d', '/s', '/c', cmd, ...args] : args
  const res = spawnSync(bin, finalArgs, {
    cwd: ROOT,
    stdio: 'inherit',
    ...opts,
  })
  if (res.error) throw res.error
  return res.status ?? 1
}

function findSystemPython() {
  const candidates = IS_WIN
    ? [['python', ['--version']], ['py', ['-3', '--version']]]
    : [['python3', ['--version']], ['python', ['--version']]]
  for (const [cmd, args] of candidates) {
    const res = spawnSync(cmd, args, { cwd: ROOT, stdio: 'ignore' })
    if (res.status === 0) return cmd === 'py' ? ['py', ['-3']] : [cmd, []]
  }
  return null
}

function checkHealth(url = 'http://127.0.0.1:8000/api/health') {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 2000 }, (res) => {
      res.resume()
      resolve(res.statusCode === 200)
    })
    req.on('error', () => resolve(false))
    req.on('timeout', () => {
      req.destroy()
      resolve(false)
    })
  })
}

async function waitForHealth(timeoutMs = 45000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (await checkHealth()) return true
    await new Promise((r) => setTimeout(r, 700))
  }
  return false
}

function killTree(child) {
  if (!child || child.killed || child.pid == null) return
  if (IS_WIN) {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  } else {
    try { child.kill('SIGTERM') } catch { /* ignore */ }
  }
}

function cmdSetup() {
  console.log('=== BanglaNewsGuard Setup ===')
  if (!fs.existsSync(VENV_PY)) {
    const py = findSystemPython()
    if (!py) {
      console.error('ERROR: Python 3.12+ not found on PATH. Install Python and retry.')
      process.exit(1)
    }
    console.log('1/3 Creating Python virtual environment (.venv)...')
    const [pyCmd, pyPrefix] = py
    if (runSync(pyCmd, [...pyPrefix, '-m', 'venv', '.venv']) !== 0) process.exit(1)
  } else {
    console.log('1/3 Python .venv already exists.')
  }

  const probe = spawnSync(
    VENV_PY,
    ['-c', 'import fastapi, uvicorn, sqlalchemy, sklearn, joblib, pandas, openpyxl'],
    { cwd: ROOT, stdio: 'ignore' },
  )
  if (probe.status !== 0) {
    console.log('2/3 Installing Python dependencies (ml/requirements.txt + backend/requirements.txt)...')
    if (
      runSync(VENV_PY, [
        '-m', 'pip', 'install', '--disable-pip-version-check',
        '-r', path.join('ml', 'requirements.txt'),
        '-r', path.join('backend', 'requirements.txt'),
      ]) !== 0
    ) {
      process.exit(1)
    }
  } else {
    console.log('2/3 Python runtime packages already installed.')
  }

  console.log('3/3 Installing frontend packages (frontend/node_modules)...')
  const npmStatus = runSync(NPM, ['--prefix', 'frontend', 'install'])
  if (npmStatus !== 0) process.exit(npmStatus)

  console.log('\nSetup complete! Start the full app with:\n  npm.cmd run dev   (Windows)\n  npm run dev       (Linux/macOS)')
}

async function cmdDev() {
  let backendChild = null
  const alreadyUp = await checkHealth()
  if (alreadyUp) {
    console.log('Backend already running on http://127.0.0.1:8000')
  } else {
    if (!fs.existsSync(VENV_PY)) {
      console.error('ERROR: Python .venv is missing. Run "npm.cmd run setup" first.')
      process.exit(1)
    }
    console.log('Starting FastAPI backend + loading ML models on http://127.0.0.1:8000 ...')
    backendChild = spawn(
      VENV_PY,
      ['-m', 'uvicorn', 'backend.app.main:app', '--host', '127.0.0.1', '--port', '8000'],
      { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] },
    )
    backendChild.stderr.on('data', (chunk) => {
      const line = chunk.toString()
      if (/error|traceback|uvicorn running/i.test(line)) process.stderr.write(`[backend] ${line}`)
    })
    backendChild.on('exit', (code) => {
      if (code && code !== 0) console.error(`[backend] exited with code ${code}`)
    })
    const ready = await waitForHealth(45000)
    if (!ready) {
      console.error('ERROR: Backend failed to respond at http://127.0.0.1:8000/api/health')
      killTree(backendChild)
      process.exit(1)
    }
    console.log('Backend ready! API docs: http://127.0.0.1:8000/docs')
  }

  console.log('Starting frontend on http://127.0.0.1:5173 ... (Press Ctrl+C to stop both)')
  const frontendBin = IS_WIN ? 'cmd.exe' : NPM
  const frontendArgs = IS_WIN
    ? ['/d', '/s', '/c', NPM, '--prefix', 'frontend', 'run', 'dev']
    : ['--prefix', 'frontend', 'run', 'dev']
  const frontendChild = spawn(frontendBin, frontendArgs, {
    cwd: ROOT,
    stdio: 'inherit',
  })

  const cleanup = () => {
    killTree(frontendChild)
    killTree(backendChild)
  }
  process.on('SIGINT', () => { cleanup(); process.exit(0) })
  process.on('SIGTERM', () => { cleanup(); process.exit(0) })

  frontendChild.on('exit', (code) => {
    killTree(backendChild)
    process.exit(code ?? 0)
  })
}

function cmdPython(args) {
  const py = fs.existsSync(VENV_PY) ? VENV_PY : (findSystemPython()?.[0] || 'python')
  process.exit(runSync(py, args))
}

const sub = process.argv[2]
if (sub === 'setup') {
  cmdSetup()
} else if (sub === 'dev') {
  await cmdDev()
} else if (sub === 'test') {
  const py = fs.existsSync(VENV_PY) ? VENV_PY : (findSystemPython()?.[0] || 'python')
  const pyStatus = runSync(py, ['-m', 'pytest', '-v'])
  if (pyStatus !== 0) process.exit(pyStatus)
  const nodeStatus = runSync(NPM, ['--prefix', 'frontend', 'run', 'test'])
  if (nodeStatus !== 0) process.exit(nodeStatus)
  process.exit(runSync(NPM, ['--prefix', 'frontend', 'run', 'test:vitest']))
} else if (sub === 'integration') {
  cmdPython(['scripts/run_integration_tests.py'])
} else {
  console.log('Usage: node scripts/cli.mjs <setup|dev|test|integration>')
  process.exit(1)
}
