import { describe, expect, it } from 'vitest'
import { estimateWordTimings, wordIndexAtBoundary } from './speechTiming'

describe('read-aloud word timing', () => {
  it('starts at zero and gives longer words more speaking time', () => {
    const [first, second, third] = estimateWordTimings('A photograph glowed.', 1)
    expect(first.atMs).toBe(0)
    expect(third.atMs - second.atMs).toBeGreaterThan(second.atMs - first.atMs)
  })

  it('shortens the timing at a faster speech rate', () => {
    const slow = estimateWordTimings('Wind rose twice.', .6)
    const fast = estimateWordTimings('Wind rose twice.', 1.5)
    expect(slow[2].atMs / fast[2].atMs).toBeCloseTo(2.5, 1)
  })

  it('leaves extra time for punctuation between spoken words', () => {
    const plain = estimateWordTimings('Wait now', 1)
    const paused = estimateWordTimings('Wait, now', 1)
    expect(paused[1].atMs).toBeGreaterThan(plain[1].atMs)
    expect(estimateWordTimings('…', 1)).toEqual([])
  })

  it('maps UTF-16 offsets, apostrophes, and numbers to the tokens the reader highlights', () => {
    const text = '🌱 Ana’s sprout is 3.5 cm.'
    const words = estimateWordTimings(text, 1)
    expect(words.map(word => text.slice(word.start, word.end))).toEqual(['Ana’s', 'sprout', 'is', '3.5', 'cm'])
    expect(wordIndexAtBoundary(words, text.indexOf('’'))).toBe(0)
    expect(wordIndexAtBoundary(words, text.indexOf(' sprout'))).toBe(1)
    expect(wordIndexAtBoundary(words, text.indexOf('3.5'))).toBe(3)
    expect(wordIndexAtBoundary(words, text.length)).toBe(-1)
  })
})
