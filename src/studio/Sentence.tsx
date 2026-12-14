import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { decomposeSentence, splitSyllables, type ClauseKind, type ClauseSegment, type CognitiveLoad } from '../nlp'
import { loadLevel, segmentSentence } from './reading'
import { inspectWord } from './store'

const BRANCH_LABELS: Record<Exclude<ClauseKind, 'CORE_SPINE'>, string> = {
  CAUSE_EFFECT: 'Cause / Effect',
  CONTRAST: 'Contrast',
  CONDITION: 'Condition',
  EXAMPLE: 'Example',
  ELABORATION: 'Elaboration',
}

function ClauseUnfolder({ sentence, breakdown }: { sentence: string; breakdown: CognitiveLoad['breakdown'] }) {
  const clauses = useMemo(() => decomposeSentence(sentence), [sentence])
  const core = clauses.find(clause => clause.kind === 'CORE_SPINE')
  const branches = clauses.filter((clause): clause is ClauseSegment & { kind: keyof typeof BRANCH_LABELS } =>
    clause.kind !== 'CORE_SPINE',
  )
  const { length, nestingDepth, lexicalRarity, passiveNominalization } = breakdown
  const factors = [
    { label: 'Length', factor: length, evidence: `${length.wordCount} words` },
    { label: 'Nesting depth', factor: nestingDepth, evidence: `Estimated depth ${nestingDepth.depth}` },
    { label: 'Lexical rarity', factor: lexicalRarity, evidence: `${lexicalRarity.words.length} flagged words` },
    {
      label: 'Passive / nominalization',
      factor: passiveNominalization,
      evidence: `${passiveNominalization.passivePhrases.length} passive, ${passiveNominalization.nominalizations.length} nominalized`,
    },
  ]

  return (
    <div className="unfolder">
      <div className="clause-tree">
        <div className="core-spine">
          <h3>Core spine</h3>
          <p>{core ? <mark>{core.text}</mark> : 'No main clause detected.'}</p>
        </div>
        {branches.length ? (
          <div className="branches">
            {branches.map((clause, index) => (
              <details className="branch" data-kind={clause.kind} key={index}>
                <summary>
                  <span className="branch-kind">{BRANCH_LABELS[clause.kind]}</span>
                  {clause.marker && <span className="branch-marker">{clause.marker}</span>}
                </summary>
                <p>{clause.text}</p>
              </details>
            ))}
          </div>
        ) : <p className="empty-branches">No discourse branches detected.</p>}
      </div>
      <details className="score-details" open>
        <summary>Load breakdown</summary>
        <dl className="factor-list">
          {factors.map(({ label, factor, evidence }) => (
            <div className="factor" key={label}>
              <dt>{label}</dt>
              <dd>{factor.points}/{factor.maxPoints}</dd>
              <dd className="factor-evidence">
                <span className="factor-track" aria-hidden="true">
                  <span style={{ width: `${factor.points / factor.maxPoints * 100}%` }} />
                </span>
                {evidence}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  )
}

export interface WordSelection {
  index: number
  text: string
}

function WordPopover({ selected, savedWords, onSave, onClose }: {
  selected: WordSelection
  savedWords: ReadonlySet<string>
  onSave: (word: ReturnType<typeof inspectWord>) => void
  onClose: () => void
}) {
  const id = useId()
  const closeButton = useRef<HTMLButtonElement>(null)
  const details = useMemo(() => inspectWord(selected.text), [selected.text])
  const saved = savedWords.has(details.word)

  useEffect(() => {
    closeButton.current?.focus()
  }, [selected])

  return (
    <section className="word-popover" aria-labelledby={id} onKeyDown={event => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }}>
      <div className="word-heading">
        <h3 id={id}>{selected.text}</h3>
        <button ref={closeButton} type="button" className="word-close" aria-label="Close word details" onClick={onClose}>×</button>
      </div>
      <dl className="word-details">
        <dt>Syllables</dt>
        <dd>{details.syllables || 'No English syllable split available.'}</dd>
        <dt>Roots and affixes</dt>
        <dd>{details.morphemes.length ? (
          <ul>
            {details.morphemes.map(({ part, meaning, origin }) => (
              <li key={part}><strong>{part}</strong> {meaning} <span>({origin})</span></li>
            ))}
          </ul>
        ) : 'No glossary matches.'}</dd>
      </dl>
      <button type="button" className="button button-primary" aria-disabled={saved} onClick={() => {
        if (!saved) onSave(details)
      }}>{saved ? 'Saved to Word Bank' : 'Save to Word Bank'}</button>
      <span className="sr-only" role="status">{saved ? 'Word saved to your Word Bank.' : ''}</span>
    </section>
  )
}

interface SentenceProps extends CognitiveLoad {
  sentence: string
  index: number
  expanded: boolean
  onToggle: () => void
  selectedWord?: WordSelection
  onSelectWord: (selected?: WordSelection) => void
  savedWords: ReadonlySet<string>
  onSaveWord: (word: ReturnType<typeof inspectWord>) => void
  syllableDots?: boolean
  ruler?: boolean
  source?: boolean
  spokenWordStart?: number
}

export function Sentence({
  sentence, index, score, breakdown, expanded, onToggle, selectedWord, onSelectWord, savedWords, onSaveWord,
  syllableDots, ruler, source, spokenWordStart,
}: SentenceProps) {
  const id = useId()
  const [wordIndex, setWordIndex] = useState(0)
  const words = useRef<HTMLDivElement>(null)
  const parts = useMemo(() => segmentSentence(sentence), [sentence])
  const displayParts = useMemo(() => parts.map(part => ({
    ...part,
    syllables: syllableDots && part.isWord ? splitSyllables(part.text) : [],
  })), [parts, syllableDots])
  const flagged = useMemo(() => new Set(breakdown.lexicalRarity.words.map(({ word }) => word)), [breakdown])
  let nextIndex = 0

  useEffect(() => {
    const text = words.current
    if (!ruler || !text) return
    function placeRuler() {
      if (!text) return
      const target = text.querySelector('[data-speaking="true"]') ??
        text.querySelector('button:focus') ?? text.querySelector('button[tabindex="0"]')
      if (!target) return
      const textTop = text.getBoundingClientRect().top
      const bounds = target.getBoundingClientRect()
      const lineHeight = Number.parseFloat(getComputedStyle(text).lineHeight)
      text.style.setProperty('--ruler-y', `${Math.max(0, bounds.top - textTop + (bounds.height - lineHeight) / 2)}px`)
    }
    placeRuler()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(placeRuler) : undefined
    observer?.observe(text)
    return () => observer?.disconnect()
  }, [ruler, spokenWordStart, wordIndex, displayParts])

  function moveWordFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const buttons = event.currentTarget.querySelectorAll('button')
    let target: number
    switch (event.key) {
      case 'ArrowLeft': target = Math.max(wordIndex - 1, 0); break
      case 'ArrowRight': target = Math.min(wordIndex + 1, buttons.length - 1); break
      case 'Home': target = 0; break
      case 'End': target = buttons.length - 1; break
      default: return
    }
    event.preventDefault()
    event.stopPropagation()
    buttons[target]?.focus()
  }

  return (
    <li className="sentence" data-load={loadLevel(score)} data-open={expanded} data-source={source || undefined} data-sentence-index={index}>
      <button type="button" className="sentence-toggle" aria-controls={`${id}-clauses`} aria-expanded={expanded} onClick={onToggle}>
        <span className="sentence-number">Sentence {index + 1}</span>
        <span className="load-badge"><span className="sr-only">Cognitive load </span>{score}<span className="score-denominator"> / 100</span></span>
        <span className="unfold-action">{expanded ? 'Fold' : 'Unfold'} <span className="chevron" aria-hidden="true" /></span>
      </button>
      <div className="sentence-text" role="group" aria-label={`Words in sentence ${index + 1}`} data-ruler={ruler || undefined} ref={words} onKeyDown={moveWordFocus}>
        {displayParts.map(({ text, start, isWord, isToken, syllables }) => {
          const speaking = start === spokenWordStart || undefined
          if (!isWord) return isToken ? <span key={start} data-speaking={speaking}>{text}</span> : <Fragment key={start}>{text}</Fragment>
          const currentIndex = nextIndex++
          const selected = selectedWord?.index === currentIndex
          return (
            <button
              type="button"
              className="word-token"
              data-flagged={flagged.has(text)}
              data-speaking={speaking}
              key={start}
              tabIndex={wordIndex === currentIndex ? 0 : -1}
              aria-label={syllables.length > 1 ? text : undefined}
              aria-expanded={selected}
              onFocus={() => setWordIndex(currentIndex)}
              onClick={() => onSelectWord(selected ? undefined : { index: currentIndex, text })}
            >{syllables.length > 1 ? syllables.map((syllable, index) => (
              <Fragment key={index}>{index > 0 && <span aria-hidden="true">·</span>}{syllable}</Fragment>
            )) : text}</button>
          )
        })}
      </div>
      {selectedWord && (
        <WordPopover selected={selectedWord} savedWords={savedWords} onSave={onSaveWord} onClose={() => {
          words.current?.querySelectorAll('button')[selectedWord.index]?.focus()
          onSelectWord()
        }} />
      )}
      <div id={`${id}-clauses`} hidden={!expanded}>
        {expanded && <ClauseUnfolder sentence={sentence} breakdown={breakdown} />}
      </div>
    </li>
  )
}
