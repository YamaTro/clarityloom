import { describe, expect, it, vi } from 'vitest'
import { createCustomPassage, defaultStore, exportStore, importStore, inspectWord, loadStore, saveStore, saveWord, STORAGE_KEY } from './store'

const DATE = '2026-12-12T12:00:00.000Z'

function memoryStorage(initial: string | null = null) {
  let value = initial
  return {
    getItem: vi.fn(() => value),
    setItem: vi.fn((_key: string, updated: string) => { value = updated }),
  }
}

describe('ClarityLoom storage', () => {
  it('seeds all four samples and opens cellular respiration by default', () => {
    const storage = memoryStorage()
    const state = loadStore(() => storage)
    expect(storage.getItem).toHaveBeenCalledWith(STORAGE_KEY)
    expect(state.passages).toHaveLength(4)
    expect(state.activePassageId).toBe('cellular-respiration')
    expect(state.schemaVersion).toBe(1)
    expect(state.accessibility.fontFamily).toBe('system')
    expect(state.accessibility.ttsVoiceURI).toBeNull()
  })

  it('round-trips active passage, pasted text, reading position, saved words and stats', () => {
    const storage = memoryStorage()
    const state = loadStore(() => storage)
    const passage = createCustomPassage('notes', 'My notes', 'A light appeared. I walked closer.', DATE)!
    state.passages.push({ ...passage, lastReadSentenceIdx: 1 })
    state.activePassageId = passage.id
    state.stats.sentencesUnfolded = 3
    const entry = { ...inspectWord('Glycolysis'), sourcePassageId: passage.id, savedAt: DATE }
    const savedState = saveWord(state, entry)
    expect(saveStore(savedState, () => storage)).toBe(true)
    expect(storage.setItem).toHaveBeenCalledWith(STORAGE_KEY, JSON.stringify(savedState))
    expect(loadStore(() => storage)).toEqual(savedState)
  })

  it('fills gaps in older version-one data while preserving sample and check progress', () => {
    const storage = memoryStorage(JSON.stringify({
      schemaVersion: 1,
      activePassageId: 'thermodynamics',
      passages: [{ id: 'thermodynamics', lastReadSentenceIdx: 2, checkBestScore: 80 }],
      accessibility: { lineHeight: 2 },
      stats: { sentencesUnfolded: 5 },
    }))
    const state = loadStore(() => storage)
    expect(state.activePassageId).toBe('thermodynamics')
    expect(state.passages).toHaveLength(4)
    expect(state.passages[1]).toMatchObject({ isSample: true, lastReadSentenceIdx: 2, checkBestScore: 80, checkAttempts: 0 })
    expect(state.accessibility).toMatchObject({ lineHeight: 2, theme: 'paper' })
    expect(state.stats).toEqual({ passagesCompleted: 0, sentencesUnfolded: 5, checksPassed: 0 })
  })

  it('omits invalid records and falls back if the active passage is missing', () => {
    const storage = memoryStorage(JSON.stringify({
      schemaVersion: 1,
      activePassageId: 'invalid',
      passages: [null, { id: 'invalid', subject: 'Custom', rawText: 2 }],
      wordBank: [{ word: 'invalid', morphemes: [null] }],
    }))
    const state = loadStore(() => storage)
    expect(state.activePassageId).toBe('cellular-respiration')
    expect(state.wordBank).toEqual([])
    expect(state.passages).toHaveLength(4)
  })

  it.each(['{', 'null', '{"schemaVersion":2}'])('falls back for unsupported or malformed stored data %s', initial => {
    const storage = memoryStorage(initial)
    expect(loadStore(() => storage)).toEqual(loadStore(() => memoryStorage()))
  })

  it('works in memory when access to browser storage throws', () => {
    const blocked = () => { throw new Error('Access denied') }
    const state = loadStore(blocked)
    expect(state.passages).toHaveLength(4)
    expect(saveStore(state, blocked)).toBe(false)
  })

  it('keeps the current data available when writing exceeds quota', () => {
    const state = loadStore(() => memoryStorage())
    const storage = memoryStorage()
    storage.setItem.mockImplementation(() => { throw new Error('Quota exceeded') })
    const updated = saveWord(state, { ...inspectWord('Glycolysis'), sourcePassageId: state.activePassageId, savedAt: DATE })
    expect(saveStore(updated, () => storage)).toBe(false)
    expect(updated.wordBank).toHaveLength(1)
    expect(state.wordBank).toEqual([])
  })
})

