import { describe, expect, it } from 'vitest'
import { DEFAULT_ACCESSIBILITY, presetSettings, restoreAccessibility } from './accessibility'
import { defaultStore, loadStore, saveStore } from './store'

describe('sensory settings', () => {
  it.each([
    ['standard', { fontFamily: 'system', theme: 'paper', focusTunnel: false, syllableDots: false }],
    ['dyslexia', { fontFamily: 'atkinson', theme: 'cream', wordSpacingEm: .14 }],
    ['adhd', { fontFamily: 'lexend', focusTunnel: true, readingRuler: true, reducedMotion: true }],
    ['esl', { fontFamily: 'atkinson', syllableDots: true, ttsRate: .85 }],
  ] as const)('applies the %s preset without losing the selected voice and pitch', (id, expected) => {
    const settings = { ...DEFAULT_ACCESSIBILITY, fontSizePx: 26, ttsVoiceURI: 'local-english', ttsPitch: 1.3 }
    expect(presetSettings(id, settings)).toMatchObject({ ...expected, ttsVoiceURI: 'local-english', ttsPitch: 1.3 })
    expect(settings.fontSizePx).toBe(26)
  })

  it('persists the profile and all granular values through the version-one store', () => {
    let value: string | null = null
    const storage = () => ({
      getItem: () => value,
      setItem: (_key: string, next: string) => { value = next },
    })
    const store = defaultStore()
    store.activeProfileId = 'adhd'
    store.accessibility = {
      ...presetSettings('adhd', store.accessibility),
      fontSizePx: 24, theme: 'high-contrast', lineHeight: 2.15, letterSpacingEm: .12, wordSpacingEm: .24,
      ttsRate: 1.15, ttsPitch: .9, ttsVoiceURI: 'local-english', syllableDots: true,
    }
    expect(saveStore(store, storage)).toBe(true)
    expect(loadStore(storage)).toEqual(store)
  })

  it('clamps out-of-range controls and fills in the new pitch field for older settings', () => {
    expect(restoreAccessibility({ fontSizePx: 200, lineHeight: 1, wordSpacingEm: -.5, ttsRate: 1.1 })).toMatchObject({
      fontSizePx: 26, lineHeight: 1.5, wordSpacingEm: 0, ttsRate: 1.1, ttsPitch: 1,
    })
  })
})
