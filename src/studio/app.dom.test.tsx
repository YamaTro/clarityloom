// @vitest-environment jsdom
import { act, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { PASSAGE_LIMIT } from './passageInput'
import { STORAGE_KEY } from './store'

let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  localStorage.clear()
  document.body.innerHTML = '<div id="root"></div>'
  root = createRoot(element('#root'))
  // Model dialog open/close for jsdom. The browser supplies the native modal behavior.
  vi.stubGlobal('SpeechSynthesisUtterance', undefined)
  vi.stubGlobal('speechSynthesis', undefined)
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) {
      this.open = false
      this.dispatchEvent(new Event('close'))
    } },
  })
})

afterEach(() => {
  act(() => root.unmount())
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector)
  if (!node) throw new Error(`Missing ${selector}`)
  return node
}

function mount() {
  act(() => root.render(<StrictMode><App /></StrictMode>))
}

function press(key: string, options?: KeyboardEventInit) {
  const target = document.activeElement as HTMLElement
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })
  act(() => { target.dispatchEvent(event) })
  if (event.defaultPrevented) return
  // jsdom dispatches keys without the browser's native click or Tab default actions.
  if (key === 'Tab') {
    const scope = document.querySelector('dialog[open]') ?? document
    const stops = Array.from(scope.querySelectorAll<HTMLElement>('a[href], button, input, textarea, select, summary, [tabindex]'))
      .filter(node => node.tabIndex !== -1 || node.matches('summary:not([tabindex])'))
      .filter(node => !node.matches(':disabled') && !node.closest('[hidden], dialog:not([open])') &&
        Array.from(node.parentElement?.closest('details:not([open])')?.children ?? [])
          .every(child => child.tagName !== 'SUMMARY' || child === node))
    const direction = options?.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING
    const ordered = options?.shiftKey ? stops.reverse() : stops
    const next = ordered.find(node => Boolean(target.compareDocumentPosition(node) & direction)) ?? ordered[0]
    act(() => next?.focus())
  } else if ((key === 'Enter' && target.matches('a[href]')) ||
    ((key === ' ' || key === 'Enter') && target.matches('button, summary, input[type="checkbox"]'))) {
    act(() => target.click())
  }
}

function tabTo(selector: string) {
  const destination = element(selector)
  for (let step = 0; step < 70 && document.activeElement !== destination; step += 1) press('Tab')
  expect(document.activeElement).toBe(destination)
}

