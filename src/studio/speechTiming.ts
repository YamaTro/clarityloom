import { WORD_PATTERN } from '../nlp/tokens'

interface SpokenWord {
  start: number
  end: number
  atMs: number
}

/** Estimate word starts at 170 WPM, allowing more time for longer words and pauses. */
export function estimateWordTimings(text: string, rate: number): SpokenWord[] {
  const tokens = [...text.matchAll(WORD_PATTERN)]
  let elapsed = 0
  return tokens.map(({ 0: word, index: start }, index) => {
    const end = start + word.length
    const spacing = text.slice(end, tokens[index + 1]?.index ?? text.length)
    const pause = /[.!?…]/u.test(spacing) ? 180 : /[,;:—]/u.test(spacing) ? 100 : 0
    const timing = { start, end, atMs: Math.round(elapsed) }
    elapsed += (240 + Math.min(word.length, 18) * 23 + pause) / rate
    return timing
  })
}

/** Map a Web Speech character offset to the current word or the next word after punctuation. */
export function wordIndexAtBoundary(words: readonly SpokenWord[], offset: number): number {
  if (!Number.isInteger(offset) || offset < 0) return -1
  return words.findIndex(word => word.end > offset)
}
