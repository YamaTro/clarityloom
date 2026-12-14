import { scoreSentence } from './score'
import { splitSentences } from './sentences'

export { decomposeSentence, type ClauseKind, type ClauseSegment } from './clauses'
export { COMMON_WORDS } from './commonWords'
export { lookupMorphemes, MORPHEMES, type Morpheme } from './morphemes'
export { generateMicroChecks, type MicroCheck, type MicroCheckKind } from './quiz'
export { scoreSentence, type CognitiveLoad } from './score'
export { splitSentences } from './sentences'
export { splitSyllables } from './syllables'

export function scorePassage(passage: string) {
  return splitSentences(passage).map(sentence => ({ sentence, ...scoreSentence(sentence) }))
}
