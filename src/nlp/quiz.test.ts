import { describe, expect, it } from 'vitest'
import { generateMicroChecks, splitSentences } from './index'

const passage = 'The copper plate cooled because the fan carried heat away. ' +
  'If the fan stops, the plate will warm, although the room remains cool. ' +
  'The guard, which protects the blades, reduces noise.'

describe('generateMicroChecks', () => {
  it('produces three to five checks and covers all supported formats', () => {
    const checks = generateMicroChecks(passage)
    expect(checks.length).toBeGreaterThanOrEqual(3)
    expect(checks.length).toBeLessThanOrEqual(5)
    expect(new Set(checks.map(check => check.kind))).toEqual(new Set([
      'CLOZE_RECALL', 'LOGIC_LINK_MATCH', 'CORE_SPINE_SPOTTER',
    ]))
  })

  it('returns identical checks and choice order on repeated calls', () => {
    const expected = generateMicroChecks(passage)
    generateMicroChecks('Several heavy blankets covered the empty chair.')
    expect(generateMicroChecks(passage)).toEqual(expected)
  })

  it('grounds every answer in its cited source ranges', () => {
    const sentences = splitSentences(passage)
    for (const check of generateMicroChecks(passage)) {
      const source = sentences[check.sourceSentenceIndex]
      expect(source).toBeDefined()
      for (const { start, end } of check.sourceRanges) {
        expect(start).toBeGreaterThanOrEqual(0)
        expect(end).toBeGreaterThan(start)
        expect(end).toBeLessThanOrEqual(source.length)
      }
      expect(check.sourceRanges.map(({ start, end }) => source.slice(start, end)).join(' '))
        .toBe(check.correctAnswer)
      expect(check.explanation).toContain(check.correctAnswer)
    }
  })

  it('includes exactly one correct choice and only distinct alternatives', () => {
    for (const { choices, correctAnswer } of generateMicroChecks(passage)) {
      expect(choices.length).toBeGreaterThanOrEqual(2)
      expect(choices.length).toBeLessThanOrEqual(4)
      expect(choices.filter(choice => choice === correctAnswer)).toHaveLength(1)
      expect(new Set(choices.map(choice => choice.toLowerCase())).size).toBe(choices.length)
    }
  })

  it('restores the exact quoted sentence when the cloze answer is inserted', () => {
    const source = 'Tiny brine shrimp hatch inside the observation chamber.'
    const cloze = generateMicroChecks(source).find(check => check.kind === 'CLOZE_RECALL')!
    expect(cloze.question.split('\n')[1].replace('____', cloze.correctAnswer)).toBe(source)
    for (const choice of cloze.choices) {
      expect(source.split(/\W+/u)).toContain(choice)
      if (choice !== cloze.correctAnswer) {
        expect(cloze.question.split('\n')[1].replace('____', choice)).not.toBe(source)
      }
    }
  })

  it('asks about a condition and preserves an original multiword connector', () => {
    const source = 'Provided  that the river stays low, the footbridge will remain open.'
    const logic = generateMicroChecks(source).find(check => check.kind === 'LOGIC_LINK_MATCH')
    expect(logic?.correctAnswer).toBe('Provided  that')
    expect(logic?.question).toContain('signal a condition')
    expect(logic?.question.split('\n')[1].replace('____', logic.correctAnswer)).toBe(source)
  })

  it('skips ambiguous markers in indirect questions and time expressions', () => {
    const source = 'Mara asked if the station was open. We have waited since the weekend.'
    expect(generateMicroChecks(source).some(check => check.kind === 'LOGIC_LINK_MATCH')).toBe(false)
  })

  it('uses a coordinating contrast for a logic check without offering two main clauses', () => {
    const source = 'The door stayed locked, but the window opened when Mia pushed the latch.'
    const checks = generateMicroChecks(source)
    expect(checks.find(check => check.kind === 'LOGIC_LINK_MATCH')?.correctAnswer).toBe('but')
    expect(checks.some(check => check.kind === 'CORE_SPINE_SPOTTER')).toBe(false)
  })

  it('keeps the punctuation in an abbreviated example connector', () => {
    const source = 'The bag held small tools, e.g. tweezers and clips.'
    const logic = generateMicroChecks(source).find(check => check.kind === 'LOGIC_LINK_MATCH')
    expect(logic?.correctAnswer).toBe('e.g.')
    expect(logic?.question.split('\n')[1].replace('____', logic.correctAnswer)).toBe(source)
  })

  it('rejoins an interrupted main clause and uses its branch as a distractor', () => {
    const source = 'The guard, which protects the blades, reduces noise.'
    const spine = generateMicroChecks(source).find(check => check.kind === 'CORE_SPINE_SPOTTER')
    expect(spine?.correctAnswer).toBe('The guard reduces noise.')
    expect(spine?.sourceRanges).toHaveLength(2)
    expect(spine?.choices).toContain('which protects the blades')
  })

  it('uses additional cloze targets when the passage has no discourse branches', () => {
    const checks = generateMicroChecks('Several heavy blankets covered the empty chair.')
    expect(checks).toHaveLength(5)
    expect(checks.every(check => check.kind === 'CLOZE_RECALL')).toBe(true)
    expect(new Set(checks.map(check => check.correctAnswer)).size).toBe(5)
  })

  it('preserves source indices when identical sentences are repeated', () => {
    const repeated = 'The lamp went out.'
    const source = `${repeated} ${repeated} Because the wire snapped, the fan stopped.`
    const checks = generateMicroChecks(source)
    expect(checks.some(check => check.sourceSentenceIndex === 1)).toBe(false)
    expect(checks.find(check => check.kind === 'LOGIC_LINK_MATCH')?.sourceSentenceIndex).toBe(2)
  })

  it.each(['', ' \n ', '...', 'Fog.', 'Hush hush hush.'])('skips input with too little evidence (%j)', input => {
    expect(generateMicroChecks(input)).toEqual([])
  })
})
