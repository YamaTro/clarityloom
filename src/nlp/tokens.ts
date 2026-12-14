export const WORD_PATTERN = /\p{L}[\p{L}\p{M}]*(?:['’\-]\p{L}[\p{L}\p{M}]*)*|\p{N}+(?:[.,]\p{N}+)*%?/gu

export function normalizeWord(word: string): string {
  return word.toLowerCase().replaceAll('’', "'")
}