describe('custom passages and vocabulary', () => {
  it('rejects whitespace and creates trimmed, scored custom passages', () => {
    expect(createCustomPassage('blank', '', '\n  ', DATE)).toBeUndefined()
    expect(createCustomPassage('notes', '', ' A light appeared.\n\n  The door was locked. ', DATE)).toMatchObject({
      id: 'notes', title: 'Pasted passage', rawText: 'A light appeared.\n\n  The door was locked.',
      subject: 'Custom', isSample: false, createdAt: DATE, lastReadSentenceIdx: 0,
    })
  })

  it('inspects words using the existing syllable and morpheme engines', () => {
    const report = inspectWord(' Glycolysis ')
    expect(report.word).toBe('glycolysis')
    expect(report.syllables.split('·').join('')).toBe('glycolysis')
    expect(report.syllables).toContain('·')
    expect(report.morphemes.map(({ part }) => part)).toEqual(['glyco-', '-lysis'])
  })

  it('deduplicates normalized word saves while retaining the first passage and timestamp', () => {
    const state = loadStore(() => memoryStorage())
    const details = inspectWord('Mara’s')
    const entry = { ...details, sourcePassageId: 'literary-analysis', savedAt: DATE }
    const next = saveWord(state, entry)
    expect(next.wordBank).toEqual([{ ...entry, word: "mara's" }])
    expect(saveWord(next, { ...entry, word: 'MARA’S', sourcePassageId: 'thermodynamics' })).toBe(next)
    expect(saveWord(next, { ...entry, word: ' ' })).toBe(next)
    expect(state.wordBank).toEqual([])
  })
})

describe('ClarityLoom JSON backups', () => {
  it('round-trips settings, saved passages, progress, and vocabulary with a source sentence', () => {
    const original = defaultStore()
    const passage = createCustomPassage('my-notes', 'My notes', 'We began. Glycolysis yields energy.', DATE)!
    original.passages.push({ ...passage, lastReadSentenceIdx: 1, checkBestScore: 80, checkAttempts: 2 })
    original.activePassageId = passage.id
    original.activeProfileId = 'esl'
    original.accessibility.ttsPitch = 1.2
    original.stats = { passagesCompleted: 1, sentencesUnfolded: 2, checksPassed: 6 }
    const next = saveWord(original, {
      ...inspectWord('Glycolysis'), sourcePassageId: passage.id, sourceSentenceIndex: 1, savedAt: DATE,
    })
    expect(importStore(exportStore(next))).toEqual(next)
  })

  it('imports an older backup with the default pitch and preserves words saved without a sentence index', () => {
    const saved = saveWord(defaultStore(), {
      ...inspectWord('Glycolysis'), sourcePassageId: 'cellular-respiration', savedAt: DATE,
    })
    const data = JSON.parse(exportStore(saved))
    delete data.accessibility.ttsPitch
    expect(importStore(JSON.stringify(data))).toEqual(saved)
  })

  it.each(['{', '{"schemaVersion":2}', '{"schemaVersion":1,"passages":[]}'])('rejects unsupported or malformed backups %s', json => {
    expect(() => importStore(json)).toThrow()
  })

  it('rejects backups with invalid passage records', () => {
    const backup = { ...defaultStore(), passages: [{ id: 'broken', rawText: 5 }, ...defaultStore().passages] }
    expect(() => importStore(JSON.stringify(backup))).toThrow(/invalid passage/u)
  })
})
