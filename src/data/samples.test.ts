import { describe, expect, it } from 'vitest'
import { generateMicroChecks, scorePassage, splitSentences } from '../nlp'
import { SAMPLE_PASSAGES } from './samples'

describe('original Day 2 passages', () => {
  it('includes four distinct sample subjects and IDs', () => {
    expect(SAMPLE_PASSAGES.map(sample => sample.subject)).toEqual(['Biology', 'Physics', 'History', 'Literature'])
    expect(new Set(SAMPLE_PASSAGES.map(sample => sample.id)).size).toBe(4)
  })

  it.each(SAMPLE_PASSAGES)('splits and scores $title with at least one sentence at 70 or higher', ({ rawText }) => {
    const sentences = splitSentences(rawText)
    expect(sentences).toHaveLength(5)

    const scores = scorePassage(rawText)
    expect(scores.map(result => result.sentence)).toEqual(sentences)
    expect(scores.every(({ score }) => Number.isInteger(score) && score >= 0 && score <= 100)).toBe(true)
    expect(Math.max(...scores.map(({ score }) => score))).toBeGreaterThanOrEqual(70)
  })

  it.each(SAMPLE_PASSAGES)('generates all three check formats for $title', ({ rawText }) => {
    const checks = generateMicroChecks(rawText)
    expect(checks).toHaveLength(5)
    expect(new Set(checks.map(check => check.kind)).size).toBe(3)
    const sentences = splitSentences(rawText)
    for (const check of checks) {
      const source = sentences[check.sourceSentenceIndex]
      expect(check.sourceRanges.map(({ start, end }) => source.slice(start, end)).join(' ')).toBe(check.correctAnswer)
    }
  })
})
