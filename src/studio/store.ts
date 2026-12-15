import { SAMPLE_PASSAGES, type SamplePassage } from '../data/samples'
import { lookupMorphemes, splitSyllables, type Morpheme } from '../nlp'
import { normalizeWord } from '../nlp/tokens'
import { analyzePassage } from './reading'
import { DEFAULT_ACCESSIBILITY, restoreAccessibility, restoreProfileId, type AccessibilitySettings, type ProfileId } from './accessibility'

export const STORAGE_KEY = 'clarityloom:v1'

export interface Passage extends Omit<SamplePassage, 'subject'> {
  subject: SamplePassage['subject'] | 'Custom'
  isSample: boolean
  createdAt: string
  avgCognitiveLoad: number
  lastReadSentenceIdx: number
  checkBestScore: number | null
  checkAttempts: number
}

export interface SavedWord {
  word: string
  syllables: string
  morphemes: Morpheme[]
  sourcePassageId: string
  sourceSentenceIndex?: number
  savedAt: string
}

export interface ClarityLoomStoreV1 {
  schemaVersion: 1
  unfoldHintDismissed: boolean
  activePassageId: string
  activeProfileId: ProfileId
  accessibility: AccessibilitySettings
  passages: Passage[]
  wordBank: SavedWord[]
  stats: {
    passagesCompleted: number
    sentencesUnfolded: number
    checksPassed: number
  }
}

type StoreIO = Pick<Storage, 'getItem' | 'setItem'>

function browserStorage() {
  return window.localStorage
}

function makePassage(
  source: Omit<Passage, 'isSample' | 'createdAt' | 'avgCognitiveLoad' | 'lastReadSentenceIdx' | 'checkBestScore' | 'checkAttempts'>,
  createdAt: string,
): Passage {
  return {
    ...source,
    isSample: source.subject !== 'Custom',
    createdAt,
    avgCognitiveLoad: analyzePassage(source.rawText).averageLoad,
    lastReadSentenceIdx: 0,
    checkBestScore: null,
    checkAttempts: 0,
  }
}

export function createCustomPassage(id: string, title: string, text: string, createdAt: string): Passage | undefined {
  const rawText = text.trim()
  if (!rawText) return
  return makePassage({ id, title: title.trim() || 'Pasted passage', subject: 'Custom', rawText }, createdAt)
}

const BUILT_IN_PASSAGES = SAMPLE_PASSAGES.map(sample => makePassage(sample, '2026-12-11T00:00:00.000Z'))

export function defaultStore(): ClarityLoomStoreV1 {
  return {
    schemaVersion: 1,
    unfoldHintDismissed: false,
    activePassageId: BUILT_IN_PASSAGES[0].id,
    activeProfileId: 'standard',
    accessibility: { ...DEFAULT_ACCESSIBILITY },
    passages: BUILT_IN_PASSAGES.map(passage => ({ ...passage })),
    wordBank: [],
    stats: { passagesCompleted: 0, sentencesUnfolded: 0, checksPassed: 0 },
  }
}

function nonnegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function restorePassages(defaults: Passage[], saved: unknown): Passage[] {
  if (!Array.isArray(saved)) return defaults

  const passages = new Map(defaults.map(passage => [passage.id, passage]))
  for (const entry of saved) {
    if (typeof entry?.id !== 'string' || !entry.id.trim()) continue
    const sample = passages.get(entry.id)
    if (sample) {
      if (sample.isSample) passages.set(entry.id, { ...sample, ...restoreProgress(entry) })
    } else if (entry.subject === 'Custom' && typeof entry.title === 'string' &&
      typeof entry.rawText === 'string' && entry.rawText.trim() && typeof entry.createdAt === 'string') {
      const avgCognitiveLoad = nonnegativeInteger(entry.avgCognitiveLoad) && entry.avgCognitiveLoad <= 100
        ? entry.avgCognitiveLoad
        : analyzePassage(entry.rawText).averageLoad
      passages.set(entry.id, {
        id: entry.id,
        title: entry.title,
        rawText: entry.rawText,
        createdAt: entry.createdAt,
        subject: 'Custom',
        isSample: false,
        avgCognitiveLoad,
        ...restoreProgress(entry),
      })
    }
  }
  return Array.from(passages.values())
}

function restoreProgress(entry: Partial<Passage>) {
  const { lastReadSentenceIdx, checkBestScore, checkAttempts } = entry
  return {
    lastReadSentenceIdx: nonnegativeInteger(lastReadSentenceIdx) ? lastReadSentenceIdx : 0,
    checkBestScore: nonnegativeInteger(checkBestScore) && checkBestScore <= 100 ? checkBestScore : null,
    checkAttempts: nonnegativeInteger(checkAttempts) ? checkAttempts : 0,
  }
}

