import { describe, expect, it } from 'vitest'
import { STRINGS } from '../../i18nStrings'

describe('i18n translation parity', () => {
  it('has identical non-empty keys in bn and en dictionaries', () => {
    const bnKeys = Object.keys(STRINGS.bn).sort()
    const enKeys = Object.keys(STRINGS.en).sort()
    expect(bnKeys).toEqual(enKeys)
    for (const key of enKeys) {
      expect(typeof STRINGS.bn[key]).toBe('string')
      expect(STRINGS.bn[key].trim().length).toBeGreaterThan(0)
      expect(typeof STRINGS.en[key]).toBe('string')
      expect(STRINGS.en[key].trim().length).toBeGreaterThan(0)
    }
  })
})