function submitPassage(text: string) {
  element<HTMLTextAreaElement>('#paste-text').value = text
  act(() => { element('.paste-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
}

function stubSpeech(voices: Partial<SpeechSynthesisVoice>[]) {
  class Utterance {
    onstart?: () => void
    onend?: () => void
    constructor(readonly text: string) {}
  }
  const engine = Object.assign(new EventTarget(), {
    getVoices: vi.fn(() => voices),
    speak: vi.fn((utterance: Utterance) => utterance.onstart?.()),
    paused: false,
    pause: vi.fn(() => { engine.paused = true }),
    resume: vi.fn(() => { engine.paused = false }),
    cancel: vi.fn(),
  })
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance)
  vi.stubGlobal('speechSynthesis', engine)
  return engine
}

describe('keyboard walkthrough and live feedback', () => {
  it('tabs through the header in order and activates the skip link', () => {
    mount()
    for (const selector of ['.skip-link', '.wordmark', '.site-nav button:nth-child(1)', '.site-nav button:nth-child(2)',
      '.site-nav button:nth-child(3)', '.shortcut-trigger', '.passage-option']) {
      press('Tab')
      expect(document.activeElement).toBe(element(selector))
    }
    const link = element<HTMLAnchorElement>('.skip-link')
    expect(link.hash).toBe('#main-content')
    act(() => link.focus())
    press('Enter')
    expect(document.activeElement).toBe(element('main'))
    press('Tab')
    expect(document.activeElement).toBe(element('.passage-option'))
    expect(element('nav').getAttribute('aria-label')).toBe('Main views')
    expect(element('main section.reading-canvas').getAttribute('aria-labelledby')).toBe('passage-title')
    expect(element('aside').getAttribute('aria-labelledby')).toBe('passage-picker-title')
    expect(element('header')).toBeTruthy()
    expect(element('footer')).toBeTruthy()
  })

  it('selects a sentence, opens its analysis and a branch, and restores focus on Escape', () => {
    mount()
    const sentence = '[data-sentence-index="0"]'
    const toggle = element(`${sentence} .sentence-toggle`)
    tabTo(`${sentence} .sentence-toggle`)
    press('Enter')
    const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(panel.textContent).toContain('Core spine')
    expect(panel.textContent).toContain('Load breakdown')
    const branch = element(`${sentence} .branch summary`)
    tabTo(`${sentence} .branch summary`)
    press(' ')
    expect(branch.closest('details')?.open).toBe(true)
    press('Escape')
    expect(document.activeElement).toBe(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(panel.hidden).toBe(true)
  })

  it('uses a single word tab stop, moves with arrows and Home/End, and returns from word details', () => {
    mount()
    const selector = '[data-sentence-index="0"] .word-token'
    const words = Array.from(document.querySelectorAll<HTMLButtonElement>(selector))
    tabTo(selector)
    press('ArrowRight')
    expect(document.activeElement).toBe(words[1])
    press('End')
    expect(document.activeElement).toBe(words.at(-1))
    press('Home')
    expect(document.activeElement).toBe(words[0])
    press(' ')
    expect(document.activeElement).toBe(element('.word-close'))
    expect(element('.word-popover').getAttribute('aria-labelledby')).toBeTruthy()
    press('Escape')
    expect(document.activeElement).toBe(words[0])
    expect(document.querySelector('.word-popover')).toBeNull()
    expect(words.filter(word => word.tabIndex === 0)).toEqual([words[0]])
  })

  it('moves between focused sentences with arrows, unfolds with U, and returns to X-Ray on Escape', () => {
    mount()
    const tunnel = '.mode-switcher button:last-child'
    tabTo(tunnel)
    press('Enter')
    expect(element(tunnel).getAttribute('aria-pressed')).toBe('true')
    tabTo('.sentence-list')
    expect(element('.focus-controls [role="status"]').textContent).toBe('1 of 5')
    press('ArrowRight')
    expect(element('.focus-controls [role="status"]').textContent).toBe('2 of 5')
    expect(element('.sentence').dataset.sentenceIndex).toBe('1')
    press('u')
    expect(element('.sentence-toggle').getAttribute('aria-expanded')).toBe('true')
    press('ArrowLeft')
    expect(element('.sentence').dataset.sentenceIndex).toBe('0')
    press('Escape')
    expect(document.activeElement).toBe(element('.mode-switcher button:first-child'))
    expect(document.querySelectorAll('.sentence')).toHaveLength(5)
  })

  it('opens shortcuts with ?, loops Tab and Shift+Tab, returns focus, and honors the shortcut preference', () => {
    mount()
    tabTo('.shortcut-trigger')
    press('?', { shiftKey: true })
    expect(element<HTMLDialogElement>('dialog').open).toBe(true)
    expect(element('dialog').getAttribute('aria-labelledby')).toBe('shortcuts-title')
    expect(document.activeElement).toBe(element('dialog button'))
    press('Tab')
    expect(document.activeElement).toBe(element('.shortcut-option input'))
    press('Tab', { shiftKey: true })
    expect(document.activeElement).toBe(element('dialog button'))
    press('Tab')
    press(' ')
    expect(element<HTMLInputElement>('.shortcut-option input').checked).toBe(false)
    press('Escape')
    expect(element<HTMLDialogElement>('dialog').open).toBe(false)
    expect(document.activeElement).toBe(element('.shortcut-trigger'))
    press('?')
    expect(element<HTMLDialogElement>('dialog').open).toBe(false)
    press('Enter')
    expect(element<HTMLDialogElement>('dialog').open).toBe(true)
    press('Enter')
    expect(document.activeElement).toBe(element('.shortcut-trigger'))
    tabTo('.mode-switcher button:last-child')
    press('Enter')
    press('u')
    expect(element('.sentence-toggle').getAttribute('aria-expanded')).toBe('false')
  })

  it('announces quiz score and feedback and focuses the unfolded source on return', () => {
    mount()
    tabTo('.site-nav button:nth-child(2)')
    press('Enter')
    expect(document.activeElement).toBe(element('#check-heading'))
    tabTo('.check-choice')
    press(' ')
    expect(element('.check-score[role="status"]').textContent).toMatch(/1 of \d+ answered/u)
    expect(element('.check-list [role="status"]').textContent).toMatch(/^(Correct|Incorrect)\./u)
    tabTo('.source-link')
    press('Enter')
    expect(document.activeElement).toBe(element('.sentence[data-source="true"] .sentence-toggle'))
    expect(document.activeElement?.getAttribute('aria-expanded')).toBe('true')
  })
})

describe('input and fallback behavior in the mounted app', () => {
  it.each(['', ' \n\t', 'a'.repeat(PASSAGE_LIMIT + 1)])('reports invalid pasted text (%#)', text => {
    mount()
    act(() => element('.input-actions button').click())
    submitPassage(text)
    expect(element('#paste-passage-error[role="alert"]').textContent).toMatch(/Enter some passage text|20,000 characters/u)
    expect(element('#paste-text').getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(element('#paste-text'))
    expect(element('#passage-title').textContent).toContain('Cellular Respiration')
  })

  it('keeps ? out of passage entry and focuses the heading after a valid paste', () => {
    mount()
    tabTo('.input-actions button')
    press('Enter')
    tabTo('#paste-text')
    press('?')
    expect(element<HTMLDialogElement>('dialog').open).toBe(false)
    submitPassage('觀察開始。The light stayed on. 🌱')
    expect(element('#passage-title').textContent).toBe('Pasted passage')
    expect(document.activeElement).toBe(element('#passage-title'))
    expect([...document.querySelectorAll('.sentence-text')].map(node => node.textContent)).toEqual(['觀察開始。', 'The light stayed on.', '🌱'])
  })

  it('keeps a maximum-length URL as text and exposes its reader controls', () => {
    mount()
    act(() => element('.input-actions button').click())
    const prefix = 'https://example.org/'
    const url = prefix.padEnd(PASSAGE_LIMIT, 'x')
    submitPassage(url)
    expect(element('.sentence-text').textContent?.length).toBe(PASSAGE_LIMIT)
    expect(document.querySelector('.sentence-text a')).toBeNull()
    expect(element('.sentence-toggle').tabIndex).toBe(0)
    act(() => element('.sentence-toggle').click())
    expect(element('.core-spine mark').textContent?.length).toBe(PASSAGE_LIMIT)
  })

  it('updates the passage score within an existing live region when switching samples', () => {
    mount()
    const status = element('.studio-heading + [role="status"]')
    expect(status.textContent).toMatch(/Cellular Respiration\. Cognitive load \d+ out of 100/u)
    act(() => element('.passage-list li:nth-child(2) button').click())
    expect(element('.studio-heading + [role="status"]')).toBe(status)
    expect(status.textContent).toMatch(/Thermodynamics\. Cognitive load \d+ out of 100/u)
  })

  it('announces upload errors and accepts a valid text file afterward', async () => {
    mount()
    const input = element<HTMLInputElement>('input[type="file"]')
    async function upload(name: string, text: string) {
      Object.defineProperty(input, 'files', { configurable: true, value: [{ name, size: text.length, text: async () => text }] })
      await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })) })
    }
    await upload('notes.pdf', 'Text')
    expect(element('#upload-passage-error[role="alert"]').textContent).toContain('Choose a .txt or .md file')
    await upload('notes.md', '')
    expect(element('#upload-passage-error').textContent).toContain('This file is empty')
    await upload('notes.txt', 'x'.repeat(80_001))
    expect(element('#upload-passage-error').textContent).toContain('80,000 bytes')
    await upload('notes.md', 'A valid passage.')
    expect(element('#upload-passage-error').textContent).toBe('')
    expect(element('#passage-title').textContent).toBe('notes')
    expect(document.activeElement).toBe(element('#passage-title'))
  })

  it.each(['{bad json', '{"schemaVersion":99}'])('recovers from invalid stored data %s', saved => {
    localStorage.setItem(STORAGE_KEY, saved)
    mount()
    expect(element('#passage-title').textContent).toContain('Cellular Respiration')
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).schemaVersion).toBe(1)
  })

  it('recovers from quota failure with the default sample and keeps edits for the session', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError') })
    mount()
    expect(element('#passage-title').textContent).toContain('Cellular Respiration')
    expect(element('.storage-notice[role="status"]').textContent).toContain('until you close or reload')
    act(() => element('.input-actions button').click())
    submitPassage('Still available for this page.')
    expect(element('.sentence-text').textContent).toBe('Still available for this page.')
  })

  it('reports a missing Web Speech API without crashing when Play is activated', () => {
    mount()
    const play = element<HTMLButtonElement>('.speech-actions button')
    expect(play.getAttribute('aria-disabled')).toBe('true')
    act(() => play.click())
    expect(element('.speech-status[role="status"]').textContent).toBe('Read aloud is unavailable in this browser.')
  })

  it.each([
    { label: 'no voices', voices: [] },
    { label: 'remote voices only', voices: [{ lang: 'en-US', localService: false }] },
  ])('requires an on-device English voice with $label', ({ voices }) => {
    const engine = stubSpeech(voices)
    mount()
    act(() => element('.speech-actions button').click())
    expect(element('.speech-status').textContent).toBe('Read aloud requires an on-device English voice.')
    expect(engine.speak).not.toHaveBeenCalled()
  })

  it('uses Space on the Focus Tunnel canvas to play, pause and resume, and announces when playback stops', () => {
    const engine = stubSpeech([{ lang: 'en-US', localService: true, default: true, voiceURI: 'test' }])
    mount()
    tabTo('.mode-switcher button:last-child')
    press('Enter')
    tabTo('.sentence-list')
    press(' ')
    expect(engine.speak).toHaveBeenCalledOnce()
    expect(element('.speech-status').textContent).toBe('Reading sentence 1.')
    expect(document.querySelector('[data-speaking="true"]')).toBeTruthy()
    press(' ')
    expect(element('.speech-status').textContent).toBe('Read aloud paused.')
    press(' ')
    expect(engine.resume).toHaveBeenCalledOnce()
    act(() => element('.speech-actions button:nth-child(2)').click())
    expect(element('.speech-status').textContent).toBe('Read aloud stopped.')
    expect(engine.cancel).toHaveBeenCalledOnce()
  })
})