function isSavedWord(entry: unknown): entry is SavedWord {
  if (!entry || typeof entry !== 'object') return false
  const { word, syllables, morphemes, sourcePassageId, savedAt } = entry as Partial<SavedWord>
  return typeof word === 'string' && typeof syllables === 'string' &&
    typeof sourcePassageId === 'string' && typeof savedAt === 'string' &&
    Array.isArray(morphemes) && morphemes.every(part =>
      typeof part?.part === 'string' && typeof part.meaning === 'string' &&
      ['Greek', 'Latin', 'Affix'].includes(part.origin),
    )
}

function restoreStore(saved: Partial<ClarityLoomStoreV1>): ClarityLoomStoreV1 {
  const defaults = defaultStore()
  const passages = restorePassages(defaults.passages, saved.passages)
  const words = new Map<string, SavedWord>()
  if (Array.isArray(saved.wordBank)) {
    for (const entry of saved.wordBank.filter(isSavedWord)) {
      const word = normalizeWord(entry.word.trim())
      if (!word || words.has(word)) continue
      const { syllables, morphemes, sourcePassageId, sourceSentenceIndex, savedAt } = entry
      words.set(word, {
        word, syllables, sourcePassageId, savedAt,
        morphemes: morphemes.map(({ part, meaning, origin }) => ({ part, meaning, origin })),
        ...(nonnegativeInteger(sourceSentenceIndex) && { sourceSentenceIndex }),
      })
    }
  }
  return {
    ...defaults,
    unfoldHintDismissed: saved.unfoldHintDismissed === true,
    activePassageId: passages.find(passage => passage.id === saved.activePassageId)?.id ?? defaults.activePassageId,
    activeProfileId: restoreProfileId(saved.activeProfileId),
    accessibility: restoreAccessibility(saved.accessibility),
    passages,
    wordBank: [...words.values()],
    stats: {
      passagesCompleted: nonnegativeInteger(saved.stats?.passagesCompleted) ? saved.stats.passagesCompleted : 0,
      sentencesUnfolded: nonnegativeInteger(saved.stats?.sentencesUnfolded) ? saved.stats.sentencesUnfolded : 0,
      checksPassed: nonnegativeInteger(saved.stats?.checksPassed) ? saved.stats.checksPassed : 0,
    },
  }
}

export function loadStore(getStorage: () => StoreIO = browserStorage): ClarityLoomStoreV1 {
  try {
    const stored = getStorage().getItem(STORAGE_KEY)
    const saved = stored ? JSON.parse(stored) as Partial<ClarityLoomStoreV1> | null : null
    if (saved?.schemaVersion === 1) return restoreStore(saved)
  } catch {
    // Use the samples when browser storage cannot be read.
  }
  return defaultStore()
}

export function exportStore(store: ClarityLoomStoreV1): string {
  return JSON.stringify(store, null, 2)
}

function isRecord(value: unknown) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function importStore(json: string): ClarityLoomStoreV1 {
  const saved = JSON.parse(json) as Partial<ClarityLoomStoreV1> | null
  if (saved?.schemaVersion !== 1 || !Array.isArray(saved.passages) || !Array.isArray(saved.wordBank) ||
    !isRecord(saved.accessibility) || !isRecord(saved.stats) ||
    typeof saved.activePassageId !== 'string' || !saved.wordBank.every(isSavedWord)) {
    throw new Error('Expected a ClarityLoom version 1 backup.')
  }
  const restored = restoreStore(saved)
  const ids = new Set(restored.passages.map(passage => passage.id))
  const backupIds = new Set(saved.passages.map(passage => passage?.id))
  if (backupIds.size !== saved.passages.length || !backupIds.has(saved.activePassageId) ||
    [...backupIds].some(id => !ids.has(id))) {
    throw new Error('The backup contains invalid passage records.')
  }
  return restored
}

export function saveStore(store: ClarityLoomStoreV1, getStorage: () => StoreIO = browserStorage): boolean {
  try {
    getStorage().setItem(STORAGE_KEY, JSON.stringify(store))
    return true
  } catch {
    return false
  }
}

export function inspectWord(spelling: string) {
  const word = normalizeWord(spelling.trim())
  return { word, syllables: splitSyllables(word).join('·'), morphemes: lookupMorphemes(word) }
}

export function saveWord(store: ClarityLoomStoreV1, entry: SavedWord): ClarityLoomStoreV1 {
  const word = normalizeWord(entry.word.trim())
  if (!word || store.wordBank.some(saved => saved.word === word)) return store
  return { ...store, wordBank: [...store.wordBank, { ...entry, word }] }
}
