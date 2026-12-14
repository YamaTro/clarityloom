import { COMMON_WORDS } from './commonWords'
import { splitSyllables } from './syllables'
import { normalizeWord, WORD_PATTERN } from './tokens'

const EMBEDDING_PATTERN = /\b(?:even\s+(?:if|though)|only\s+if|as\s+long\s+as|provided\s+that|because(?!\s+of\b)|if|unless|although|though|while|whereas|which|whom|whose|who|whether|that)\b|[()[\]{},;:—]/giu
const AUXILIARIES = new Set([
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'get', 'gets', 'got', 'getting',
])
const IRREGULAR_PARTICIPLES = new Set([
  'begun', 'bent', 'blown', 'bought', 'broken', 'built', 'caught', 'chosen', 'cut', 'done', 'drawn',
  'driven', 'eaten', 'felt', 'found', 'given', 'grown', 'held', 'hidden', 'hit', 'kept', 'known',
  'laid', 'left', 'lit', 'lost', 'made', 'met', 'paid', 'put', 'read', 'run', 'said', 'seen', 'sent',
  'set', 'shown', 'sold', 'spoken', 'spread', 'stolen', 'struck', 'taken', 'taught', 'thrown',
  'told', 'torn', 'understood', 'worn', 'written',
])
const ADJECTIVES_AND_PAST_WORDS = new Set(['afraid', 'ahead', 'bed', 'hundred', 'red', 'tired', 'wicked'])
const COMMON_SUFFIX_LOOKALIKES = new Set([
  'apartment', 'basement', 'furniture', 'mountain', 'question', 'sentence', 'station',
])
const NOMINALIZATION_ENDING = /(?:tions?|sions?|ments?|ances?|ences?|it(?:y|ies)|ness(?:es)?|izations?)$/u

interface Factor {
  points: number
  maxPoints: number
}

interface RareWord {
  word: string
  signal: 'moderate' | 'strong'
}

export interface CognitiveLoad {
  score: number
  breakdown: {
    length: Factor & { wordCount: number }
    nestingDepth: Factor & { depth: number }
    lexicalRarity: Factor & { words: RareWord[] }
    passiveNominalization: Factor & { passivePhrases: string[]; nominalizations: string[] }
  }
}

function estimateDepth(sentence: string): number {
  const parentBases: number[] = []
  let base = 0
  let depth = 0
  let maximum = 0

  for (const { 0: token, index } of sentence.matchAll(EMBEDDING_PATTERN)) {
    if ('([{'.includes(token)) {
      parentBases.push(base)
      base = depth + 1
      depth = base
    } else if (')]}'.includes(token)) {
      if (!parentBases.length) continue
      depth = base - 1
      base = parentBases.pop()!
    } else if (',;:—'.includes(token)) {
      depth = base
    } else {
      // A sentence-opening "that" is usually a determiner or pronoun.
      if (token.toLowerCase() === 'that' && !sentence.slice(0, index).trim()) continue
      depth += 1
    }
    maximum = Math.max(maximum, depth)
  }
  return maximum
}

function isParticiple(word: string): boolean {
  return IRREGULAR_PARTICIPLES.has(word) ||
    (word.length >= 4 && word.endsWith('ed') && !ADJECTIVES_AND_PAST_WORDS.has(word))
}

/** Scores one English sentence. The four point contributions add up to the returned index. */
export function scoreSentence(sentence: string): CognitiveLoad {
  const tokens = [...sentence.matchAll(WORD_PATTERN)]
  const words = tokens.map(token => token[0])
  const normalized = words.map(normalizeWord)
  const rareWords: RareWord[] = []
  const passivePhrases: string[] = []
  const nominalizations: string[] = []
  let rarityUnits = 0

  normalized.forEach((word, index) => {
    if (/^\p{L}/u.test(word) && !COMMON_WORDS.has(word) && !COMMON_WORDS.has(word.replace(/'s$/u, ''))) {
      const letters = word.replace(/[^\p{L}]/gu, '').length
      const syllables = splitSyllables(word).length
      if (letters >= 8 || syllables >= 3) {
        const strong = letters >= 12 || syllables >= 4
        rareWords.push({ word: words[index], signal: strong ? 'strong' : 'moderate' })
        rarityUnits += strong ? 1 : 0.5
      } else if (letters >= 5) {
        rareWords.push({ word: words[index], signal: 'moderate' })
        rarityUnits += 0.25
      }
    }

    if (word.length >= 7 && NOMINALIZATION_ENDING.test(word) && !COMMON_SUFFIX_LOOKALIKES.has(word)) {
      nominalizations.push(words[index])
    }

    if (!AUXILIARIES.has(word.replace(/n't$/u, ''))) return
    let next = index + 1
    while (next <= index + 2 && /^(?:not|never|[a-z]{3,}ly)$/u.test(normalized[next] ?? '')) next += 1

    const last = tokens[next]
    if (last && isParticiple(normalized[next])) {
      const span = sentence.slice(tokens[index].index, last.index + last[0].length)
      if (!/[.!?,;:—()[\]{}]/u.test(span)) passivePhrases.push(span)
    }
  })

  const wordCount = words.length
  const depth = wordCount ? estimateDepth(sentence) : 0
  const maxRarityUnits = Math.max(1, wordCount * 0.3)
  const length = { points: Math.round(Math.min(30, wordCount * 30 / 42)), maxPoints: 30, wordCount }
  const nestingDepth = { points: Math.min(30, depth * 10), maxPoints: 30, depth }
  const lexicalRarity = {
    points: Math.round(Math.min(25, rarityUnits * 25 / maxRarityUnits)),
    maxPoints: 25,
    words: rareWords,
  }
  const passiveNominalization = {
    points: Math.min(15, passivePhrases.length * 8 + nominalizations.length * 4),
    maxPoints: 15,
    passivePhrases,
    nominalizations,
  }

  return {
    score: length.points + nestingDepth.points + lexicalRarity.points + passiveNominalization.points,
    breakdown: { length, nestingDepth, lexicalRarity, passiveNominalization },
  }
}
