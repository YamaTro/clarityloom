import { decomposeSentence, type ClauseSegment } from './clauses'
import { COMMON_WORDS } from './commonWords'
import { splitSentences } from './sentences'
import { normalizeWord, WORD_PATTERN } from './tokens'

export type MicroCheckKind = 'CLOZE_RECALL' | 'LOGIC_LINK_MATCH' | 'CORE_SPINE_SPOTTER'

export interface MicroCheck {
  kind: MicroCheckKind
  question: string
  choices: string[]
  correctAnswer: string
  explanation: string
  /** Zero-based index into splitSentences(passage). */
  sourceSentenceIndex: number
  /** Ranges into the source sentence whose text, joined by spaces, gives the answer. */
  sourceRanges: ClauseSegment['ranges']
}

type CheckDraft = Omit<MicroCheck, 'choices'> & { distractors?: string[] }

const BLANK = '____'
const CHECK_LIMIT = 5
const DEPENDENT_MARKER = /^(?:because(?: of)?|although|even though|though|whereas|if|even if|unless|provided that|as long as|only if|which|who|whose)$/u
const LOGIC_LINKS = {
  CAUSE_EFFECT: { relation: 'a cause or result', example: 'because', pattern: /^(?:because(?: of)?|so|as a result|therefore|consequently|hence)$/u },
  CONTRAST: { relation: 'a contrast', example: 'although', pattern: /^(?:although|even though|whereas|but|however|nevertheless|in contrast|on the other hand)$/u },
  CONDITION: { relation: 'a condition', example: 'unless', pattern: /^(?:if|unless|only if|provided that)$/u },
  EXAMPLE: { relation: 'an example', example: 'for example', pattern: /^(?:for example|for instance|such as|e\.g\.)$/u },
  ELABORATION: { relation: 'a restatement', example: 'in other words', pattern: /^(?:in other words|i\.e\.)$/u },
}

function choiceKey(text: string): string {
  return normalizeWord(text).trim().replace(/\s+/gu, ' ').replace(/[.!?…]+$/u, '')
}

function followsClauseBoundary(sentence: string, start: number): boolean {
  return start === 0 || /[,;:—]\s*$/u.test(sentence.slice(0, start))
}

function withBlank(sentence: string, start: number, end: number): string {
  return sentence.slice(0, start) + BLANK + sentence.slice(end)
}

function clozeChecks(sentence: string, sourceSentenceIndex: number, words: RegExpExecArray[]): CheckDraft[] {
  if (words.length < 3 || sentence.includes(BLANK)) return []

  const spellings = words.map(word => normalizeWord(word[0]))
  const counts = new Map<string, number>()
  for (const spelling of spellings) counts.set(spelling, (counts.get(spelling) ?? 0) + 1)

  return words
    .filter((word, index) => word[0].length >= 3 && counts.get(spellings[index]) === 1)
    .sort(([left], [right]) => Number(COMMON_WORDS.has(normalizeWord(left))) -
      Number(COMMON_WORDS.has(normalizeWord(right))) || right.length - left.length)
    .slice(0, CHECK_LIMIT)
    .map(({ 0: answer, index: start }) => {
      const end = start + answer.length
      return {
        kind: 'CLOZE_RECALL',
        question: `Which exact word fills the blank in this sentence?\n${withBlank(sentence, start, end)}`,
        correctAnswer: answer,
        explanation: `The passage uses “${answer}” here. “${sentence}”`,
        sourceSentenceIndex,
        sourceRanges: [{ start, end }],
      }
    })
}

function logicLinkCheck(sentence: string, sourceSentenceIndex: number, clauses: ClauseSegment[]): CheckDraft | undefined {
  if (sentence.includes(BLANK)) return

  for (const branch of clauses) {
    const marker = branch.marker
    if (!marker || branch.kind === 'CORE_SPINE') continue

    const link = LOGIC_LINKS[branch.kind]
    const spelling = normalizeWord(marker).replace(/\s+/gu, ' ')
    const { start } = branch.ranges[0]
    if (!link.pattern.test(spelling)) continue
    // These short connectors have other uses inside clauses.
    if (['if', 'so', 'but'].includes(spelling) && !followsClauseBoundary(sentence, start)) continue
    if (!/\p{L}/u.test(branch.text.slice(marker.length))) continue

    const end = start + marker.length
    const distractors = Object.values(LOGIC_LINKS)
      .filter(other => other !== link)
      .map(({ example }) => /^\p{Lu}/u.test(marker) ? example[0].toUpperCase() + example.slice(1) : example)

    return {
      kind: 'LOGIC_LINK_MATCH',
      question: `Which connector does the passage use here to signal ${link.relation}?\n${withBlank(sentence, start, end)}`,
      correctAnswer: marker,
      explanation: `“${marker}” signals ${link.relation} in this part of the sentence. “${branch.text}”`,
      sourceSentenceIndex,
      sourceRanges: [{ start, end }],
      distractors,
    }
  }
}

