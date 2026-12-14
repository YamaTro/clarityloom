const TITLES = new Set(['mr.', 'mrs.', 'ms.', 'mx.', 'dr.', 'prof.', 'sr.', 'jr.', 'st.', 'rev.', 'gen.'])
const REFERENCES = new Set(['fig.', 'figs.', 'eq.', 'eqs.', 'no.', 'nos.', 'vol.', 'ch.', 'p.', 'pp.', 'sec.'])
const INLINE = new Set(['e.g.', 'i.e.', 'vs.', 'viz.', 'cf.'])
const CLOSER = /["'”’»\])}」』】》〉）〕〗〙〛]/u
const OPENER = /^["'“‘«([{「『【《〈（〔〖〘〚]*/u
const CJK_TERMINATOR = /[。！？｡]/u

function abbreviationContinues(text: string, period: number, next: string): boolean {
  const match = text.slice(Math.max(0, period - 31), period + 1).match(/[\p{L}.]+\.$/u)
  if (!match) return false

  const abbreviation = match[0].toLowerCase()
  if (INLINE.has(abbreviation)) return true
  if (TITLES.has(abbreviation) && /^\p{L}/u.test(next)) return true
  if (REFERENCES.has(abbreviation) && /^\d/u.test(next)) return true

  // A name initial needs an uppercase name or another initial after it.
  if (/^\p{Lu}\.$/u.test(match[0]) && /^\p{Lu}/u.test(next)) return true

  // Dotted acronyms, time abbreviations, and "etc." can also end sentences.
  const canEndSentence = abbreviation === 'etc.' || /^(?:\p{L}\.){2,}$/u.test(abbreviation)
  return canEndSentence && /^[\p{Ll}\d]/u.test(next)
}

/** Returns trimmed fragments with their original casing, spacing, and punctuation. */
export function splitSentences(passage: string): string[] {
  const sentences: string[] = []
  let start = 0

  for (const match of passage.matchAll(/\.(?:[ \t]+\.){2,}|[.!?…。！？｡]+/gu)) {
    const punctuation = match[0]
    const punctuationEnd = match.index + punctuation.length
    if (match.index < start) continue

    let end = punctuationEnd
    while (end < passage.length && CLOSER.test(passage[end])) end += 1

    const cjkBoundary = CJK_TERMINATOR.test(punctuation)
    // ASCII punctuation inside a token (3.14, e.g., a domain) has no boundary.
    if (!cjkBoundary && end < passage.length && !/\s/u.test(passage[end])) continue

    let nextStart = end
    while (nextStart < passage.length && /\s/u.test(passage[nextStart])) nextStart += 1
    const next = passage.slice(nextStart, nextStart + 32).replace(OPENER, '')
    if (next && !cjkBoundary) {
      const followedByLowercase = /^\p{Ll}/u.test(next)
      const marks = punctuation.replace(/[ \t]/gu, '')
      const ellipsis = /^[.…]+$/u.test(marks) && (marks.includes('…') || marks.length >= 3)
      const closesQuoteOrAside = end > punctuationEnd
      if (followedByLowercase && (ellipsis || closesQuoteOrAside)) continue
      if (punctuation === '.' && abbreviationContinues(passage, match.index, next)) continue
    }

    const sentence = passage.slice(start, end).trim()
    if (sentence) sentences.push(sentence)
    start = nextStart
  }

  const remainder = passage.slice(start).trim()
  if (remainder) sentences.push(remainder)
  return sentences
}
