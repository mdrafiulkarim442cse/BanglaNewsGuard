import { describe, expect, it } from 'vitest'
import { buildHighlightedSegments } from '../highlightBanglaTokens'

describe('buildHighlightedSegments (Bangla inline XAI highlighter)', () => {
  it('preserves original text verbatim and highlights repeated Bangla words safely', () => {
    const text = 'ঢাকায় আজ ভুয়া খবর ছড়িয়েছে, তাই ভুয়া দাবি যাচাই করুন।'
    const feats = [{ token: 'ভুয়া', contribution: 0.42, direction: 'towards_predicted' }]
    const res = buildHighlightedSegments(text, feats)

    expect(res.segments.map((s) => s.text).join('')).toBe(text)
    const highlighted = res.segments.filter((s) => s.highlighted)
    expect(highlighted).toHaveLength(2)
    expect(highlighted.every((s) => s.text === 'ভুয়া')).toBe(true)
    expect(res.unmatchedTokens).toEqual([])
  })

  it('prevents partial substring matches inside longer Bangla words and keeps punctuation untouched', () => {
    const text = 'সংবাদপত্র ও সংবাদ, উভয়ই ঢাকা-চট্টগ্রাম রুটে।'
    const feats = [{ token: 'সংবাদ', contribution: -0.25, direction: 'against_predicted' }]
    const res = buildHighlightedSegments(text, feats)

    expect(res.segments.map((s) => s.text).join('')).toBe(text)
    const highlighted = res.segments.filter((s) => s.highlighted)
    // "সংবাদপত্র" must NOT match the partial prefix "সংবাদ"
    expect(highlighted).toHaveLength(1)
    expect(highlighted[0].text).toBe('সংবাদ')
  })

  it('handles ZWJ/ZWNJ and decomposed Unicode forms while displaying untouched original characters', () => {
    const decomposed = 'তৈরি হয়ে\u200Cছে এবং ক\u09DCা ব্যবস্থা।'.replace('হয়ে', 'হ\u09AF\u09BCে')
    const feats = [
      { token: 'হয়েছে', contribution: 0.31, direction: 'towards_predicted' },
      { token: 'কড়া', contribution: 0.18, direction: 'towards_predicted' },
    ]
    const res = buildHighlightedSegments(decomposed, feats)

    expect(res.segments.map((s) => s.text).join('')).toBe(decomposed)
    const highlightedTexts = res.segments.filter((s) => s.highlighted).map((s) => s.text)
    expect(highlightedTexts.length).toBe(2)
    expect(highlightedTexts[0]).toContain('\u200C')
  })

  it('highlights Bangla bigrams across spaces/punctuation and skips malformed/incorrect offsets safely', () => {
    const text = 'বাংলাদেশ ক্রিকেট দল জয় পেয়েছে, অভূতপূর্ব ঘটনা।'
    const feats = [
      // Wrong offset deliberately points at unrelated characters ("ক্রিক")
      { token: 'ভুয়া', contribution: 0.5, start: 9, end: 13, direction: 'towards_predicted' },
      { token: 'ক্রিকেট দল', contribution: -0.61, direction: 'against_predicted' },
    ]
    const res = buildHighlightedSegments(text, feats)

    expect(res.segments.map((s) => s.text).join('')).toBe(text)
    const highlighted = res.segments.filter((s) => s.highlighted)
    expect(highlighted).toHaveLength(1)
    expect(highlighted[0].text).toBe('ক্রিকেট দল')
    expect(res.unmatchedTokens).toContain('ভুয়া')
  })

  it('returns plain neutral segment safely when contribution data is empty or missing', () => {
    const text = 'স্বাভাবিক বাংলা সংবাদ।'
    expect(buildHighlightedSegments(text, []).segments).toEqual([{ text, highlighted: false }])
    expect(buildHighlightedSegments(text, null).segments).toEqual([{ text, highlighted: false }])
  })
})