function coreSpineCheck(sentence: string, sourceSentenceIndex: number, clauses: ClauseSegment[]): CheckDraft | undefined {
  const core = clauses.find(clause => clause.kind === 'CORE_SPINE')
  const branches = clauses.filter(clause => clause.kind !== 'CORE_SPINE')
  // A coordinated branch can be another main clause, so use only dependent branches.
  if (branches.some(branch => {
    const marker = choiceKey(branch.marker ?? '')
    return !DEPENDENT_MARKER.test(marker) ||
      (marker === 'if' && !followsClauseBoundary(sentence, branch.ranges[0].start))
  })) return
  const supporting = branches.filter(branch => /\p{L}/u.test(branch.text.slice(branch.marker?.length)))
  if (!core || [...core.text.matchAll(WORD_PATTERN)].length < 2 || !supporting.length) return

  return {
    kind: 'CORE_SPINE_SPOTTER',
    question: `Which choice is the main clause of this sentence?\n${sentence}`,
    correctAnswer: core.text,
    explanation: `“${core.text}” states the main claim. The words beginning with “${supporting[0].marker}” add a detail to that claim.`,
    sourceSentenceIndex,
    sourceRanges: core.ranges,
    distractors: supporting.map(branch => branch.text),
  }
}

function clozeDistractors(answer: string, vocabulary: string[]): string[] {
  const startsWithCapital = (word: string) => /^\p{Lu}/u.test(word)
  const capitalized = startsWithCapital(answer)
  return vocabulary.filter(word => choiceKey(word) !== choiceKey(answer))
    .sort((left, right) =>
      Number(startsWithCapital(left) !== capitalized) - Number(startsWithCapital(right) !== capitalized) ||
      Math.abs(left.length - answer.length) - Math.abs(right.length - answer.length),
    )
    .slice(0, 3)
}

/** Generates up to five checks, covering each format when the passage supports it. */
export function generateMicroChecks(passage: string): MicroCheck[] {
  const clozeByRank: CheckDraft[][] = Array.from({ length: CHECK_LIMIT }, () => [])
  const logic: CheckDraft[] = []
  const spines: CheckDraft[] = []
  const vocabulary = new Map<string, string>()
  const seenSentences = new Set<string>()

  splitSentences(passage).forEach((sentence, index) => {
    const key = choiceKey(sentence)
    if (seenSentences.has(key)) return
    seenSentences.add(key)

    const words = [...sentence.matchAll(WORD_PATTERN)].filter(([word]) => /^\p{L}/u.test(word))
    words.forEach(([word]) => {
      if (word.length >= 3 && !vocabulary.has(choiceKey(word))) vocabulary.set(choiceKey(word), word)
    })
    clozeChecks(sentence, index, words).forEach((check, rank) => clozeByRank[rank].push(check))

    const clauses = decomposeSentence(sentence)
    const link = logicLinkCheck(sentence, index, clauses)
    if (link) logic.push(link)
    const spine = coreSpineCheck(sentence, index, clauses)
    if (spine) spines.push(spine)
  })

  const checks: MicroCheck[] = []
  const usedSentences = new Set<number>()
  const words = [...vocabulary.values()]
  const queues = [words.length >= 2 ? clozeByRank.flat() : [], logic, spines]

  // Take one from each format in turn and favor sentences the learner hasn't revisited.
  while (checks.length < CHECK_LIMIT && queues.some(queue => queue.length)) {
    for (const queue of queues) {
      if (!queue.length || checks.length === CHECK_LIMIT) continue
      const next = queue.findIndex(check => !usedSentences.has(check.sourceSentenceIndex))
      const [{ distractors, ...check }] = queue.splice(Math.max(0, next), 1)
      const alternatives = distractors ?? clozeDistractors(check.correctAnswer, words)
      const unique = new Map([[choiceKey(check.correctAnswer), check.correctAnswer]])
      for (const option of alternatives) {
        if (!unique.has(choiceKey(option))) unique.set(choiceKey(option), option)
      }
      const choices = [...unique.values()].slice(0, 4)
      if (choices.length < 2) continue

      const offset = (check.sourceSentenceIndex + checks.length + 1) % choices.length
      checks.push({ ...check, choices: [...choices.slice(offset), ...choices.slice(0, offset)] })
      usedSentences.add(check.sourceSentenceIndex)
    }
  }

  return checks
}
