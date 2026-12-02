import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

const LIMITATIONS = [
  {
    code: 'L1',
    status: 'DATASET-INTRINSIC · NEEDS NEW HUMAN-LABELLED DATA',
    tone: 'border-rose-200 bg-rose-50/70 text-rose-950',
    titleBn: 'অদেখা প্রকাশকের ক্ষেত্রে সাধারণীকরণ ঘাটতি',
    titleEn: 'Unseen-Publisher Generalization Gap',
    stat: '95.11% Random -> 29.17% Canonical Grouped',
    bodyBn:
      'ক্যানোনিকাল প্রকাশক-নাম নরমালাইজ করে (২২টি ডোমেইন, Cramér’s V = 0.9862) GroupShuffleSplit (29.17%), 5-fold StratifiedGroupKFold (69.41%–70.69%) ও Leave-One-Publisher-Out পরীক্ষায় দেখা গেছে মূলধারার পত্রিকাগুলো নিজেদের মধ্যে ৯৪.৯%–৯৮.৭% সাধারণীকরণ করলেও, Facebook Page (১,৪৩২টি ভুয়া) বা Earki.com (৫২৭টি স্যাতায়ার) বাদ দিলে অ্যাকিউরেসি ২.৫৯% ও ০.৩৮%-এ নেমে আসে। বহু-প্রকাশক মানব-লেবেলকৃত ডেটা ছাড়া এটি কোড দিয়ে ঠিক করা সম্ভব নয়।',
    bodyEn:
      'After canonicalizing 22 publisher domains (V = 0.9862), Leave-One-Publisher-Out hits 94.9%–98.7% on held-out mainstream portals, but drops to 2.59% on Facebook Page (1,432 fake) and 0.38% on Earki.com (527 satire; 5-fold StratifiedGroupKFold 69.4%–70.7%). Resolving this requires new multi-publisher human-labeled data (annotation workflow prepared in data/annotations/).',
  },
  {
    code: 'L2',
    status: 'MITIGATED · NEEDS NEW HUMAN-LABELLED DATA',
    tone: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
    titleBn: 'শিরোনাম–সংবাদ সামঞ্জস্য (Paired Model + নন-ওভাররাইটিং সতর্কতা)',
    titleEn: 'Relation–Label Confounding (Paired Model + Calibrated Warning)',
    stat: 'Paired 98.62% Acc · Stress Flagged 100.0%',
    bodyBn:
      'ডেটাসেটের ৫৩৬টি Unrelated শিরোনামের ৫২৭টিই (৯৮.৩%) Earki.com থেকে আসায় Module B-কে এখন আলাদা Headline TF-IDF, Content TF-IDF ও ৬টি Pairwise + রূপতাত্ত্বিক (Stem) সাদৃশ্য ফিচারসহ Paired মডেলে উন্নীত করা হয়েছে (Random 98.62%, Within-Fake 94.99%)। এছাড়া ভ্যালিডেশন-টিউনড non-overwriting mismatch warning (cutoff 0.42) Synthetic Stress Test-এ ১০০% বদলানো শিরোনাম চিহ্নিত করে এবং মডেলের আউটপুট পরিবর্তন করে না।',
    bodyEn:
      'Because 527 of 536 Unrelated rows come from Earki.com satire, Module B uses a structured Paired pipeline (98.62% random, 94.99% within-Fake independent eval). A validation-calibrated non-overwriting warning (cutoff 0.42 + Bangla suffix stemming) flags 100.0% of isolated swapped-headline stress tests (2.0% false alarms) while preserving classifier verdicts.',
  },
  {
    code: 'L3',
    status: 'MITIGATED',
    tone: 'border-indigo-200 bg-indigo-50/70 text-indigo-950',
    titleBn: 'সংবাদের দৈর্ঘ্যের বড় পার্থক্য (Length-Only 82.96% ও স্বল্প-দৈর্ঘ্য সতর্কতা)',
    titleEn: 'Article Length Disparity (Diagnosed at 82.96% & <25w Guard)',
    stat: 'Median 250 Real vs. 53 Fake · Guard <25 words',
    bodyBn:
      'শুধুমাত্র শব্দের সংখ্যা (Length-Only Diagnostic) দিয়েই র‍্যান্ডম স্প্লিটে ৮২.৯৬% ও সোর্স-গ্রুপড স্প্লিটে ৫৮.৪০% আলাদা করা যায় (এবং ১৬/৯৪টি লম্বা ভুয়া খবর ভুল করে সত্য হিসেবে চিহ্নিত হয়েছে)। ফিক্সড-লেংথ ট্রাঙ্কেশন অ্যাকিউরেসি কমায় (৯০.৬%–৯১.৯%); তাই পূর্ণ টেক্সট রেখেই ২৫ শব্দের কম ইনপুটে স্বয়ংক্রিয় সতর্কতা যুক্ত করা হয়েছে (পূর্বাভাস না বদলে)।',
    bodyEn:
      'A length-only baseline reaches 82.96% random accuracy (and 17.02% of long fake articles are misclassified as Real). Truncation lowered accuracy (90.6%–91.9%), so production keeps full text and warns on <25-word snippets without overriding verdicts.',
  },
  {
    code: 'L4',
    status: 'FIXED',
    tone: 'border-sky-200 bg-sky-50/70 text-sky-950',
    titleBn: 'ডুপ্লিকেট লিকেজ, ক্যালিব্রেশন ও তারিখ অসঙ্গতি (২০২৬-১২-১৮)',
    titleEn: 'Duplicate Leakage, Calibration (ECE) & 2026-12-18 Anomaly',
    stat: 'Article ID 1417 Excluded from Time Split · Platt ECE 0.0104',
    bodyBn:
      'স্প্লিটের আগেই ১৩টি ডুপ্লিকেট ও ৩,৯৪৬টি নিয়ার-ডুপ্লিকেট ক্লাস্টার পৃথক করা হয়েছে (নেয়ার-ডুপ্লিকেট স্প্লিটে ৯৬.৪৯%)। Real ফাইলের Article ID 1417-এর অসঙ্গত তারিখ (2026-12-18) অডিট করে মূল ফাইলে অক্ষত রেখেই টাইম-স্প্লিট থেকে বাদ দেওয়া হয়েছে (n=2,447)। Platt Sigmoid ক্যালিব্রেশন ECE 0.0953 থেকে 0.0104-এ কমিয়েছে।',
    bodyEn:
      '13 normalized duplicates and 3,946 near-duplicate clusters (cos>=0.90) are isolated prior to evaluation. Future-dated Article ID 1417 (2026-12-18, Real file) is preserved in raw Excel and excluded cleanly from time holdout. Platt Sigmoid calibration cuts random ECE from 0.0953 to 0.0104.',
  },
  {
    code: 'L5',
    status: 'OUTSIDE SCOPE',
    tone: 'border-violet-200 bg-violet-50/70 text-violet-950',
    titleBn: 'তথ্য যাচাই নয় এবং হালকা CPU মডেল',
    titleEn: 'Not Fact Verification & Lightweight CPU Trade-off',
    stat: 'TF-IDF + LogReg (No GPU / No External Fact DB)',
    bodyBn:
      'BanglaNewsGuard কোনো বহিঃস্থ ডাটাবেজ বা ফ্যাক্ট-চেক ওয়েবসাইট থেকে তথ্যের সত্যতা যাচাই করে না। এটি কেবল টেক্সট প্যাটার্ন বিশ্লেষণ করে। GPU-ছাড়া ৮ জিবি র‍্যামের ল্যাপটপে চালানো ও ব্যাখ্যাযোগ্যতার স্বার্থে BanglaBERT বা বড় LLM প্রোডাকশনে ব্যবহার করা হয়নি।',
    bodyEn:
      'BanglaNewsGuard performs statistical text pattern screening—not external claim verification. To ensure deterministic explanations and smooth CPU execution on 8 GB RAM laptops, GPU-heavy BanglaBERT or external LLM APIs are excluded.',
  },
]

