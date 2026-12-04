import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const FRONTEND_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ROOT_DIR = path.resolve(FRONTEND_DIR, '..')

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8')
}

async function loadBrandingModule() {
  const brandingJsonRaw = readRepoFile('branding.json')
  const brandingSrc = readRepoFile('frontend/src/config/branding.js')
  const transformed = brandingSrc.replace(
    /import\s+([A-Za-z_$][\w$]*)\s+from\s+['"][^'"]*branding\.json['"][^\n]*/,
    (_, ident) => `const ${ident} = ${brandingJsonRaw};`,
  )
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(transformed, 'utf8').toString('base64')}`
  return import(moduleUrl)
}

test('PROTECTED_DEVELOPER_ATTRIBUTION is immutable and preserves exact locked wording', async () => {
  const { PROTECTED_DEVELOPER_ATTRIBUTION } = await loadBrandingModule()
  assert.ok(Object.isFrozen(PROTECTED_DEVELOPER_ATTRIBUTION))
  assert.equal(PROTECTED_DEVELOPER_ATTRIBUTION.creditLabel, 'Designed & Developed by')
  assert.equal(PROTECTED_DEVELOPER_ATTRIBUTION.name, 'Md. Rafiul Karim')
  assert.equal(PROTECTED_DEVELOPER_ATTRIBUTION.role, 'Student & Project Developer')
  assert.match(PROTECTED_DEVELOPER_ATTRIBUTION.responsibility, /\S+/)
})

test('PROJECT_IDENTITY defines official FYDP institutional and version metadata', async () => {
  const {
    PROJECT_IDENTITY,
    BRANDING,
    PROJECT_OBJECTIVES,
    CORE_FEATURES,
    TECH_STACK,
  } = await loadBrandingModule()

  assert.ok(Object.isFrozen(PROJECT_IDENTITY))
  assert.equal(PROJECT_IDENTITY.name, 'BanglaNewsGuard')
  assert.equal(
    PROJECT_IDENTITY.title,
    'An Explainable Machine Learning-Based Bangla Fake News Detection System',
  )
  assert.equal(PROJECT_IDENTITY.institution, 'Daffodil International University')
  assert.equal(PROJECT_IDENTITY.department, 'Department of Computer Science and Engineering (CSE)')
  assert.equal(PROJECT_IDENTITY.projectType, 'Final Year Design Project (FYDP)')
  assert.equal(PROJECT_IDENTITY.displayVersion, 'v1.0')
  assert.equal(PROJECT_IDENTITY.copyrightNotice, '© 2026 Md. Rafiul Karim. All rights reserved.')
  assert.equal(BRANDING.developerName, 'Md. Rafiul Karim')
  assert.ok(PROJECT_OBJECTIVES.length >= 4)
  assert.ok(CORE_FEATURES.length >= 6)
  assert.ok(TECH_STACK.length >= 3)
})

test('ACADEMIC_SUPERVISION defines separated neutral faculty credits with zero title prefixes', async () => {
  const { ACADEMIC_SUPERVISION } = await loadBrandingModule()

  assert.ok(Object.isFrozen(ACADEMIC_SUPERVISION))
  assert.equal(ACADEMIC_SUPERVISION.length, 2)

  const [supervisor, coSupervisor] = ACADEMIC_SUPERVISION
  assert.equal(supervisor.id, 'supervisor')
  assert.equal(supervisor.name, 'Nazia Nuzhat')
  assert.equal(supervisor.designation, 'Lecturer')
  assert.equal(supervisor.academicRole, 'Supervisor')

  assert.equal(coSupervisor.id, 'co-supervisor')
  assert.equal(coSupervisor.name, 'Chayti Saha')
  assert.equal(coSupervisor.designation, 'Lecturer')
  assert.equal(coSupervisor.academicRole, 'Co-Supervisor')

  for (const person of ACADEMIC_SUPERVISION) {
    assert.ok(Object.isFrozen(person))
    assert.doesNotMatch(person.name, /^(Ms\.|Mr\.|Mrs\.|Dr\.|Prof\.)\s/i)
    assert.doesNotMatch(person.academicRole, /Developer/i)
  }
})

test('Footer.jsx displays protected two-line credit and excludes supervisors and Student ID', () => {
  const footer = readRepoFile('frontend/src/components/Footer.jsx')
  assert.match(footer, /PROTECTED_DEVELOPER_ATTRIBUTION/)
  assert.match(footer, /PROJECT_IDENTITY/)
  assert.ok(footer.includes('data-testid="app-footer"'))
  assert.ok(footer.includes('data-testid="footer-credit-label"'))
  assert.ok(footer.includes('data-testid="footer-developer-name"'))
  assert.doesNotMatch(footer, /Nazia\s+Nuzhat/i)
  assert.doesNotMatch(footer, /Chayti\s+Saha/i)
  assert.doesNotMatch(footer, /241-15-442/)
})

test('About.jsx renders all 7 required sections in strict order and separates developer from supervision', () => {
  const about = readRepoFile('frontend/src/pages/About.jsx')
  const requiredInOrder = [
    'id="project-introduction"',
    '>Project Introduction<',
    'id="project-objectives"',
    '>Project Objectives<',
    'id="key-features"',
    '>Key Features<',
    'id="technology-stack"',
    '>Technology Stack<',
    'id="project-developer"',
    'data-testid="developer-info-card"',
    '>Project Developer<',
    'data-testid="protected-developer-credit"',
    'id="academic-supervision"',
    'data-testid="academic-supervision-section"',
    '>Academic Supervision<',
    'id="project-version-institution"',
    'data-testid="institutional-info-card"',
    '07 · Institutional Record',
    'Project Version and Institutional Information',
  ]

  let prevIdx = -1
  for (const token of requiredInOrder) {
    const idx = about.indexOf(token, prevIdx + 1)
    assert.ok(idx > prevIdx, `Expected "${token}" in order inside About.jsx`)
    prevIdx = idx
  }

  assert.doesNotMatch(about, /<img\b/i)
  assert.doesNotMatch(about, /241-15-442/)

  const devStart = about.indexOf('id="project-developer"')
  const supStart = about.indexOf('id="academic-supervision"')
  const instStart = about.indexOf('id="project-version-institution"')
  const devSlice = about.slice(devStart, supStart)
  const supSlice = about.slice(supStart, instStart)
  assert.doesNotMatch(devSlice, /Nazia|Chayti/i)
  assert.doesNotMatch(supSlice, /Md\.\s*Rafiul\s*Karim|PROTECTED_DEVELOPER_ATTRIBUTION/)
})

test('Public branding files exclude Student ID and title prefixes on supervisor names', () => {
  const brandingJsonRaw = readRepoFile('branding.json')
  const brandingJson = JSON.parse(brandingJsonRaw)
  assert.equal(brandingJson.projectName, 'BanglaNewsGuard')
  assert.equal(
    brandingJson.projectDescription,
    'An Explainable Machine Learning-Based Bangla Fake News Detection System',
  )
  assert.equal(brandingJson.institution, 'Daffodil International University')
  assert.equal(brandingJson.department, 'Department of Computer Science and Engineering (CSE)')
  assert.equal(brandingJson.projectType, 'Final Year Design Project (FYDP)')
  assert.equal(brandingJson.developerName, 'Md. Rafiul Karim')
  assert.equal(brandingJson.developerRole, 'Student & Project Developer')
  assert.equal(brandingJson.displayVersion, 'v1.0')

  const publicFiles = [
    'branding.json',
    'frontend/index.html',
    'package.json',
    'README.md',
    'TEST-REPORT.md',
    'docs/TEST-REPORT.md',
    'docs/results/TEST-REPORT.md',
    'docs/API_DOCUMENTATION.md',
  ]
  for (const file of publicFiles) {
    const content = readRepoFile(file)
    assert.doesNotMatch(content, /241-15-442/, `${file} must not contain private Student ID`)
    assert.doesNotMatch(content, /(Ms\.|Mr\.|Mrs\.|Dr\.|Prof\.)\s*(Nazia|Chayti)/i)
    assert.doesNotMatch(content, /Project Developer & Author/)
  }

  const settings = readRepoFile('frontend/src/pages/Settings.jsx')
  assert.match(settings, /PROTECTED_DEVELOPER_ATTRIBUTION/)
  assert.doesNotMatch(settings, /Nazia\s+Nuzhat|Chayti\s+Saha|241-15-442/)
})
