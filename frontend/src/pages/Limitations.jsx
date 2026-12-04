import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon, PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

const LIMITATIONS = [
  {
    code: 'L1',
    category: 'dataset',
    statusKey: 'limitations.statusDataset',
    tone: 'border-[#B84F55]/30 bg-[#FDECEC]/65 text-[#7F1D1D] dark:border-[#F07178]/35 dark:bg-[#2B1218]/65 dark:text-[#FECACA]',
    badgeTone: 'bg-[#B84F55] text-white dark:bg-[#F07178] dark:text-[#0B1422]',
    titleBn: 'অদেখা প্রকাশকের ক্ষেত্রে সাধারণীকরণ ঘাটতি',
    titleEn: 'Unseen-Publisher Generalization Gap',
    statBn: 'র‍্যান্ডম ৯৫.১১% → গ্রুপড ২৯.১৭% · পুলড OOF ৫০.৫১%',
    stat: '95.11% Random -> 29.17% Grouped · 50.51% Pooled OOF',
    bodyBn:
      'ক্যানোনিকাল প্রকাশক-নাম নরমালাইজ করে (২২টি ডোমেইন, Cramér’s V = 0.9862) নেস্টেড গ্রুপ ক্রস-ভ্যালিডেশনে দেখা গেছে: GroupShuffleSplit (29.17%), 5-fold StratifiedGroupKFold মিশ্র ফোল্ড গড় ৭০.১৮% হলেও সম্পূর্ণ পুলড OOF অ্যাকিউরেসি মাত্র ৫০.৫১% (Macro-F1 ৩৫.৮৫%) এবং ২২-ডোমেইন LOGO পুলড OOF ৫০.০১%। মূলধারার পত্রিকাগুলো নিজেদের মধ্যে ৯৩.৪%–৯৮.৬% পেলেও Facebook Page (১,৪২৬টি ভুয়া) ও Earki.com (৫২৭টি স্যাতায়ার) বাদ দিলে অ্যাকিউরেসি ২.৩১% ও ০.১৯%-এ নেমে আসে।',
    bodyEn:
      'After canonicalizing 22 publisher domains (V = 0.9862), nested group CV shows GroupShuffleSplit (29.17%), StratifiedGroupKFold 5-fold pooled OOF 50.51% (Macro-F1 35.85%, balanced accuracy 50.53%), and 22-domain LOGO pooled OOF 50.01%: held-out portals score 93.4%–98.6%, while Facebook Page (1,426 dedup fake) drops to 2.31% and Earki.com (527) drops to 0.19%. Multi-publisher human-labeled data is required (templates prepared in data/annotations/).',
  },
  {
    code: 'L2',
    category: 'mitigated',
    statusKey: 'limitations.statusMitigatedData',
    tone: 'border-[#25866E]/30 bg-[#EBF7F4]/70 text-[#145344] dark:border-[#34C79B]/35 dark:bg-[#0E2923]/65 dark:text-[#A7F3D0]',
    badgeTone: 'bg-[#25866E] text-white dark:bg-[#34C79B] dark:text-[#0B1422]',
    titleBn: 'শিরোনাম–সংবাদ সামঞ্জস্য (Paired Model + ৩-স্তর ট্রায়াজ)',
    titleEn: 'Relation–Label Confounding (Paired Model + 3-State Triage)',
    statBn: 'পেয়ারড ৯৮.৬২% র‍্যান্ডম · ৯৬.৫% বদলানো অমিল শনাক্ত',
    stat: 'Paired 98.62% Random · 96.5% Swapped Real Flagged',
    bodyBn:
      'ডেটাসেটের ৫৩৬টি Unrelated শিরোনামের ৫২৭টিই (৯৮.৩২%) Earki.com থেকে আসায়, ফেক ডেটার ভেতরেই ডোমেইন-গ্রুপড মূল্যায়ন করলে অ্যাকিউরেসি ২.২৩%-এ নেমে আসে। তাই শুধু মডেলের ওপর নির্ভর না করে শিরোনাম ও মূল লেখার শব্দ/মূল-শব্দ/সংখ্যা মিল যাচাইসহ ৩-স্তরের ফলাফল (Related / Possibly Unrelated / Insufficient Evidence) দেখানো হয়, যা ২০০টি স্বতন্ত্র Real-বদলানো পরীক্ষায় ৯৬.৫% অসঙ্গতি ধরে (ভুয়া সতর্কতা মাত্র ২.০%)।',
    bodyEn:
      'Because 527 of 536 Unrelated rows (98.32%) come from Earki.com satire, within-Fake domain-grouped evaluation drops to 2.23% even though random within-Fake reaches 94.99%. We therefore combine the paired classifier with Bangla-stem/number overlap diagnostics and 3-way triage (Related / Possibly Unrelated / Insufficient Evidence), flagging 96.5% of 200 swapped Real news pairs at 2.0% false alarm.',
  },
  {
    code: 'L3',
    category: 'mitigated',
    statusKey: 'limitations.statusMitigated',
    tone: 'border-[#5978D8]/30 bg-[#EEF2FC]/75 text-[#1E3A8A] dark:border-[#8097FF]/35 dark:bg-[#131F3A]/75 dark:text-[#C7D2FE]',
    badgeTone: 'bg-[#5978D8] text-white dark:bg-[#8097FF] dark:text-[#0B1422]',
    titleBn: 'সংবাদের দৈর্ঘ্যের বড় পার্থক্য (Length-Only 82.96% ও স্বল্প-দৈর্ঘ্য সতর্কতা)',
    titleEn: 'Article Length Disparity (Diagnosed at 82.96% & <25w Guard)',
    statBn: 'মধ্যক ২৫০ সত্য বনাম ৫৩ ভুয়া · সতর্কতা <২৫ শব্দ',
    stat: 'Median 250 Real vs. 53 Fake · Guard <25 words',
    bodyBn:
      'শুধুমাত্র শব্দের সংখ্যা (Length-Only Diagnostic) দিয়েই র‍্যান্ডম স্প্লিটে ৮২.৯৬% ও সোর্স-গ্রুপড স্প্লিটে ৫৮.৪০% আলাদা করা যায়; র‍্যান্ডম টেস্টে ১৩/৯৪টি (১৩.৮৩%) এবং টাইম স্প্লিটে ১৪২/৩৯৬টি (৩৫.৮৬%) লম্বা ভুয়া খবর ভুল করে সত্য চিহ্নিত হয় (Word+Char+LSA তুলনামূলক মডেলে টাইম ত্রুটি ১৪.১৪%-এ নেমে আসে)। ট্রাঙ্কেশন অ্যাকিউরেসি কমায় বলে পূর্ণ টেক্সট রেখেই <২৫ শব্দে সতর্কতা দেওয়া হয়।',
    bodyEn:
      'A length-only baseline reaches 82.96% random accuracy (58.40% source-grouped); 13/94 (13.83%) random long fake articles and 142/396 (35.86%) temporal long fake articles are misclassified as Real by tuned Word LogReg (reduced to 56/396 = 14.14% in Word+Char+LSA benchmark). Truncation hurt accuracy (90.6%–91.9%), so production keeps full text and warns below 25 words.',
  },
  {
    code: 'L4',
    category: 'fixed',
    statusKey: 'limitations.statusFixed',
    tone: 'border-[#167C83]/30 bg-[#EAF7F8]/75 text-[#0C474C] dark:border-[#42C8D3]/35 dark:bg-[#0D252C]/75 dark:text-[#BAE6FD]',
    badgeTone: 'bg-[#167C83] text-white dark:bg-[#42C8D3] dark:text-[#0B1422]',
    titleBn: 'ডুপ্লিকেট লিকেজ, ৩-ধাপ নিরপেক্ষ ক্যালিব্রেশন ও ২০২৬-১২-১৮ তারিখ অসঙ্গতি',
    titleEn: 'Duplicate Leakage, Leak-Free Calibration & 2026-12-18 Anomaly',
    statBn: '৩-ধাপ ক্যালিব্রেশন · Platt ECE ০.১০৬৫ → ০.০১৮১',
    stat: '3-Way Disjoint Cal · Platt ECE 0.1065 -> 0.0181',
    bodyBn:
      'স্প্লিটের আগেই ১৩টি ডুপ্লিকেট ও ৩,৯৪৬টি নিয়ার-ডুপ্লিকেট ক্লাস্টার পৃথক করা হয়েছে (নেয়ার-ডুপ্লিকেট স্প্লিটে ৯৬.৪৯%)। Article ID 1417-এর অসঙ্গত তারিখ (2026-12-18) মূল ফাইলে অক্ষত রেখেই টাইম-স্প্লিট থেকে বাদ দেওয়া হয়েছে (n=2,447)। ক্যালিব্রেশন লিকেজ সম্পূর্ণ দূর করে ৩-ভাগে (র‍্যান্ডম ১৯১৩/৬৩৮/৬৩৮ এবং প্রি-২০২৪ টাইম ৯২২/৩০৭/৩০৮) যাচাইয়ে Platt Sigmoid জিতেছে (র‍্যান্ডম ECE ০.১০৬৫ -> ০.০১৮১; টাইম ECE ০.২২১৪ -> ০.০৫৮৯)। পাশাপাশি বিভ্রান্তিকর ১০০% দেখানো এড়াতে UI স্কোর ৯৯.৯%-এ সীমাবদ্ধ এবং উচ্চ-স্কোর ও ইন-করপাস নমুনা সতর্কতা যুক্ত করা হয়েছে।',
    bodyEn:
      '13 normalized duplicates and 3,946 near-duplicate clusters (cos>=0.90) are isolated prior to splits, and future-dated Article ID 1417 (2026-12-18) is cleanly excluded from time splits. A strict disjoint 3-way calibration split (random 1,913/638/638 and pre-2024 temporal 922/307/308) promoted Platt Sigmoid to production (random ECE 0.1065 -> 0.0181; temporal ECE 0.2214 -> 0.0589, time accuracy 84.39% -> 93.34%). To prevent misleading 100% round-ups on 99.5%+ probabilities, UI confidence display is capped at 99.9% with automatic high-score caveats and an in-corpus sample notice.',
  },
  {
    code: 'L5',
    category: 'scope',
    statusKey: 'limitations.statusOutside',
    tone: 'border-[#8471D8]/30 bg-[#F3F0FC]/75 text-[#3B2682] dark:border-[#9B86F5]/35 dark:bg-[#1E1736]/75 dark:text-[#DDD6FE]',
    badgeTone: 'bg-[#8471D8] text-white dark:bg-[#9B86F5] dark:text-[#0B1422]',
    titleBn: 'তথ্য যাচাই নয় এবং হালকা CPU মডেল',
    titleEn: 'Not Fact Verification & Lightweight CPU Trade-off',
    statBn: 'TF-IDF + LogReg (GPU ও বহিঃস্থ ডাটাবেজ ছাড়াই)',
    stat: 'TF-IDF + LogReg (No GPU / No External Fact DB)',
    bodyBn:
      'BanglaNewsGuard কোনো বহিঃস্থ ডাটাবেজ বা ফ্যাক্ট-চেক ওয়েবসাইট থেকে তথ্যের সত্যতা যাচাই করে না। এটি কেবল টেক্সট প্যাটার্ন বিশ্লেষণ করে। GPU-ছাড়া ৮ জিবি র‍্যামের ল্যাপটপে চালানো ও ব্যাখ্যাযোগ্যতার স্বার্থে BanglaBERT বা বড় LLM প্রোডাকশনে ব্যবহার করা হয়নি।',
    bodyEn:
      'BanglaNewsGuard performs statistical text pattern screening—not external claim verification. To ensure deterministic explanations and smooth CPU execution on 8 GB RAM laptops, GPU-heavy BanglaBERT or external LLM APIs are excluded.',
  },
]

