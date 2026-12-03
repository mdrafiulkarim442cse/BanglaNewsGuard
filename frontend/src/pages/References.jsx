import { PageHeader } from '../components/ui'
import { useLang } from '../i18nContext'

const PAPERS = [
  {
    id: '[1]',
    citation:
      'Hossain, M. Z., Rahman, M. A., Islam, M. S., & Kar, S. (2020). BanFakeNews: A Dataset for Detecting Fake News in Bangla. Proceedings of the 12th Language Resources and Evaluation Conference (LREC 2020), pp. 2862–2871.',
    url: 'https://aclanthology.org/2020.lrec-1.349/',
    noteBn: 'প্রায় ৫০,০০০ বাংলা সংবাদ নিয়ে প্রথম বৃহৎ বেঞ্চমার্ক ডেটাসেট (অসামঞ্জস্যপূর্ণ শ্রেণি বণ্টন ~৯৭% সত্য)।',
    noteEn: 'First large Bangla fake-news corpus (~50k articles, heavily imbalanced ~97% authentic) with linguistic feature baselines.',
  },
  {
    id: '[2]',
    citation:
      'Shibu, H. M., Datta, S., Miah, M. S., Sami, N., Chowdhury, M. S., & Islam, M. S. (2025). From Scarcity to Capability: Empowering Fake News Detection in Low-Resource Languages with LLMs. Proceedings of IndoNLP 2025, pp. 100–107.',
    url: 'https://aclanthology.org/2025.indonlp-1.12/',
    noteBn: 'BanFakeNews-2.0 (৬০,০০০ সংবাদ; BERT F1 ৮৭%, QLoRA LLM F1 ৮৯%); GPU-ভিত্তিক বেঞ্চমার্ক।',
    noteEn: 'BanFakeNews-2.0 (60k articles; 1k curated test set) benchmarking fine-tuned BERT (F1 87%) and QLoRA LLMs (F1 89%).',
  },
  {
    id: '[3]',
    citation:
      'Akther, A., Alam, K. M., & Debnath, R. (2025). Automatic detection of manipulated Bangla news: A new knowledge-driven approach. Natural Language Processing Journal, Article 100155.',
    url: 'https://www.kaggle.com/datasets/ayshaakther/bangla-authentic-and-manipulated-news-set/data',
    noteBn: 'পরিবর্তিত বা বিকৃত বাংলা সংবাদ শনাক্তকরণে জ্ঞান-ভিত্তিক (knowledge-driven) পদ্ধতি।',
    noteEn: 'Knowledge-driven detection of manipulated Bangla news; motivates checking semantic consistency beyond writing style.',
  },
  {
    id: '[4]',
    citation:
      'Rinky, S. R., Tusher, M. M. R., Rahman, M. M., Porag, P. A., Islam, J., & Miah, A. S. M. (2025). Bengali Fake News Detection: A Multi-Layered LSTM Ensemble Approach. Proceedings of QPAIN 2025, pp. 1–6. IEEE.',
    url: 'https://doi.org/10.1109/QPAIN66474.2025.11171927',
    noteBn: '১১,৮৩৯টি বাংলা সংবাদে মাল্টি-লেয়ার LSTM এনসেম্বল (লেখকদের পেজে ৮২.৪৩% সঠিকতা উল্লিখিত)।',
    noteEn: 'Multi-layered LSTM ensemble on 11,839 Bangla articles (82.43% accuracy reported on authors’ project page; black-box deep model).',
  },
  {
    id: '[5]',
    citation:
      'Ribeiro, M. T., Singh, S., & Guestrin, C. (2016). "Why Should I Trust You?": Explaining the Predictions of Any Classifier. Proceedings of ACM SIGKDD 2016.',
    url: 'https://doi.org/10.1145/2939672.2939778',
    noteBn: 'স্থানীয় ব্যাখ্যাযোগ্যতা (LIME) প্রবর্তন; বাংলা রূপতত্ত্ব ও নির্ণায়ক ব্যাখ্যার কারণে আমরা লিনিয়ার কো-এফিশিয়েন্ট বেছে নিয়েছি।',
    noteEn: 'Foundational local XAI paper; inspired Module C while linear TF-IDF coefficients were chosen for Bangla stability and determinism.',
  },
  {
    id: '[6]',
    citation:
      'Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., et al. (2011). Scikit-learn: Machine Learning in Python. Journal of Machine Learning Research, 12, 2825–2830.',
    url: 'https://jmlr.org/papers/volume12/pedregosa11a/pedregosa11a.pdf',
    noteBn: 'TF-IDF Vectorizer, Logistic Regression এবং LinearSVC পাইপলাইন বাস্তবায়নের ভিত্তি।',
    noteEn: 'Core ML library powering TfidfVectorizer, LogisticRegression, and LinearSVC pipelines in BanglaNewsGuard.',
  },
]

