import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

const LIMITATIONS = [
  {
    code: 'L1',
    status: 'DATASET-INTRINSIC · NEEDS NEW HUMAN-LABELLED DATA',
    tone: 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100',
    titleBn: 'অদেখা প্রকাশকের ক্ষেত্রে সাধারণীকরণ ঘাটতি',
    titleEn: 'Unseen-Publisher Generalization Gap',
    stat: '95.11% Random -> 29.17% Grouped · 50.51% Pooled OOF',
    bodyBn:
      'ক্যানোনিকাল প্রকাশক-নাম নরমালাইজ করে (২২টি ডোমেইন, Cramér’s V = 0.9862) নেস্টেড গ্রুপ ক্রস-ভ্যালিডেশনে দেখা গেছে: GroupShuffleSplit (29.17%), 5-fold StratifiedGroupKFold মিশ্র ফোল্ড গড় ৭০.১৮% হলেও সম্পূর্ণ পুলড OOF অ্যাকিউরেসি মাত্র ৫০.৫১% (Macro-F1 ৩৫.৮৫%) এবং ২২-ডোমেইন LOGO পুলড OOF ৫০.০১%। মূলধারার পত্রিকাগুলো নিজেদের মধ্যে ৯৩.৪%–৯৮.৬% পেলেও Facebook Page (১,৪২৬টি ভুয়া) ও Earki.com (৫২৭টি স্যাতায়ার) বাদ দিলে অ্যাকিউরেসি ২.৩১% ও ০.১৯%-এ নেমে আসে।',
    bodyEn:
      'After canonicalizing 22 publisher domains (V = 0.9862), nested group CV shows GroupShuffleSplit (29.17%), StratifiedGroupKFold 5-fold pooled OOF 50.51% (Macro-F1 35.85%, balanced accuracy 50.53%), and 22-domain LOGO pooled OOF 50.01%: held-out portals score 93.4%–98.6%, while Facebook Page (1,426 dedup fake) drops to 2.31% and Earki.com (527) drops to 0.19%. Multi-publisher human-labeled data is required (templates prepared in data/annotations/).',
  },
  {
    code: 'L2',
    status: 'MITIGATED · NEEDS NEW HUMAN-LABELLED DATA',
    tone: 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100',
    titleBn: 'শিরোনাম–সংবাদ সামঞ্জস্য (Paired Model + ৩-স্তর ট্রায়াজ)',
    titleEn: 'Relation–Label Confounding (Paired Model + 3-State Triage)',
    stat: 'Paired 98.62% Random · 96.5% Swapped Real Flagged',
    bodyBn:
      'ডেটাসেটের ৫৩৬টি Unrelated শিরোনামের ৫২৭টিই (৯৮.৩২%) Earki.com থেকে আসায়, ফেক ডেটার ভেতরেই ডোমেইন-গ্রুপড মূল্যায়ন করলে অ্যাকিউরেসি ২.২৩%-এ নেমে আসে। তাই শুধু মডেলের ওপর নির্ভর না করে শিরোনাম ও মূল লেখার শব্দ/মূল-শব্দ/সংখ্যা মিল যাচাইসহ ৩-স্তরের ফলাফল (Related / Possibly Unrelated / Insufficient Evidence) দেখানো হয়, যা ২০০টি স্বতন্ত্র Real-বদলানো পরীক্ষায় ৯৬.৫% অসঙ্গতি ধরে (ভুয়া সতর্কতা মাত্র ২.০%)।',
    bodyEn:
      'Because 527 of 536 Unrelated rows (98.32%) come from Earki.com satire, within-Fake domain-grouped evaluation drops to 2.23% even though random within-Fake reaches 94.99%. We therefore combine the paired classifier with Bangla-stem/number overlap diagnostics and 3-way triage (Related / Possibly Unrelated / Insufficient Evidence), flagging 96.5% of 200 swapped Real news pairs at 2.0% false alarm.',
  },
  {
    code: 'L3',
    status: 'MITIGATED',
    tone: 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/70 text-indigo-950 dark:text-indigo-100',
    titleBn: 'সংবাদের দৈর্ঘ্যের বড় পার্থক্য (Length-Only 82.96% ও স্বল্প-দৈর্ঘ্য সতর্কতা)',
    titleEn: 'Article Length Disparity (Diagnosed at 82.96% & <25w Guard)',
    stat: 'Median 250 Real vs. 53 Fake · Guard <25 words',
    bodyBn:
      'শুধুমাত্র শব্দের সংখ্যা (Length-Only Diagnostic) দিয়েই র‍্যান্ডম স্প্লিটে ৮২.৯৬% ও সোর্স-গ্রুপড স্প্লিটে ৫৮.৪০% আলাদা করা যায়; র‍্যান্ডম টেস্টে ১৩/৯৪টি (১৩.৮৩%) এবং টাইম স্প্লিটে ১৪২/৩৯৬টি (৩৫.৮৬%) লম্বা ভুয়া খবর ভুল করে সত্য চিহ্নিত হয় (Word+Char+LSA তুলনামূলক মডেলে টাইম ত্রুটি ১৪.১৪%-এ নেমে আসে)। ট্রাঙ্কেশন অ্যাকিউরেসি কমায় বলে পূর্ণ টেক্সট রেখেই <২৫ শব্দে সতর্কতা দেওয়া হয়।',
    bodyEn:
      'A length-only baseline reaches 82.96% random accuracy (58.40% source-grouped); 13/94 (13.83%) random long fake articles and 142/396 (35.86%) temporal long fake articles are misclassified as Real by tuned Word LogReg (reduced to 56/396 = 14.14% in Word+Char+LSA benchmark). Truncation hurt accuracy (90.6%–91.9%), so production keeps full text and warns below 25 words.',
  },
  {
    code: 'L4',
    status: 'FIXED',
    tone: 'border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/60 text-sky-950 dark:text-sky-100',
    titleBn: 'ডুপ্লিকেট লিকেজ, ৩-ধাপ নিরপেক্ষ ক্যালিব্রেশন ও ২০২৬-১২-১৮ তারিখ অসঙ্গতি',
    titleEn: 'Duplicate Leakage, Leak-Free Calibration & 2026-12-18 Anomaly',
    stat: '3-Way Disjoint Cal · Platt ECE 0.1065 -> 0.0181',
    bodyBn:
      'স্প্লিটের আগেই ১৩টি ডুপ্লিকেট ও ৩,৯৪৬টি নিয়ার-ডুপ্লিকেট ক্লাস্টার পৃথক করা হয়েছে (নেয়ার-ডুপ্লিকেট স্প্লিটে ৯৬.৪৯%)। Article ID 1417-এর অসঙ্গত তারিখ (2026-12-18) মূল ফাইলে অক্ষত রেখেই টাইম-স্প্লিট থেকে বাদ দেওয়া হয়েছে (n=2,447)। ক্যালিব্রেশন লিকেজ দূর করে ৩-ভাগে (train_base/cal_fit/cal_val = ১৯১৩/৬৩৮/৬৩৮) যাচাইয়ে Platt Sigmoid জিতেছে (র‍্যান্ডম ECE ০.১০৬৫ -> ০.০১৮১)। পাশাপাশি বিভ্রান্তিকর ১০০% দেখানো এড়াতে UI স্কোর ৯৯.৯%-এ সীমাবদ্ধ এবং উচ্চ-স্কোর ও ইন-করপাস নমুনা সতর্কতা যুক্ত করা হয়েছে।',
    bodyEn:
      '13 normalized duplicates and 3,946 near-duplicate clusters (cos>=0.90) are isolated prior to splits, and future-dated Article ID 1417 (2026-12-18) is cleanly excluded from time splits. A strict disjoint 3-way calibration split (train_base/cal_fit/cal_val = 1,913/638/638) promoted Platt Sigmoid to production (random ECE 0.1065 -> 0.0181; time ECE 0.1242 -> 0.0161). To prevent misleading 100% round-ups on 99.5%+ probabilities, UI confidence display is capped at 99.9% with automatic high-score caveats and an in-corpus sample notice.',
  },
  {
    code: 'L5',
    status: 'OUTSIDE SCOPE',
    tone: 'border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/70 text-violet-950 dark:text-violet-100',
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

      <div className="rounded-3xl border border-amber-300 dark:border-amber-700 bg-gradient-to-r from-amber-50 dark:from-amber-950/60 to-orange-50 dark:to-orange-950/60 p-6 text-amber-950 dark:text-amber-100 shadow-sm dark:border-amber-800 dark:from-amber-950/60 dark:to-orange-950/40 dark:text-amber-100">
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
                <span className="chip bg-white/80 text-slate-800 dark:text-slate-200">{item.stat}</span>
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
