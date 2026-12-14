export interface Morpheme {
  part: string
  meaning: string
  origin: 'Greek' | 'Latin' | 'Affix'
}

/** Glossary with original definitions for classical combining forms and affixes. */
export const MORPHEMES: readonly Readonly<Morpheme>[] = [
  { part: 'aero-', meaning: 'air', origin: 'Greek' },
  { part: 'amphi-', meaning: 'both or on both sides', origin: 'Greek' },
  { part: 'ante-', meaning: 'before', origin: 'Latin' },
  { part: 'anti-', meaning: 'against', origin: 'Greek' },
  { part: 'anthropo-', meaning: 'human', origin: 'Greek' },
  { part: 'astro-', meaning: 'star', origin: 'Greek' },
  { part: 'auto-', meaning: 'self', origin: 'Greek' },
  { part: 'bene-', meaning: 'well or good', origin: 'Latin' },
  { part: 'biblio-', meaning: 'book', origin: 'Greek' },
  { part: 'bio-', meaning: 'life', origin: 'Greek' },
  { part: 'cardio-', meaning: 'heart', origin: 'Greek' },
  { part: 'chrono-', meaning: 'time', origin: 'Greek' },
  { part: 'contra-', meaning: 'against or opposite', origin: 'Latin' },
  { part: 'corpo-', meaning: 'body', origin: 'Latin' },
  { part: 'cosmo-', meaning: 'universe or ordered world', origin: 'Greek' },
  { part: 'crypto-', meaning: 'hidden', origin: 'Greek' },
  { part: 'demo-', meaning: 'people', origin: 'Greek' },
  { part: 'dermato-', meaning: 'skin', origin: 'Greek' },
  { part: 'dia-', meaning: 'through or across', origin: 'Greek' },
  { part: 'electro-', meaning: 'electricity', origin: 'Greek' },
  { part: 'endo-', meaning: 'within', origin: 'Greek' },
  { part: 'exo-', meaning: 'outside', origin: 'Greek' },
  { part: 'geo-', meaning: 'earth', origin: 'Greek' },
  { part: 'gluco-', meaning: 'sugar or glucose', origin: 'Greek' },
  { part: 'hemi-', meaning: 'half', origin: 'Greek' },
  { part: 'hetero-', meaning: 'different', origin: 'Greek' },
  { part: 'homo-', meaning: 'same', origin: 'Greek' },
  { part: 'hydro-', meaning: 'water', origin: 'Greek' },
  { part: 'hyper-', meaning: 'above or excessive', origin: 'Greek' },
  { part: 'hypo-', meaning: 'under or below normal', origin: 'Greek' },
  { part: 'infra-', meaning: 'below', origin: 'Latin' },
  { part: 'inter-', meaning: 'between or among', origin: 'Latin' },
  { part: 'intra-', meaning: 'within', origin: 'Latin' },
  { part: 'iso-', meaning: 'equal', origin: 'Greek' },
  { part: 'kilo-', meaning: 'thousand', origin: 'Greek' },
  { part: 'lacto-', meaning: 'milk', origin: 'Latin' },
  { part: 'litho-', meaning: 'stone', origin: 'Greek' },
  { part: 'macro-', meaning: 'large', origin: 'Greek' },
  { part: 'mal-', meaning: 'bad or badly', origin: 'Latin' },
  { part: 'mega-', meaning: 'great or large', origin: 'Greek' },
  { part: 'micro-', meaning: 'small', origin: 'Greek' },
  { part: 'mono-', meaning: 'one', origin: 'Greek' },
  { part: 'multi-', meaning: 'many', origin: 'Latin' },
  { part: 'neo-', meaning: 'new', origin: 'Greek' },
  { part: 'neuro-', meaning: 'nerve', origin: 'Greek' },
  { part: 'omni-', meaning: 'all', origin: 'Latin' },
  { part: 'ortho-', meaning: 'straight or correct', origin: 'Greek' },
  { part: 'osteo-', meaning: 'bone', origin: 'Greek' },
  { part: 'paleo-', meaning: 'ancient', origin: 'Greek' },
  { part: 'peri-', meaning: 'around', origin: 'Greek' },
  { part: 'photo-', meaning: 'light', origin: 'Greek' },
  { part: 'poly-', meaning: 'many', origin: 'Greek' },
  { part: 'post-', meaning: 'after', origin: 'Latin' },
  { part: 'pre-', meaning: 'before', origin: 'Latin' },
  { part: 'proto-', meaning: 'first', origin: 'Greek' },
  { part: 'pseudo-', meaning: 'false or imitation', origin: 'Greek' },
  { part: 'regul-', meaning: 'guide or control', origin: 'Latin' },
  { part: 'semi-', meaning: 'half or partly', origin: 'Latin' },
  { part: 'sub-', meaning: 'under or below', origin: 'Latin' },
  { part: 'super-', meaning: 'above or beyond', origin: 'Latin' },
  { part: 'syn-', meaning: 'together', origin: 'Greek' },
  { part: 'tele-', meaning: 'at a distance', origin: 'Greek' },
  { part: 'thermo-', meaning: 'heat', origin: 'Greek' },
  { part: 'trans-', meaning: 'across', origin: 'Latin' },
  { part: 'ultra-', meaning: 'beyond', origin: 'Latin' },
  { part: 'uni-', meaning: 'one', origin: 'Latin' },
  { part: 'zoo-', meaning: 'animal', origin: 'Greek' },
  { part: '-cide', meaning: 'killing or something that kills', origin: 'Latin' },
  { part: '-cracy', meaning: 'rule or system of government', origin: 'Greek' },
  { part: '-duct', meaning: 'lead or carry', origin: 'Latin' },
  { part: '-genesis', meaning: 'origin or formation', origin: 'Greek' },
  { part: '-gram', meaning: 'written or recorded result', origin: 'Greek' },
  { part: '-graph', meaning: 'writing, recording, or a device that records', origin: 'Greek' },
  { part: '-graphy', meaning: 'writing or the practice of recording', origin: 'Greek' },
  { part: '-itis', meaning: 'inflammation', origin: 'Greek' },
  { part: '-less', meaning: 'without', origin: 'Affix' },
  { part: '-logy', meaning: 'study of a subject', origin: 'Greek' },
  { part: '-meter', meaning: 'measuring instrument', origin: 'Greek' },
  { part: '-metry', meaning: 'process of measuring', origin: 'Greek' },
  { part: '-morph', meaning: 'form or shape', origin: 'Greek' },
  { part: '-ness', meaning: 'state or quality', origin: 'Affix' },
  { part: '-nomy', meaning: 'system of laws or knowledge', origin: 'Greek' },
  { part: '-phile', meaning: 'one that loves or prefers something', origin: 'Greek' },
  { part: '-phobia', meaning: 'fear or aversion', origin: 'Greek' },
  { part: '-phone', meaning: 'sound, voice, or a device using sound', origin: 'Greek' },
  { part: '-scope', meaning: 'instrument for viewing', origin: 'Greek' },
  { part: '-tion', meaning: 'action, process, or result', origin: 'Latin' },

  { part: 'acro-', meaning: 'highest point or outer end', origin: 'Greek' },
  { part: 'adeno-', meaning: 'gland', origin: 'Greek' },
  { part: 'agro-', meaning: 'field or farming', origin: 'Greek' },
  { part: 'allo-', meaning: 'other or different', origin: 'Greek' },
  { part: 'archaeo-', meaning: 'ancient or early', origin: 'Greek' },
  { part: 'arthro-', meaning: 'joint', origin: 'Greek' },
  { part: 'atmo-', meaning: 'vapor or air', origin: 'Greek' },
  { part: 'baro-', meaning: 'weight or pressure', origin: 'Greek' },
  { part: 'brady-', meaning: 'slow', origin: 'Greek' },
  { part: 'chemo-', meaning: 'chemical substance or process', origin: 'Greek' },
  { part: 'chloro-', meaning: 'green', origin: 'Greek' },
  { part: 'cyclo-', meaning: 'circle or cycle', origin: 'Greek' },
  { part: 'cyto-', meaning: 'cell', origin: 'Greek' },
  { part: 'deca-', meaning: 'ten', origin: 'Greek' },
  { part: 'deci-', meaning: 'a tenth', origin: 'Latin' },
  { part: 'dendro-', meaning: 'tree or branching structure', origin: 'Greek' },
  { part: 'dys-', meaning: 'difficult, impaired, or abnormal', origin: 'Greek' },
  { part: 'echo-', meaning: 'reflected sound', origin: 'Greek' },
  { part: 'ecto-', meaning: 'outside or outer', origin: 'Greek' },
  { part: 'encephalo-', meaning: 'brain', origin: 'Greek' },
  { part: 'entomo-', meaning: 'insect', origin: 'Greek' },
  { part: 'erythro-', meaning: 'red', origin: 'Greek' },
  { part: 'extra-', meaning: 'outside or beyond', origin: 'Latin' },
  { part: 'gastro-', meaning: 'stomach', origin: 'Greek' },
  { part: 'glyco-', meaning: 'sugar', origin: 'Greek' },
  { part: 'gyro-', meaning: 'ring or rotation', origin: 'Greek' },
  { part: 'hemato-', meaning: 'blood', origin: 'Greek' },
  { part: 'hepta-', meaning: 'seven', origin: 'Greek' },
  { part: 'hexa-', meaning: 'six', origin: 'Greek' },
  { part: 'homeo-', meaning: 'similar or relatively constant', origin: 'Greek' },
  { part: 'hygro-', meaning: 'moisture', origin: 'Greek' },
  { part: 'ichthyo-', meaning: 'fish', origin: 'Greek' },
  { part: 'immuno-', meaning: 'immune protection', origin: 'Latin' },
  { part: 'juxta-', meaning: 'next to', origin: 'Latin' },
  { part: 'leuko-', meaning: 'white', origin: 'Greek' },
  { part: 'ligno-', meaning: 'wood', origin: 'Latin' },
  { part: 'lympho-', meaning: 'lymph or the lymphatic system', origin: 'Latin' },
  { part: 'mamm-', meaning: 'breast or milk-producing gland', origin: 'Latin' },
  { part: 'meso-', meaning: 'middle', origin: 'Greek' },
  { part: 'milli-', meaning: 'a thousandth', origin: 'Latin' },
  { part: 'mito-', meaning: 'thread', origin: 'Greek' },
  { part: 'myco-', meaning: 'fungus', origin: 'Greek' },
  { part: 'nano-', meaning: 'very small or one billionth', origin: 'Greek' },
  { part: 'nephro-', meaning: 'kidney', origin: 'Greek' },
  { part: 'octa-', meaning: 'eight', origin: 'Greek' },
  { part: 'olfact-', meaning: 'smell', origin: 'Latin' },
  { part: 'ophthalmo-', meaning: 'eye', origin: 'Greek' },
  { part: 'ornitho-', meaning: 'bird', origin: 'Greek' },
  { part: 'penta-', meaning: 'five', origin: 'Greek' },
  { part: 'pharmaco-', meaning: 'drug or medicine', origin: 'Greek' },
  { part: 'phyto-', meaning: 'plant', origin: 'Greek' },
  { part: 'pneumo-', meaning: 'air or lung', origin: 'Greek' },
  { part: 'quadri-', meaning: 'four', origin: 'Latin' },
  { part: 'rhino-', meaning: 'nose', origin: 'Greek' },
  { part: 'sclero-', meaning: 'hard', origin: 'Greek' },
  { part: 'somato-', meaning: 'body', origin: 'Greek' },
  { part: 'tachy-', meaning: 'fast', origin: 'Greek' },
  { part: 'tetra-', meaning: 'four', origin: 'Greek' },
  { part: 'vasculo-', meaning: 'small vessel, especially a blood vessel', origin: 'Latin' },
  { part: 'xeno-', meaning: 'foreign or unfamiliar', origin: 'Greek' },
  { part: 'xero-', meaning: 'dry', origin: 'Greek' },
  { part: '-arium', meaning: 'place or container for keeping something', origin: 'Latin' },
  { part: '-ectomy', meaning: 'surgical removal', origin: 'Greek' },
  { part: '-form', meaning: 'shaped like or having the form of', origin: 'Latin' },
  { part: '-fuge', meaning: 'something that drives away or repels', origin: 'Latin' },
  { part: '-grade', meaning: 'walking or stepping in a particular way', origin: 'Latin' },
  { part: '-lysis', meaning: 'breaking down or splitting apart', origin: 'Greek' },
  { part: '-oid', meaning: 'like or resembling', origin: 'Greek' },
  { part: '-osis', meaning: 'condition or process', origin: 'Greek' },
  { part: '-phage', meaning: 'something that eats or consumes', origin: 'Greek' },
  { part: '-phyll', meaning: 'leaf', origin: 'Greek' },
  { part: '-plasm', meaning: 'formed material, especially the substance of a cell', origin: 'Greek' },
  { part: '-pod', meaning: 'foot or footlike part', origin: 'Greek' },
  { part: '-sphere', meaning: 'globe, layer, or surrounding region', origin: 'Greek' },
  { part: '-stasis', meaning: 'stable state or stopping of movement', origin: 'Greek' },
  { part: '-tomy', meaning: 'cutting or making an incision', origin: 'Greek' },
  { part: '-troph', meaning: 'organism defined by how it obtains nourishment', origin: 'Greek' },
  { part: '-vore', meaning: 'organism that eats a particular food', origin: 'Latin' },
]

