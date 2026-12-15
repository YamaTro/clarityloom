import { expect, it } from 'vitest'
import { createCustomPassage, type SavedWord } from './store'
import { createStudyPack } from './studyPack'

it('exports the passage, core spine, passage-specific words, and best completed score', () => {
  const date = '2026-12-15T00:00:00.000Z'
  const passage = createCustomPassage('sample', 'Night reading', 'Although it was late, Mara opened the book.', date)!
  const words: SavedWord[] = [
    { word: 'book', syllables: 'book', morphemes: [], sourcePassageId: passage.id, savedAt: date },
    { word: 'heat', syllables: 'heat', morphemes: [], sourcePassageId: 'another', savedAt: date },
  ]
  const pack = createStudyPack({ ...passage, checkBestScore: 0, checkAttempts: 1 }, words)
  expect(pack).toContain('    Night reading\n    \n    Although it was late, Mara opened the book.')
  expect(pack).toContain('## Core spines\n\n    1. Mara opened the book.')
  expect(pack).toContain('## Word Bank\n\n    book (book)')
  expect(pack).not.toContain('heat')
  expect(pack).toContain('Best completed score: 0%')
})

it('keeps Markdown-looking text literal and explains empty study sections', () => {
  const passage = createCustomPassage('sample', 'A title', '# Example\r\n<img src="x">', '')!
  const pack = createStudyPack(passage, [])
  expect(pack).toContain('    # Example\n    <img src="x">')
  expect(pack).toContain('No words saved from this passage.')
  expect(pack).toContain('No completed check yet.')
})
