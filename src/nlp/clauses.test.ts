import { describe, expect, it } from 'vitest'
import { decomposeSentence } from './clauses'

describe('decomposeSentence', () => {
  it('keeps a simple main claim intact', () => {
    expect(decomposeSentence('  The purple kite rose.  ')).toEqual([
      { kind: 'CORE_SPINE', text: 'The purple kite rose.', ranges: [{ start: 2, end: 23 }] },
    ])
  })

  it('peels off an appended cause', () => {
    const clauses = decomposeSentence('The window fogged because wet boots were drying.')
    expect(clauses).toMatchObject([
      { kind: 'CORE_SPINE', text: 'The window fogged' },
      { kind: 'CAUSE_EFFECT', text: 'because wet boots were drying.', marker: 'because' },
    ])
  })

  it('finds a leading condition and a trailing contrast', () => {
    const clauses = decomposeSentence('If the river rises, the dock will float, but its ladder will stay put.')
    expect(clauses.map(clause => [clause.kind, clause.text])).toEqual([
      ['CORE_SPINE', 'the dock will float'],
      ['CONDITION', 'If the river rises'],
      ['CONTRAST', 'but its ladder will stay put.'],
    ])
  })

  it('keeps an example list together and identifies an elaboration after a semicolon', () => {
    const clauses = decomposeSentence(
      'The drawer holds weights, for example clips, coins, and washers; in other words, small things we can count.',
    )
    expect(clauses.map(clause => [clause.kind, clause.text])).toEqual([
      ['CORE_SPINE', 'The drawer holds weights'],
      ['EXAMPLE', 'for example clips, coins, and washers'],
      ['ELABORATION', 'in other words, small things we can count.'],
    ])
  })

  it('rejoins interrupted clauses and keeps offsets into the source', () => {
    const sentence = 'Although the hinge, which froze last night, moved slowly, the gate opened.'
    const clauses = decomposeSentence(sentence)
    expect(clauses.map(clause => [clause.kind, clause.text])).toEqual([
      ['CORE_SPINE', 'the gate opened.'],
      ['CONTRAST', 'Although the hinge moved slowly'],
      ['ELABORATION', 'which froze last night'],
    ])
    expect(clauses[1].ranges.map(range => sentence.slice(range.start, range.end))).toEqual([
      'Although the hinge',
      'moved slowly',
    ])
  })

  it('does not treat quoted text or an intensifier as a standalone branch', () => {
    const sentence = 'The sign read “Wait if the gate is open” in letters so small they blurred.'
    expect(decomposeSentence(sentence).map(clause => clause.text)).toEqual([sentence])
  })

  it('recognizes case-insensitive multiword markers with flexible whitespace', () => {
    const clauses = decomposeSentence('PROVIDED \t THAT the bridge stays dry, the route stays open.')
    expect(clauses).toMatchObject([
      { kind: 'CORE_SPINE', text: 'the route stays open.' },
      { kind: 'CONDITION', marker: 'PROVIDED \t THAT' },
    ])
  })
})
