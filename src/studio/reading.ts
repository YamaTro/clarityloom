import { scorePassage } from '../nlp'
import { WORD_PATTERN } from '../nlp/tokens'

export const HARDEST_LOAD = 70

export function loadLevel(score: number) {
  if (score >= HARDEST_LOAD) return 'high'
  if (score >= 40) return 'moderate'
  return 'low'
}

export function analyzePassage(text: string) {
  const sentences = scorePassage(text)
  const totals = sentences.reduce((result, sentence) => ({
    load: result.load + sentence.score,
    words: result.words + sentence.breakdown.length.wordCount,
    hardest: result.hardest + Number(sentence.score >= HARDEST_LOAD),
  }), { load: 0, words: 0, hardest: 0 })

  return {
    sentences,
    averageLoad: sentences.length ? Math.round(totals.load / sentences.length) : 0,
    hardestCount: totals.hardest,
    readSeconds: Math.ceil(totals.words * 60 / 200),
  }
}

/** Preserve every character while separating words from their surrounding punctuation. */
export function segmentSentence(sentence: string) {
  const parts: { text: string; start: number; isWord: boolean; isToken: boolean }[] = []
  let end = 0
  for (const { 0: token, index } of sentence.matchAll(WORD_PATTERN)) {
    if (index > end) parts.push({ text: sentence.slice(end, index), start: end, isWord: false, isToken: false })
    parts.push({ text: token, start: index, isWord: /^\p{L}/u.test(token), isToken: true })
    end = index + token.length
  }
  if (end < sentence.length) parts.push({ text: sentence.slice(end), start: end, isWord: false, isToken: false })
  return parts
}
