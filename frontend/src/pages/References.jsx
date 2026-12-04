import { useState } from 'react'
import { Icon, PageHeader } from '../components/ui'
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
  const [copiedId, setCopiedId] = useState('')

  function handleCopy(id, text) {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedId(id)
        setTimeout(() => setCopiedId((prev) => (prev === id ? '' : prev)), 2000)
      }).catch(() => {})
    }
  }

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

      <section className="card border-[#167C83]/30 bg-[#EAF7F8]/45 p-6 dark:border-[#42C8D3]/30 dark:bg-[#142238]">
        <p className="eyebrow">{isBn ? 'প্রাথমিক ডেটাসেট (অপরিবর্তিত মূল উৎস)' : 'Primary Dataset (Fixed Source)'}</p>
        <h2 className="mt-1 font-display text-xl font-bold text-[#172B43] dark:text-[#EDF3FA]">
          BanglaFakeNews2025 — Version 3 (CC BY 4.0)
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#172B43] dark:text-[#EDF3FA]">
          <strong className="font-mono text-[#167C83] dark:text-[#42C8D3]">[7]</strong> Maliha, S., Hossain, M. S. (Bangladesh University of Professionals), &amp; Anwar, M. M.
          (Jahangirnagar University). <em>BanglaFakeNews2025, Version 3.</em> Mendeley Data.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
          <a
            href="https://data.mendeley.com/datasets/c6hf7g5f3t/3"
            target="_blank"
            rel="noreferrer"
            className="chip border border-[#167C83]/30 bg-white text-[#167C83] transition-colors hover:bg-[#EAF7F8] dark:border-[#42C8D3]/30 dark:bg-[#0B1422] dark:text-[#42C8D3]"
          >
            DOI: 10.17632/c6hf7g5f3t.3 ↗
          </a>
          <span className="chip border border-[#25866E]/25 bg-[#EBF7F4] text-[#25866E] dark:border-[#34C79B]/30 dark:bg-[#0E2923] dark:text-[#34C79B]">
            {isBn ? 'লাইসেন্স: CC BY 4.0' : 'License: CC BY 4.0'}
          </span>
          <span className="chip border border-[#DFE6EF] bg-white text-[#172B43] dark:border-[#2A3C53] dark:bg-[#0B1422] dark:text-[#EDF3FA]">
            {isBn ? '৪,০০০ বাংলা সংবাদ (২,০০০ সত্য / ২,০০০ ভুয়া)' : '4,000 Bangla Articles (2,000 Real / 2,000 Fake)'}
          </span>
        </div>
        <p className="mt-3 text-xs text-[#63748A] dark:text-[#A4B3C5]">
          {isBn
            ? 'বিঃদ্রঃ শুধুমাত্র মূল বাংলা Excel ফাইল দুটি (Bangla_Real_News_Dataset.xlsx ও Bangla_Fake_News_Dataset.xlsx) প্রোডাকশন মডেলে ব্যবহৃত হয়েছে; ইংরেজি অনুবাদ বাদ দেওয়া হয়েছে।'
            : 'Note: Only the two original Bangla Excel files were used in production models; English translations were excluded.'}
        </p>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-display text-lg font-bold text-[#172B43] dark:text-[#EDF3FA]">
          {isBn ? 'যাচাইকৃত গবেষণাপত্রসমূহ' : 'Verified Academic Literature'}
        </h2>
        <ol className="space-y-4">
          {PAPERS.map((p) => (
            <li key={p.id} className="rounded-xl border border-[#DFE6EF] bg-[#F5F7FB] p-4 dark:border-[#2A3C53] dark:bg-[#0B1422]/75">
              <p className="text-sm leading-relaxed text-[#172B43] dark:text-[#EDF3FA]">
                <span className="font-mono font-bold text-[#167C83] dark:text-[#42C8D3]">{p.id}</span> {p.citation}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#63748A] dark:text-[#A4B3C5]">
                {isBn ? p.noteBn : p.noteEn}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#DFE6EF] pt-2.5 dark:border-[#2A3C53]">
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block break-all text-xs font-semibold text-[#167C83] hover:underline dark:text-[#42C8D3]"
                >
                  {p.url} ↗
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(p.id, `${p.citation} ${p.url}`)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DFE6EF] bg-white px-2.5 py-1 text-xs font-semibold text-[#63748A] transition-colors hover:border-[#167C83]/40 hover:text-[#167C83] dark:border-[#2A3C53] dark:bg-[#142238] dark:text-[#A4B3C5] dark:hover:text-[#42C8D3]"
                >
                  <Icon name={copiedId === p.id ? 'check' : 'doc'} className="h-3.5 w-3.5" />
                  {copiedId === p.id ? (isBn ? 'কপি হয়েছে' : 'Copied') : (isBn ? 'উদ্ধৃতি কপি' : 'Copy citation')}
                </button>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
