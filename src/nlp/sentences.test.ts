import { describe, expect, it } from 'vitest'
import { splitSentences } from './sentences'

describe('splitSentences', () => {
  it('preserves titles and figure references', () => {
    const first = 'Dr. Sato mapped the bright patch in Fig. 2.'
    const second = 'Prof. Anand copied it onto a card.'
    expect(splitSentences(first + ' ' + second)).toEqual([first, second])
  })

  it('keeps inline abbreviations and decimals together', () => {
    expect(splitSentences('Try a small weight, e.g. a 2.75-gram clip. The paper barely bends.')).toEqual([
      'Try a small weight, e.g. a 2.75-gram clip.',
      'The paper barely bends.',
    ])
  })

  it('retains closing quotes and leaves lower-case speech attribution attached', () => {
    const dialogue = '“Is the board level?” she asked.'
    expect(splitSentences(dialogue + ' “Almost!” The bubble still leaned left.')).toEqual([
      dialogue,
      '“Almost!”',
      'The bubble still leaned left.',
    ])
  })

  it('distinguishes a pause from an ellipsis at a probable sentence boundary', () => {
    expect(splitSentences('The fan slowed... then stopped. Mina waited… The room fell silent.')).toEqual([
      'The fan slowed... then stopped.',
      'Mina waited…',
      'The room fell silent.',
    ])
  })

  it('recognizes an ellipsis written with spaced periods', () => {
    expect(splitSentences('The plank shifted . . . and settled. We stepped back.')).toEqual([
      'The plank shifted . . . and settled.',
      'We stepped back.',
    ])
  })

  it('handles name initials and a dotted abbreviation at the end of a sentence', () => {
    expect(splitSentences('J. R. Chen waited until 7 p.m. The last ferry had gone.')).toEqual([
      'J. R. Chen waited until 7 p.m.',
      'The last ferry had gone.',
    ])
  })

  it('preserves wrapped text and a final fragment without punctuation', () => {
    expect(splitSentences(' \n The reed bent\nwith the current?!  One last blue ripple  ')).toEqual([
      'The reed bent\nwith the current?!',
      'One last blue ripple',
    ])
  })

  it('returns no sentences for whitespace', () => {
    expect(splitSentences(' \r\n\t')).toEqual([])
  })
})
