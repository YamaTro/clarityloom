import type { MicroCheck } from '../nlp/quiz'
import type { ClarityLoomStoreV1 } from './store'

export type CheckAnswers = readonly (string | undefined)[]

export function answerCheck(checks: readonly MicroCheck[], answers: CheckAnswers, index: number, choice: string): CheckAnswers {
  if (answers[index] !== undefined || !checks[index]?.choices.includes(choice)) return answers
  const next = answers.slice()
  next[index] = choice
  return next
}

export function checkProgress(checks: readonly MicroCheck[], answers: CheckAnswers) {
  let answered = 0
  let correct = 0
  checks.forEach((check, index) => {
    const choice = answers[index]
    if (choice === undefined || !check.choices.includes(choice)) return
    answered += 1
    if (choice === check.correctAnswer) correct += 1
  })
  const total = checks.length
  return { total, answered, correct, complete: total > 0 && answered === total }
}

export function recordCheckAttempt(store: ClarityLoomStoreV1, passageId: string, result: ReturnType<typeof checkProgress>): ClarityLoomStoreV1 {
  const passage = store.passages.find(entry => entry.id === passageId)
  if (!result.complete || !passage) return store
  const score = Math.round(result.correct / result.total * 100)
  return {
    ...store,
    passages: store.passages.map(entry => entry.id === passageId ? {
      ...entry,
      checkAttempts: entry.checkAttempts + 1,
      checkBestScore: Math.max(entry.checkBestScore ?? 0, score),
    } : entry),
    stats: {
      ...store.stats,
      passagesCompleted: store.stats.passagesCompleted + Number(passage.checkAttempts === 0),
      checksPassed: store.stats.checksPassed + result.correct,
    },
  }
}