export default function Limitations() {
  const { lang } = useLang()
  const isBn = lang === 'bn'

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow={isBn ? 'স্বচ্ছতা ও সীমাবদ্ধতা' : 'Transparency & Caveats'}
        title={isBn ? 'প্রজেক্টের সীমাবদ্ধতা ও সততার ঘোষণা' : 'Project Limitations, Statuses & Boundaries'}
        subtitle={
          isBn
            ? 'প্রতিটি সীমাবদ্ধতার প্রকৃত অবস্থা (FIXED / MITIGATED / DATASET-INTRINSIC / OUTSIDE SCOPE) ও পরিমাপকৃত প্রমাণ।'
            : 'Strict empirical accounting classifying what is FIXED, MITIGATED, DATASET-INTRINSIC, NEEDS NEW HUMAN-LABELLED DATA, or OUTSIDE SCOPE.'
        }
      />

      <div className="rounded-3xl border border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 p-6 text-amber-950 shadow-sm">
        <p className="font-display text-base font-bold">
          {isBn ? 'গুরুত্বপূর্ণ সতর্কবার্তা' : 'Critical Non-Verification Notice'}
        </p>
        <p className="mt-2 text-sm leading-relaxed">
          {isBn
            ? 'এটি একটি স্বয়ংক্রিয় Machine Learning মডেলের পূর্বাভাস। এটি সংবাদটির সত্যতা স্বাধীনভাবে যাচাই করার প্রমাণ নয়। গুরুত্বপূর্ণ তথ্য গ্রহণের আগে নির্ভরযোগ্য উৎস থেকে যাচাই করুন।'
            : 'This result is an automated machine learning prediction. It is not independent verification of the news claim. Always consult reliable sources before accepting important information as true.'}
        </p>
      </div>

      <div className="space-y-4">
        {LIMITATIONS.map((item) => (
          <section key={item.code} className={`rounded-3xl border p-6 shadow-sm ${item.tone}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold">
                {item.code} · {isBn ? item.titleBn : item.titleEn}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white">{item.status}</span>
                <span className="chip bg-white/80 text-slate-800">{item.stat}</span>
              </div>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed opacity-90">
              {isBn ? item.bodyBn : item.bodyEn}
            </p>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link to="/methodology" className="btn-primary">
          {isBn ? 'মডেল মেট্রিক্স দেখুন →' : 'View Measured Metrics →'}
        </Link>
        <Link to="/references" className="btn-ghost">
          {isBn ? 'তথ্যসূত্র দেখুন' : 'View References'}
        </Link>
      </div>
    </div>
  )
}