const FILTERS = [
  { id: 'all', labelBn: 'সবগুলো (L1–L5)', labelEn: 'All (L1–L5)' },
  { id: 'dataset', labelBn: 'ডেটাসেট-সীমাবদ্ধতা', labelEn: 'Dataset-Intrinsic' },
  { id: 'mitigated', labelBn: 'প্রশমিত', labelEn: 'Mitigated' },
  { id: 'fixed', labelBn: 'সমাধানকৃত', labelEn: 'Fixed' },
  { id: 'scope', labelBn: 'পরিধির বাইরে', labelEn: 'Outside Scope' },
]

export default function Limitations() {
  const { lang, t } = useLang()
  const isBn = lang === 'bn'
  const [filter, setFilter] = useState('all')
  const [collapsed, setCollapsed] = useState({})

  const visible = filter === 'all' ? LIMITATIONS : LIMITATIONS.filter((l) => l.category === filter)

  function toggleItem(code) {
    setCollapsed((prev) => ({ ...prev, [code]: !prev[code] }))
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow={t('limitations.eyebrow')}
        title={t('limitations.title')}
        subtitle={t('limitations.subtitle')}
      />

      <div className="rounded-2xl border border-[#B7791F]/35 bg-[#FEF6E7]/85 p-6 text-[#78350F] shadow-xs dark:border-[#F2B65D]/35 dark:bg-[#231B12]/80 dark:text-[#F5D6A0]">
        <p className="flex items-center gap-2 font-display text-base font-bold dark:text-[#F2B65D]">
          <Icon name="alert" className="h-5 w-5 text-[#B7791F] dark:text-[#F2B65D]" />
          {t('limitations.bannerTitle')}
        </p>
        <p className="mt-2 text-sm leading-relaxed">
          {t('limitations.bannerBody')}
        </p>
      </div>

      {/* Category filter bar */}
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('limitations.filterAria')}>
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              filter === f.id
                ? 'border-[#167C83] bg-[#167C83] text-white dark:border-[#42C8D3] dark:bg-[#42C8D3] dark:text-[#0B1422]'
                : 'border-[#DFE6EF] bg-white text-[#63748A] hover:border-[#167C83]/40 hover:text-[#172B43] dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#A4B3C5] dark:hover:text-[#EDF3FA]'
            }`}
          >
            {isBn ? f.labelBn : f.labelEn}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {visible.map((item) => {
          const isOpen = !collapsed[item.code]
          return (
            <section key={item.code} className={`rounded-2xl border p-6 shadow-xs transition-colors ${item.tone}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold">
                  {item.code} · {isBn ? item.titleBn : item.titleEn}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide ${item.badgeTone}`}>{t(item.statusKey)}</span>
                  <span className="chip border border-current/20 bg-white/80 text-[#172B43] dark:bg-[#0B1422]/85 dark:text-[#EDF3FA]">
                    {isBn ? item.statBn : item.stat}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleItem(item.code)}
                    aria-expanded={isOpen}
                    className="rounded-lg border border-current/25 bg-white/60 px-2.5 py-1 text-xs font-semibold text-[#172B43] dark:bg-[#0B1422]/60 dark:text-[#EDF3FA]"
                  >
                    {isOpen ? t('limitations.collapse') : t('limitations.expand')}
                  </button>
                </div>
              </div>
              {isOpen && (
                <p className="mt-3 text-sm leading-relaxed opacity-95">
                  {isBn ? item.bodyBn : item.bodyEn}
                </p>
              )}
            </section>
          )
        })}
      </div>

      {/* Responsible Interpretation of Predictions */}
      <section className="card p-6">
        <p className="eyebrow">{t('limitations.hygieneEyebrow')}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {t('limitations.hygieneTitle')}
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
          <li>{t('limitations.hygiene1')}</li>
          <li>{t('limitations.hygiene2')}</li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link to="/methodology" className="btn-primary">
          {t('limitations.ctaMetrics')}
        </Link>
        <Link to="/references" className="btn-ghost">
          {t('limitations.ctaRefs')}
        </Link>
      </div>
    </div>
  )
}
