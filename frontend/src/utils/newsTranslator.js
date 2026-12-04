// Independent offline news content translation preference & deterministic lexical preview helper.
// IMPORTANT: Never modifies stored SQLite history, dataset records, or text sent to ML pipelines.

export const NEWS_TRANSLATION_STORAGE_KEY = 'bng-news-translation'
export const NEWS_TRANSLATION_MODES = ['never', 'en-to-bn', 'bn-to-en']

const BN_TO_EN_DIGITS = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
}

const EN_TO_BN_DIGITS = {
  0: '০', 1: '১', 2: '২', 3: '৩', 4: '৪',
  5: '৫', 6: '৬', 7: '৭', 8: '৮', 9: '৯',
}

const EN_BN_PAIRS = [
  ['breaking news', 'সর্বশেষ সংবাদ'],
  ['fake news', 'ভুয়া সংবাদ'],
  ['real news', 'সত্য সংবাদ'],
  ['weather department', 'আবহাওয়া অধিদপ্তর'],
  ['heavy rain', 'ভারী বৃষ্টি'],
  ['bangladesh', 'বাংলাদেশ'],
  ['dhaka', 'ঢাকা'],
  ['cricket', 'ক্রিকেট'],
  ['government', 'সরকার'],
  ['ministry', 'মন্ত্রণালয়'],
  ['rumor', 'গুজব'],
  ['viral', 'ভাইরাল'],
  ['claim', 'দাবি'],
  ['confirmed', 'নিশ্চিত'],
  ['report', 'প্রতিবেদন'],
  ['today', 'আজ'],
  ['tomorrow', 'আগামীকাল'],
  ['president', 'রাষ্ট্রপতি'],
  ['prime minister', 'প্রধানমন্ত্রী'],
  ['parliament', 'সংসদ'],
  ['hospital', 'হাসপাতাল'],
  ['university', 'বিশ্ববিদ্যালয়'],
  ['metro rail', 'মেট্রোরেল'],
  ['rain', 'বৃষ্টি'],
  ['match', 'ম্যাচ'],
  ['team', 'দল'],
  ['won', 'জিতেছে'],
]

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function convertDigits(text, targetLang) {
  if (!text) return ''
  if (targetLang === 'bn') {
    return String(text).replace(/[0-9]/g, (d) => EN_TO_BN_DIGITS[d] ?? d)
  }
  return String(text).replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] ?? d)
}

/**
 * Generates a lightweight offline display preview for news headlines/content when the user
 * explicitly picks `en-to-bn` or `bn-to-en` in News Content Translation settings.
 * Returns null in `never` mode (the default). Original text is always preserved unmodified.
 */
export function buildOfflineNewsPreview(text, mode) {
  if (!text || !mode || mode === 'never') return null
  let out = String(text)
  if (mode === 'en-to-bn') {
    for (const [en, bn] of EN_BN_PAIRS) {
      out = out.replace(new RegExp(`\\b${escapeRegex(en)}\\b`, 'gi'), bn)
    }
    out = convertDigits(out, 'bn')
    return out
  }
  if (mode === 'bn-to-en') {
    for (const [en, bn] of EN_BN_PAIRS) {
      out = out.replace(new RegExp(escapeRegex(bn), 'g'), en)
    }
    out = convertDigits(out, 'en')
    return out
  }
  return null
}
