import { describe, expect, it } from 'vitest'
import { generateMicroChecks } from '../nlp/quiz'
import { answerCheck, checkProgress, recordCheckAttempt } from './checks'
import { defaultStore } from './store'

const original = defaultStore()
const passage = original.passages[0]
const checks = generateMicroChecks(passage.rawText)

describe('Active Check scoring', () => {
  it('accepts a choice once and rejects unknown checks and choices', () => {
    const answers = answerCheck(checks, [], 0, checks[0].correctAnswer)
    const other = checks[0].choices.find(choice => choice !== checks[0].correctAnswer)!
    expect(answers).toEqual([checks[0].correctAnswer])
    expect(answerCheck(checks, answers, 0, other)).toBe(answers)
    expect(answerCheck(checks, answers, 1, 'invented choice')).toBe(answers)
    expect(answerCheck(checks, answers, -1, other)).toBe(answers)
  })

  it('scores a partial attempt even when questions are answered out of order', () => {
    const choice = checks[2].choices.find(option => option !== checks[2].correctAnswer)!
    const answers = answerCheck(checks, [], 2, choice)
    expect(checkProgress(checks, answers)).toEqual({ total: 5, answered: 1, correct: 0, complete: false })
    expect(recordCheckAttempt(original, passage.id, checkProgress(checks, answers))).toBe(original)
  })

  it('does not mark an empty quiz as complete', () => {
    expect(checkProgress([], [])).toEqual({ total: 0, answered: 0, correct: 0, complete: false })
  })

  it('records attempts, retains the best score, and counts completed passages only once', () => {
    const correct = checks.map(check => check.correctAnswer)
    const wrong = checks.map(check => check.choices.find(choice => choice !== check.correctAnswer))
    const first = recordCheckAttempt(original, passage.id, checkProgress(checks, correct))
    const second = recordCheckAttempt(first, passage.id, checkProgress(checks, wrong))
    expect(second.passages[0]).toMatchObject({ checkBestScore: 100, checkAttempts: 2 })
    expect(second.stats).toEqual({ passagesCompleted: 1, sentencesUnfolded: 0, checksPassed: 5 })
    expect(second.passages[1]).toBe(original.passages[1])
    expect(original.passages[0]?.checkAttempts).toBe(0)
  })
})
