import { useMemo, useRef } from 'react'
import { generateMicroChecks, type MicroCheckKind } from '../nlp/quiz'
import { answerCheck, checkProgress, type CheckAnswers } from './checks'
import type { Passage } from './store'

const CHECK_LABELS: Record<MicroCheckKind, string> = {
  CLOZE_RECALL: 'Cloze Recall',
  LOGIC_LINK_MATCH: 'Logic-Link Match',
  CORE_SPINE_SPOTTER: 'Core-Spine Spotter',
}

export function ActiveCheck({ passage, answers, onAnswersChange, onSource }: {
  passage: Passage
  answers: CheckAnswers
  onAnswersChange: (answers: CheckAnswers, completed?: ReturnType<typeof checkProgress>) => void
  onSource: (index: number) => void
}) {
  const checks = useMemo(() => generateMicroChecks(passage.rawText), [passage.rawText])
  const progress = checkProgress(checks, answers)
  const firstPrompt = useRef<HTMLHeadingElement>(null)

  function choose(index: number, choice: string) {
    const next = answerCheck(checks, answers, index, choice)
    if (next === answers) return
    const result = checkProgress(checks, next)
    onAnswersChange(next, result.complete ? result : undefined)
  }

  return (
    <section className="study-view" aria-labelledby="check-heading">
      <div className="studio-heading">
        <h1 id="check-heading" tabIndex={-1}>Active Check</h1>
        <p>{passage.title}</p>
      </div>
      {checks.length > 0 ? (
        <>
          <div className="check-summary">
            <div className="check-score" role="status" aria-atomic="true">
              <p><strong>Score</strong> {progress.correct} of {progress.total} correct
                {progress.complete && ` (${Math.round(progress.correct / progress.total * 100)}%)`}</p>
              <p>{progress.answered} of {progress.total} answered</p>
            </div>
            {passage.checkBestScore !== null && <p>Best score {passage.checkBestScore}%</p>}
            {progress.complete && <button type="button" className="button" onClick={() => {
              onAnswersChange([])
              firstPrompt.current?.focus()
            }}>Try again</button>}
          </div>
          <ol className="check-list" role="list">
            {checks.map((check, index) => {
              const [prompt, ...excerpt] = check.question.split('\n')
              const selected = answers[index]
              const answered = selected !== undefined
              const correct = selected === check.correctAnswer
              const id = `check-${index}`
              return (
                <li key={id} className="study-panel">
                  <p className="check-format">{index + 1}. {CHECK_LABELS[check.kind]}</p>
                  <h2 id={id} ref={index === 0 ? firstPrompt : undefined} tabIndex={index === 0 ? -1 : undefined}>{prompt}</h2>
                  <blockquote className="check-excerpt">{excerpt.join('\n')}</blockquote>
                  <div className="check-choices" role="group" aria-labelledby={id}>
                    {check.choices.map(choice => (
                      <button type="button" key={choice} className="button check-choice" aria-pressed={choice === selected}
                        aria-disabled={answered} tabIndex={answered && choice !== selected ? -1 : undefined}
                        data-result={answered ? choice === check.correctAnswer ? 'correct' : choice === selected ? 'incorrect' : undefined : undefined}
                        onClick={() => choose(index, choice)}>{choice}</button>
                    ))}
                  </div>
                  <div role="status">
                    {answered && <p className="check-feedback"><strong>{correct ? 'Correct.' : 'Incorrect.'}</strong> {check.explanation}</p>}
                  </div>
                  {answered && (
                    <a className="source-link" href="#main-content" onClick={event => {
                      event.preventDefault()
                      onSource(check.sourceSentenceIndex)
                    }}>Jump back to source sentence <span>({check.sourceSentenceIndex + 1})</span></a>
                  )}
                </li>
              )
            })}
          </ol>
        </>
      ) : <p className="study-panel">This passage has too little distinct text to make a check. Open a sample or try a longer passage in Studio.</p>}
    </section>
  )
}
