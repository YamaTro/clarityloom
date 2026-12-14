import { describe, expect, it } from 'vitest'
import { lookupMorphemes, MORPHEMES, splitSyllables } from './index'

describe('splitSyllables', () => {
  it('handles a long compound in an original field note', () => {
    const note = 'Our model tracked Thermoregulation inside a paper tent.'
    expect(splitSyllables(note.split(' ')[3])).toEqual(['Ther', 'mo', 'reg', 'u', 'la', 'tion'])
  })

  it('uses consonant clusters, a silent e, and an initial consonant y', () => {
    expect(splitSyllables('magnet')).toEqual(['mag', 'net'])
    expect(splitSyllables('slide')).toEqual(['slide'])
    expect(splitSyllables('yellow')).toEqual(['yel', 'low'])
  })

  it('handles final consonant-le and common vowel sequences', () => {
    expect(splitSyllables('candle')).toEqual(['can', 'dle'])
    expect(splitSyllables('boat')).toEqual(['boat'])
    expect(splitSyllables('quiet')).toEqual(['qui', 'et'])
  })

  it('keeps spelling across compound boundaries and handles reduced endings', () => {
    expect(splitSyllables('make-believe').join('')).toBe('make-believe')
    expect(splitSyllables('make-believe')[0]).toBe('make-')
    expect(splitSyllables('sailed')).toEqual(['sailed'])
    expect(splitSyllables('toy')).toEqual(['toy'])
    expect(splitSyllables('2.75')).toEqual([])
  })
})

describe('lookupMorphemes', () => {
  it('includes at least 150 Greek or Latin entries with unique spellings and definitions', () => {
    const classical = MORPHEMES.filter(entry => entry.origin === 'Greek' || entry.origin === 'Latin')
    expect(classical.length).toBeGreaterThanOrEqual(150)
    expect(new Set(MORPHEMES.map(entry => entry.part)).size).toBe(MORPHEMES.length)
    expect(MORPHEMES.every(entry => entry.meaning.trim())).toBe(true)
  })

  it('returns consecutive combining forms and a suffix in reading order', () => {
    expect(lookupMorphemes('Thermoregulation.')).toEqual([
      { part: 'thermo-', meaning: 'heat', origin: 'Greek' },
      { part: 'regul-', meaning: 'guide or control', origin: 'Latin' },
      { part: '-tion', meaning: 'action, process, or result', origin: 'Latin' },
    ])
  })

  it('recognizes adjacent Greek forms and an instrument suffix', () => {
    expect(lookupMorphemes('electrocardiogram').map(entry => entry.part)).toEqual([
      'electro-',
      'cardio-',
      '-gram',
    ])
    expect(lookupMorphemes('microscope').map(entry => entry.part)).toEqual(['micro-', '-scope'])
  })

  it('ignores unmatched words and common interior lookalikes', () => {
    expect(lookupMorphemes('garden')).toEqual([])
    expect(lookupMorphemes('nobody')).toEqual([])
    expect(lookupMorphemes('a notebook')).toEqual([])
  })

  it.each([
    ['Glycolysis', ['glyco-', '-lysis']],
    ['Homeostasis', ['homeo-', '-stasis']],
    ['Chlorophyll', ['chloro-', '-phyll']],
    ['Cytoplasm', ['cyto-', '-plasm']],
    ['Atmosphere', ['atmo-', '-sphere']],
    ['QuAdri-form!', ['quadri-', '-form']],
  ])('recognizes the expanded glossary in %s', (word, parts) => {
    expect(lookupMorphemes(word).map(entry => entry.part)).toEqual(parts)
  })

  it('keeps origin and meaning in new lookup results', () => {
    expect(lookupMorphemes('millimeter')).toEqual([
      { part: 'milli-', meaning: 'a thousandth', origin: 'Latin' },
      { part: '-meter', meaning: 'measuring instrument', origin: 'Greek' },
    ])
  })
})
