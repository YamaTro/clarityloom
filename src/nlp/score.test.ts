import { describe, expect, it } from 'vitest'
import { COMMON_WORDS, scorePassage, scoreSentence } from './index'

describe('Cognitive Load Index', () => {
  it('reports all four point contributions and the original word count', () => {
    const result = scoreSentence('The jar stayed cool.')
    expect(result).toEqual({
      score: 3,
      breakdown: {
        length: { points: 3, maxPoints: 30, wordCount: 4 },
        nestingDepth: { points: 0, maxPoints: 30, depth: 0 },
        lexicalRarity: { points: 0, maxPoints: 25, words: [] },
        passiveNominalization: { points: 0, maxPoints: 15, passivePhrases: [], nominalizations: [] },
      },
    })
  })

  it('counts stacked embeddings more heavily than sibling clauses', () => {
    const nested = scoreSentence('We left because Mara thought that the raft which we built would sink.')
    const siblings = scoreSentence('If Mara calls, we will wait, although the raft is ready.')
    expect(nested.breakdown.nestingDepth.depth).toBe(3)
    expect(siblings.breakdown.nestingDepth.depth).toBe(1)
    expect(nested.score).toBeGreaterThan(siblings.score)
  })

  it('records rare words, a passive phrase with an adverb, and nominalizations', () => {
    const { breakdown } = scoreSentence('The crystallization was carefully monitored during sedimentation.')
    expect(breakdown.lexicalRarity.words).toContainEqual({ word: 'crystallization', signal: 'strong' })
    expect(breakdown.passiveNominalization.passivePhrases).toEqual(['was carefully monitored'])
    expect(breakdown.passiveNominalization.nominalizations).toEqual(['crystallization', 'sedimentation'])
    expect(breakdown.passiveNominalization.points).toBe(15)
  })

  it('recognizes irregular participles without counting an adjective or a later clause', () => {
    const { breakdown } = scoreSentence('The card was drawn, the guide was tired, and the lamp was, as expected, dim.')
    expect(breakdown.passiveNominalization.passivePhrases).toEqual(['was drawn'])
  })

  it('stays between zero and one hundred and adds exactly across factors', () => {
    const dense = scoreSentence(
      'The hyperpolarization and crystallization were observed because our reconstruction suggested that ' +
      'the compartment which the researchers had already sealed was temporarily destabilized by oscillations ' +
      'from the electromechanical apparatus that an international collaboration had unexpectedly recalibrated ' +
      'during the redistribution of laboratory instrumentation and piezoelectric transducers.',
    )
    expect(scoreSentence('...').score).toBe(0)
    expect(dense.score).toBe(100)
    expect(dense.score).toBe(Object.values(dense.breakdown).reduce((sum, factor) => sum + factor.points, 0))
  })

  it('scores every passage sentence in order', () => {
    const passage = 'Dr. Lam moved the tray 2.5 cm. Then the water stopped dripping.'
    const results = scorePassage(passage)
    expect(results.map(result => result.sentence)).toEqual([
      'Dr. Lam moved the tray 2.5 cm.',
      'Then the water stopped dripping.',
    ])
    expect(results[0].breakdown.length.wordCount).toBe(7)
  })

  it('ships about two thousand distinct familiar words and inflections', () => {
    expect(COMMON_WORDS.size).toBeGreaterThanOrEqual(1900)
    expect(COMMON_WORDS.size).toBeLessThanOrEqual(2200)
    for (const word of ['the', 'running', 'comfortable', 'grandmother', 'information']) {
      expect(COMMON_WORDS.has(word)).toBe(true)
    }
  })

  it('exempts familiar long words regardless of casing', () => {
    const { lexicalRarity } = scoreSentence('Our Grandmother found COMFORTABLE shoes in the neighborhood.').breakdown
    expect(lexicalRarity).toEqual({ points: 0, maxPoints: 25, words: [] })
  })

  it('recognizes familiar possessives with straight and curly apostrophes', () => {
    const { lexicalRarity } = scoreSentence("The grandmother’s hat fell near the librarian's desk.").breakdown
    expect(lexicalRarity.words).not.toContainEqual(expect.objectContaining({ word: 'grandmother’s' }))
    expect(lexicalRarity.words).toContainEqual(expect.objectContaining({ word: "librarian's" }))
  })

  it('assigns a lighter signal to short unfamiliar terms', () => {
    const short = scoreSentence('A quark is tiny.').breakdown.lexicalRarity
    const long = scoreSentence('A piezoelectric device moved.').breakdown.lexicalRarity
    expect(short.words).toEqual([{ word: 'quark', signal: 'moderate' }])
    expect(long.words).toEqual([{ word: 'piezoelectric', signal: 'strong' }])
    expect(short.points).toBeGreaterThan(0)
    expect(short.points).toBeLessThan(long.points)
  })
})