export default function References() {
  const { lang } = useLang()
  const isBn = lang === 'bn'

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow={isBn ? 'একাডেমিক তথ্যসূত্র' : 'Academic Bibliography'}
        title={isBn ? 'তথ্যসূত্র ও ডেটাসেট কৃতজ্ঞতা' : 'References & Dataset Attribution'}
        subtitle={
          isBn
            ? 'এই প্রজেক্টে ব্যবহৃত যাচাইকৃত গবেষণাপত্র এবং মূল BanglaFakeNews2025 v3 ডেটাসেটের সম্পূর্ণ তথ্য।'
            : 'Verified primary literature and primary training dataset attribution.'
        }
      />

      <section className="card border-indigo-200 dark:border-indigo-800 bg-gradient-to-br from-indigo-50/70 dark:from-indigo-950/70 via-white dark:via-slate-900 to-violet-50/50 dark:to-violet-950/60 p-6 dark:border-indigo-800 dark:from-indigo-950/60 dark:via-slate-900 dark:to-violet-950/50">
        <p className="eyebrow">{isBn ? 'প্রাথমিক ডেটাসেট (অপরিবর্তিত মূল উৎস)' : 'Primary Dataset (Fixed Source)'}</p>
        <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          BanglaFakeNews2025 — Version 3 (CC BY 4.0)
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          <strong>[7]</strong> Maliha, S., Hossain, M. S. (Bangladesh University of Professionals), &amp; Anwar, M. M.
          (Jahangirnagar University). <em>BanglaFakeNews2025, Version 3.</em> Mendeley Data.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
          <a
            href="https://data.mendeley.com/datasets/c6hf7g5f3t/3"
            target="_blank"
            rel="noreferrer"
            className="chip bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-200"
          >
            DOI: 10.17632/c6hf7g5f3t.3 ↗
          </a>
          <span className="chip bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200">License: CC BY 4.0</span>
          <span className="chip bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">4,000 Bangla Articles (2,000 Real / 2,000 Fake)</span>
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          {isBn
            ? 'বিঃদ্রঃ শুধুমাত্র মূল বাংলা Excel ফাইল দুটি (Bangla_Real_News_Dataset.xlsx ও Bangla_Fake_News_Dataset.xlsx) প্রোডাকশন মডেলে ব্যবহৃত হয়েছে; ইংরেজি অনুবাদ বাদ দেওয়া হয়েছে।'
            : 'Note: Only the two original Bangla Excel files were used in production models; English translations were excluded.'}
        </p>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          {isBn ? 'যাচাইকৃত গবেষণাপত্রসমূহ' : 'Verified Academic Literature'}
        </h2>
        <ol className="space-y-4">
          {PAPERS.map((p) => (
            <li key={p.id} className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 p-4">
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                <span className="font-bold text-indigo-700 dark:text-indigo-300">{p.id}</span> {p.citation}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {isBn ? p.noteBn : p.noteEn}
              </p>
              <a
                href={p.url}
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-block text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                {p.url} ↗
              </a>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
