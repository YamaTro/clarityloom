import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { scoreSentence } from '../nlp'
import { presetSettings } from './accessibility'
import { Sentence } from './Sentence'
import { Studio } from './Studio'
import { loadStore } from './store'

const noop = () => {}

function renderSentence(expanded: boolean) {
  const sentence = 'Although the room was dark, Mara returned because a lamp was lit.'
  return renderToStaticMarkup(<Sentence {...scoreSentence(sentence)} sentence={sentence} index={0}
    expanded={expanded} onToggle={noop} onSelectWord={noop} savedWords={new Set()} onSaveWord={noop} />)
}

describe('Studio markup', () => {
  it('lands on the preloaded biology passage in X-Ray with five sentence controls', () => {
    const store = loadStore(() => ({ getItem: () => null, setItem: noop }))
    const markup = renderToStaticMarkup(<Studio store={store} updateStore={noop} />)
    expect(markup).toContain('AP Biology — Cellular Respiration')
    expect(markup).toContain('aria-pressed="true">X-Ray</button>')
    expect(markup.match(/class="sentence-toggle"/gu)).toHaveLength(5)
  })

  it('renders one word tab stop per sentence and only shows the analysis when expanded', () => {
    const collapsed = renderSentence(false)
    expect(collapsed.match(/tabindex="0"/gu)).toHaveLength(1)
    expect(collapsed).not.toContain('Core spine')
    const expanded = renderSentence(true)
    for (const label of ['Core spine', 'Contrast', 'Cause / Effect', 'Load breakdown', 'Length', 'Nesting depth', 'Lexical rarity', 'Passive / nominalization']) {
      expect(expanded).toContain(label)
    }
  })

  it('applies focus, the theme, typography and the ruler to Studio from stored settings', () => {
    const store = loadStore(() => ({ getItem: () => null, setItem: noop }))
    store.activeProfileId = 'adhd'
    store.accessibility = { ...presetSettings('adhd', store.accessibility), theme: 'slate-dark', fontSizePx: 24 }
    const markup = renderToStaticMarkup(<Studio store={store} updateStore={noop} />)
    expect(markup).toContain('data-theme="slate-dark"')
    expect(markup).toContain('data-font="lexend"')
    expect(markup).toContain('--reading-size:24px')
    expect(markup).toContain('aria-pressed="true">Focus Tunnel</button>')
    expect(markup).toContain('data-ruler="true"')
    expect(markup.match(/class="sentence-toggle"/gu)).toHaveLength(1)
  })

  it('unfolds the source sentence on return and overlays syllables with the original word as the accessible name', () => {
    const store = loadStore(() => ({ getItem: () => null, setItem: noop }))
    store.accessibility = presetSettings('esl', store.accessibility)
    const markup = renderToStaticMarkup(<Studio store={store} sourceIndex={1} updateStore={noop} />)
    expect(markup).toContain('data-open="true" data-source="true" data-sentence-index="1"')
    expect(markup).toContain('Core spine')
    expect(markup).toMatch(/aria-label="[^"]+" aria-expanded="false">[^<]+<span aria-hidden="true">·<\/span>/u)
  })
})
