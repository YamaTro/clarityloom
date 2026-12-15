import { decomposeSentence, splitSentences } from '../nlp'
import type { Passage, SavedWord } from './store'

function textBlock(text: string) {
  // Keep pasted Markdown and HTML as literal text when someone opens the pack.
  return text.split(/\r\n?|\n/u).map(line => `    ${line}`).join('\n')
}

export function createStudyPack(passage: Passage, wordBank: readonly SavedWord[]): string {
  const spines = splitSentences(passage.rawText).map((sentence, index) => {
    const spine = decomposeSentence(sentence).find(clause => clause.kind === 'CORE_SPINE')
    return `${index + 1}. ${spine?.text ?? 'No core spine detected.'}`
  })
  const words = wordBank.filter(word => word.sourcePassageId === passage.id).map(word => {
    const spelling = word.syllables ? `${word.word} (${word.syllables})` : word.word
    if (!word.morphemes.length) return spelling
    const roots = word.morphemes.map(({ part, meaning }) => `${part} — ${meaning}`).join(', ')
    return `${spelling} — ${roots}`
  })
  const score = passage.checkBestScore === null ? 'No completed check yet.' : `Best completed score: ${passage.checkBestScore}%`

  return [
    '# ClarityLoom Study Pack',
    '## Passage', textBlock(`${passage.title}\n\n${passage.rawText}`),
    '## Core spines', textBlock(spines.join('\n')),
    '## Word Bank', words.length ? textBlock(words.join('\n')) : 'No words saved from this passage.',
    '## Active Check', score,
  ].join('\n\n') + '\n'
}
