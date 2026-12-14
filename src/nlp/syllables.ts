// Spellings whose likely syllable boundaries differ from the general rules.
const EXCEPTIONS = new Map([
  ['biology', 'bi·ol·o·gy'],
  ['business', 'busi·ness'],
  ['cabin', 'cab·in'],
  ['camera', 'cam·er·a'],
  ['cooperate', 'co·op·er·ate'],
  ['creation', 'cre·a·tion'],
  ['every', 'ev·ery'],
  ['family', 'fam·i·ly'],
  ['idea', 'i·de·a'],
  ['people', 'peo·ple'],
  ['quiet', 'qui·et'],
  ['reading', 'read·ing'],
  ['rhythm', 'rhyth·m'],
  ['science', 'sci·ence'],
  ['thermometer', 'ther·mom·e·ter'],
  ['thermoregulation', 'ther·mo·reg·u·la·tion'],
])

const ONSETS = /^(?:[bcdfghjklmnpqrstvwxyz]|[bcfgkps]l|[bcdfgkpt]r|s[cklmnpqtw]|s[ckp]r|sh|ch|th|ph|wh|wr|qu|thr|shr|spl|squ)$/u

function splitPart(part: string): string[] {
  const spelling = part.toLowerCase()
  const exception = EXCEPTIONS.get(spelling)
  if (exception) {
    let start = 0
    return exception.split('·').map(piece => {
      const end = start + piece.length
      const syllable = part.slice(start, end)
      start = end
      return syllable
    })
  }

  const nuclei = [...spelling.matchAll(/[aeiou]+y?|(?<!^)y/gu)]
    // The "u" in "qu" typically belongs to the consonant sound before a vowel.
    .map(match => ({ start: match.index, text: match[0] }))
    .filter(({ start, text }) => !(text === 'u' && spelling[start - 1] === 'q'))
    .map(({ start, text }) => ({
      start: spelling[start - 1] === 'q' && text.startsWith('u') ? start + 1 : start,
      end: start + text.length,
      text,
    }))

  const last = nuclei.at(-1)
  const consonantLe = /[^aeiouy]le$/u.test(spelling)
  const silentFinalE = /e(?:['’]s)?$/u.test(spelling) && !consonantLe
  const reducedEnding = /[^dt]ed$/u.test(spelling) || /(?<![sxz]|[cs]h)es$/u.test(spelling)
  if (nuclei.length > 1 && last?.text === 'e' && (silentFinalE || reducedEnding)) {
    nuclei.pop()
  }

  const syllables: string[] = []
  let start = 0
  for (let index = 1; index < nuclei.length; index += 1) {
    const left = nuclei[index - 1]
    const right = nuclei[index]
    let boundary = left.end
    const gap = spelling.slice(left.end, right.start)

    if (consonantLe && right === last && gap.length >= 2) {
      boundary = right.start - 2
    } else {
      // Prefer a permissible onset such as "str" in "ro-strum".
      while (boundary < right.start - 1 && !ONSETS.test(spelling.slice(boundary, right.start))) {
        boundary += 1
      }
    }

    syllables.push(part.slice(start, boundary))
    start = boundary
  }

  syllables.push(part.slice(start))
  return syllables
}

/** Returns approximate English syllables while preserving the word's spelling and case. */
export function splitSyllables(word: string): string[] {
  const spelling = word.trim()
  if (!/^[A-Za-z]+(?:['’\-][A-Za-z]+)*$/u.test(spelling)) return []

  // Treat hyphens as audible boundaries while preserving their place in the spelling.
  return spelling.split('-').flatMap((part, index, parts) => {
    const syllables = splitPart(part)
    if (index < parts.length - 1) syllables[syllables.length - 1] += '-'
    return syllables
  })
}
