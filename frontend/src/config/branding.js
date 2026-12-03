import rawBranding from '../../../branding.json'

// PERMANENTLY LOCKED DEVELOPER ATTRIBUTION:
// Protected constant — must never be altered, prefixed, hidden, or overwritten
// via external branding synchronization or UI refactoring.
export const PROTECTED_DEVELOPER_ATTRIBUTION = Object.freeze({
  creditLabel: 'Designed & Developed by',
  name: 'Md. Rafiul Karim',
  role: 'Student & Project Developer',
  responsibility:
    'Designed and developed the BanglaNewsGuard system architecture, machine learning evaluation workflows, FastAPI service layer, explainable React frontend, verification suite, and technical documentation.',
})

export const PROJECT_IDENTITY = Object.freeze({
  name: 'BanglaNewsGuard',
  title: 'An Explainable Machine Learning-Based Bangla Fake News Detection System',
  institution: 'Daffodil International University',
  department: 'Department of Computer Science and Engineering (CSE)',
  projectType: 'Final Year Design Project (FYDP)',
  displayVersion: String(rawBranding.displayVersion || 'v1.0'),
  version: String(rawBranding.version || '1.0.0'),
  copyrightNotice: String(rawBranding.copyrightNotice || '© 2026 Md. Rafiul Karim. All rights reserved.'),
})

// Separate Academic Supervision credits — never mixed with software developer credits.
export const ACADEMIC_SUPERVISION = Object.freeze([
  Object.freeze({
    id: 'supervisor',
    name: 'Nazia Nuzhat',
    designation: 'Lecturer',
    academicRole: 'Supervisor',
    department: 'Department of Computer Science and Engineering (CSE)',
    institution: 'Daffodil International University',
    initials: 'NN',
  }),
  Object.freeze({
    id: 'co-supervisor',
    name: 'Chayti Saha',
    designation: 'Lecturer',
    academicRole: 'Co-Supervisor',
    department: 'Department of Computer Science and Engineering (CSE)',
    institution: 'Daffodil International University',
    initials: 'CS',
  }),
])

export const BRANDING = Object.freeze({
  ...rawBranding,
  projectName: PROJECT_IDENTITY.name,
  projectDescription: PROJECT_IDENTITY.title,
  projectType: PROJECT_IDENTITY.projectType,
  institution: PROJECT_IDENTITY.institution,
  department: PROJECT_IDENTITY.department,
  displayVersion: PROJECT_IDENTITY.displayVersion,
  copyrightNotice: PROJECT_IDENTITY.copyrightNotice,
  developerName: PROTECTED_DEVELOPER_ATTRIBUTION.name,
  developerRole: PROTECTED_DEVELOPER_ATTRIBUTION.role,
  developerCredit: `${PROTECTED_DEVELOPER_ATTRIBUTION.creditLabel} ${PROTECTED_DEVELOPER_ATTRIBUTION.name}`,
})

export const PROJECT_OBJECTIVES = Object.freeze([
  'Deliver reproducible, CPU-compatible Bangla fake vs. real news classification using transparent linear NLP pipelines without opaque cloud dependencies.',
  'Evaluate headline–content consistency independently through a paired classifier combined with Bangla suffix-stemmed lexical overlap diagnostics and 3-way triage.',
  'Provide interpretable token-level contributions, bilingual plain-language explanations, and calibrated confidence, out-of-vocabulary, and short-input uncertainty alerts.',
  'Audit and disclose dataset confounding, unseen-publisher generalization limits, and length disparity candidly alongside optional local SQLite analysis history.',
])

export const CORE_FEATURES = Object.freeze([
  {
    title: 'Bangla Fake News Detection',
    description:
      'Screens Bangla headlines and article bodies for statistical vocabulary patterns associated with fabricated, altered, satire, or clickbait records labeled Fake in training data.',
  },
  {
    title: 'Bangla Real News Detection',
    description:
      'Evaluates Bangla reporting patterns aligned with authentic news-wire style and returns calibrated probability scores for Real-like classification.',
  },
  {
    title: 'Headline–Content Relation Analysis',
    description:
      'Independent paired classifier combined with Bangla suffix-stemmed lexical overlap diagnostics and 3-way triage (Related, Possibly Unrelated, Insufficient Evidence).',
  },
  {
    title: 'Machine Learning-Based Prediction',
    description:
      'Dual Scikit-learn pipelines using whole-word Bangla TF-IDF vectorization and Platt-calibrated Logistic Regression trained offline for fast local CPU inference.',
  },
  {
    title: 'Prediction History',
    description:
      'Stores submitted analyses, separated headline/content fields, and persisted explanations locally inside an on-device SQLite database with detail inspection and deletion.',
  },
  {
    title: 'Explainable Prediction Information',
    description:
      'Surfaces word-level linear feature contributions, matched vs. missing headline key terms, plain-language English/Bangla summaries, and multi-factor uncertainty flags.',
  },
])

export const TECH_STACK = Object.freeze([
  {
    group: 'Backend & Persistence',
    items: ['Python 3.12', 'FastAPI', 'Pydantic v2', 'SQLAlchemy', 'SQLite', 'Uvicorn'],
  },
  {
    group: 'Machine Learning & NLP',
    items: ['Scikit-learn 1.5', 'NumPy', 'SciPy 1.17', 'Pandas', 'Joblib', 'Matplotlib / Seaborn'],
  },
  {
    group: 'Frontend & Visualization',
    items: ['React 19', 'Vite 8', 'Tailwind CSS v4', 'React Router 7', 'Recharts 3'],
  },
])