const PREFIXES = MORPHEMES.filter(entry => entry.part.endsWith('-'))
  .map(entry => ({ entry, spelling: entry.part.slice(0, -1) }))
  .sort((left, right) => right.spelling.length - left.spelling.length)
const SUFFIXES = MORPHEMES.filter(entry => entry.part.startsWith('-'))
  .map(entry => ({ entry, spelling: entry.part.slice(1) }))
  .sort((left, right) => right.spelling.length - left.spelling.length)

/** Suggests possible morphemes from the edges inward, in reading order. */
export function lookupMorphemes(word: string): Morpheme[] {
  const spelling = word.trim().toLowerCase().replace(/^[^a-z]+|[^a-z]+$/gu, '')
  if (!/^[a-z]+(?:-[a-z]+)*$/u.test(spelling)) return []

  const suffix = SUFFIXES.find(match =>
    spelling.length - match.spelling.length >= 3 && spelling.endsWith(match.spelling),
  )
  const prefixLimit = spelling.length - (suffix?.spelling.length ?? 0)
  const matches: Morpheme[] = []
  let start = 0
  while (start < prefixLimit) {
    const prefix = PREFIXES.find(match =>
      start + match.spelling.length <= prefixLimit && spelling.startsWith(match.spelling, start),
    )
    if (!prefix) break

    matches.push({ ...prefix.entry })
    start += prefix.spelling.length
    if (spelling[start] === '-') start += 1
  }

  if (suffix) matches.push({ ...suffix.entry })
  return matches
}
