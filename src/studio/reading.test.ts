import { describe, expect, it } from 'vitest'
import { SAMPLE_PASSAGES } from '../data/samples'
import { generateMicroChecks, scorePassage } from '../nlp'
import { analyzePassage, HARDEST_LOAD, loadLevel, segmentSentence } from './reading'

describe('Studio passage analysis', () => {
  it('summarizes the same sentence scores the reading canvas will show', () => {
    const text = SAMPLE_PASSAGES[0].rawText
    const scores = scorePassage(text)
    const summary = analyzePassage(text)
    expect(summary.sentences).toEqual(scores)
    expect(summary.averageLoad).toBe(Math.round(scores.reduce((sum, entry) => sum + entry.score, 0) / scores.length))
    expect(summary.hardestCount).toBe(scores.filter(entry => entry.score >= HARDEST_LOAD).length)
    expect(summary.hardestCount).toBeGreaterThan(0)
  })

  it('estimates reading time at 200 words per minute and handles an empty passage', () => {
    expect(analyzePassage('word '.repeat(200)).readSeconds).toBe(60)
    expect(analyzePassage('\n ')).toEqual({ sentences: [], averageLoad: 0, hardestCount: 0, readSeconds: 0 })
  })

  it('separates load bands at 40 and 70 points', () => {
    expect([0, 39, 40, 69, 70, 100].map(loadLevel)).toEqual(['low', 'low', 'moderate', 'moderate', 'high', 'high'])
  })

  it('offers inspection for words while preserving spaces, punctuation and numbers', () => {
    const text = '“Mara’s lamp is 3.5 cm wide,”\n wrote Ana-Maria.'
    const segments = segmentSentence(text)
    expect(segments.map(part => part.text).join('')).toBe(text)
    expect(segments.filter(part => part.isWord).map(part => part.text)).toEqual([
      'Mara’s', 'lamp', 'is', 'cm', 'wide', 'wrote', 'Ana-Maria',
    ])
    expect(segmentSentence('')).toEqual([])
  })

  it.each([
    { label: 'URLs', sentences: ['Open https://example.org/notes?rate=2.75.', 'The link is in the notes.'] },
    { label: 'emoji and joiners', sentences: ['👩‍🔬🌱'] },
    { label: 'CJK', sentences: ['她说：「准备好了吗？」', '次へ進みます。', '괜찮아요！'], separator: '' },
    { label: 'numbers and decimals', sentences: ['3.14 1,234.56 7.5%.', '42'] },
    { label: 'abbreviations', sentences: ['Dr. Ito checked Fig. 2, e.g. the lower line.', 'The label was clear.'] },
    { label: 'quoted dialogue', sentences: ['“Ready?” she asked.', '“Ready!”'] },
    { label: 'all-caps input', sentences: ['THE WINDOW OPENED.', 'WE HEARD RAIN.'] },
    { label: 'no terminal punctuation', sentences: ['Leave the last line open'] },
    { label: 'a single word', sentences: ['Stillness'] },
    { label: 'repeated sentences', sentences: ['The lamp stood still.', 'The lamp stood still.', 'The lamp stood still.'] },
  ])('preserves and safely analyzes $label', ({ sentences, separator = ' ' }) => {
    const text = sentences.join(separator)
    const analysis = analyzePassage(text)
    expect(analysis.sentences.map(({ sentence }) => sentence)).toEqual(sentences)
    for (const { sentence, score } of analysis.sentences) {
      expect(segmentSentence(sentence).map(({ text: part }) => part).join('')).toBe(sentence)
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(100)
    }
    const checks = generateMicroChecks(text)
    expect(checks.length).toBeLessThanOrEqual(5)
    if (new Set(sentences).size === 1) expect(checks.every(check => check.sourceSentenceIndex === 0)).toBe(true)
    if (sentences[0] === 'Stillness' || sentences[0] === '👩‍🔬🌱') expect(checks).toEqual([])
  })
})
