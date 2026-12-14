export type ClauseKind =
  | 'CORE_SPINE'
  | 'CAUSE_EFFECT'
  | 'CONTRAST'
  | 'CONDITION'
  | 'EXAMPLE'
  | 'ELABORATION'

interface TextRange {
  start: number
  end: number
}

export interface ClauseSegment {
  kind: ClauseKind
  text: string
  marker?: string
  /** UTF-16 ranges into the original sentence, with exclusive end offsets. */
  ranges: TextRange[]
}

type BranchKind = Exclude<ClauseKind, 'CORE_SPINE'>

interface MarkerRule {
  kind: BranchKind
  words: string[]
  boundaryOnly?: boolean
  leadingDependent?: boolean
  relative?: boolean
}

interface ActiveBranch {
  segment: Omit<ClauseSegment, 'text'>
  markerEnd: number
}

const RULES: MarkerRule[] = [
  { kind: 'CAUSE_EFFECT', words: ['because', 'because of', 'since'], leadingDependent: true },
  { kind: 'CAUSE_EFFECT', words: ['so that', 'so', 'as a result', 'therefore', 'thus', 'consequently', 'hence'] },
  { kind: 'CONTRAST', words: ['although', 'even though', 'though', 'whereas', 'while'], leadingDependent: true },
  { kind: 'CONTRAST', words: ['but', 'but also'] },
  { kind: 'CONTRAST', words: ['however', 'nevertheless', 'in contrast', 'on the other hand', 'yet'], boundaryOnly: true },
  { kind: 'CONDITION', words: ['if', 'even if', 'unless', 'provided that', 'as long as', 'only if'], leadingDependent: true },
  { kind: 'EXAMPLE', words: ['for example', 'for instance', 'such as', 'e.g.'] },
  { kind: 'ELABORATION', words: ['in other words', 'specifically', 'namely', 'i.e.', 'that is', 'in fact', 'moreover', 'furthermore', 'in addition'], boundaryOnly: true },
  { kind: 'ELABORATION', words: ['which', 'who', 'whose'], boundaryOnly: true, relative: true },
]

const MARKERS = new Map(RULES.flatMap(rule => rule.words.map(word => [word, rule] as const)))
const MARKER_PATTERN = [...MARKERS.keys()]
  .sort((left, right) => right.length - left.length)
  .map(marker => marker.replaceAll('.', '\\.').replaceAll(' ', '\\s+'))
  .join('|')
const MASKED_TEXT = /"[^"\n]*"|“[^”]*”|‘[^’]*’|(?<![\p{L}\p{N}])'[^'\n]+'(?![\p{L}\p{N}])/gu
const RELATIVE_AFTER_BOUNDARY = /^\s*(?:which|who|whose)\b/iu
const CLAUSE_TOKENS = new RegExp(
  '(?<![\\p{L}\\p{N}\\p{M}’\'-])(?:' + MARKER_PATTERN + ')(?![\\p{L}\\p{N}\\p{M}’\'-])|[(),;:\\[\\]{}—–]',
  'giu',
)

function trimRange(sentence: string, start: number, end: number): TextRange | undefined {
  const slice = sentence.slice(start, end)
  const first = slice.search(/\S/u)
  if (first === -1) return undefined

  const trimmed = slice.replace(/[\s,;:—–]+$/u, '')
  if (trimmed.length <= first) return undefined
  return { start: start + first, end: start + trimmed.length }
}

/** Identifies explicit discourse relations and joins interrupted main-clause ranges. */
export function decomposeSentence(sentence: string): ClauseSegment[] {
  if (!sentence.trim()) return []

  // Match outside quotations without changing offsets into the original text.
  const masked = sentence.replace(MASKED_TEXT, quote => 'x'.repeat(quote.length))
  const core = { kind: 'CORE_SPINE' as const, ranges: [] as TextRange[] }
  const segments: Omit<ClauseSegment, 'text'>[] = [core]
  const relativeParents: (ActiveBranch | undefined)[] = []
  const firstText = masked.search(/\S/u)
  let start = 0
  let groupDepth = 0
  let atBoundary = true
  let needsMainClause = false
  let branch: ActiveBranch | undefined

  function finish(end: number) {
    const range = trimRange(sentence, start, end)
    if (range) (branch?.segment ?? core).ranges.push(range)
  }

  let previousEnd = 0
  for (const match of masked.matchAll(CLAUSE_TOKENS)) {
    const token = match[0]
    const index = match.index
    if (masked.slice(previousEnd, index).trim()) atBoundary = false
    previousEnd = index + token.length

    if ('([{'.includes(token)) {
      groupDepth += 1
      continue
    }
    if (')]}'.includes(token)) {
      groupDepth = Math.max(0, groupDepth - 1)
      continue
    }
    if (groupDepth > 0) continue

    if (',;:—–'.includes(token)) {
      const opensRelative = token !== ';' && RELATIVE_AFTER_BOUNDARY.test(masked.slice(previousEnd))
      const closesBranch = !opensRelative && (needsMainClause || relativeParents.length > 0 || token === ';')
      if (branch && closesBranch && index > branch.markerEnd && sentence.slice(branch.markerEnd, index).trim()) {
        finish(index)
        if (relativeParents.length && token !== ';') {
          branch = relativeParents.pop()
        } else {
          relativeParents.length = 0
          branch = undefined
          needsMainClause = false
        }
        start = previousEnd
      }
      atBoundary = true
      continue
    }

    const key = token.toLowerCase().replace(/\s+/gu, ' ')
    const rule = MARKERS.get(key)
    if (!rule || (rule.boundaryOnly && !atBoundary)) continue
    // Unpunctuated "so" usually starts a consequence only before a subject.
    if (key === 'so' && !atBoundary && !/^\s+(?:I|[A-Z][a-z]+|(?:he|she|it|we|you|they|the|a|an|this|that|these|those)\b)/u.test(masked.slice(previousEnd))) continue
    if (key === 'if' && /\b(?:as|what)\s*$/iu.test(masked.slice(Math.max(0, index - 12), index))) continue
    if (key === 'but' && /\b(?:nothing|anything|everything|all)\s*$/iu.test(masked.slice(Math.max(0, index - 16), index))) continue

    if (index === firstText && rule.leadingDependent) needsMainClause = true
    finish(index)
    if (rule.relative) relativeParents.push(branch)
    start = index
    const segment = { kind: rule.kind, marker: sentence.slice(index, previousEnd), ranges: [] as TextRange[] }
    segments.push(segment)
    branch = { segment, markerEnd: previousEnd }
    atBoundary = false
  }

  finish(sentence.length)
  return segments.filter(segment => segment.ranges.length).map(segment => ({
    ...segment,
    text: segment.ranges.map(({ start, end }) => sentence.slice(start, end)).join(' '),
  }))
}
