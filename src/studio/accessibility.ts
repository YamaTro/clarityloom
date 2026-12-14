export interface AccessibilitySettings {
  fontFamily: 'system' | 'atkinson' | 'lexend' | 'opendyslexic'
  fontSizePx: number
  lineHeight: number
  letterSpacingEm: number
  wordSpacingEm: number
  theme: 'paper' | 'cream' | 'slate-dark' | 'high-contrast'
  readingRuler: boolean
  focusTunnel: boolean
  syllableDots: boolean
  reducedMotion: boolean
  characterShortcuts: boolean
  ttsRate: number
  ttsPitch: number
  ttsVoiceURI: string | null
}

export const DEFAULT_ACCESSIBILITY: Readonly<AccessibilitySettings> = {
  fontFamily: 'system',
  fontSizePx: 18,
  lineHeight: 1.7,
  letterSpacingEm: 0,
  wordSpacingEm: 0,
  theme: 'paper',
  readingRuler: false,
  focusTunnel: false,
  syllableDots: false,
  reducedMotion: false,
  characterShortcuts: true,
  ttsRate: 1,
  ttsPitch: 1,
  ttsVoiceURI: null,
}

export const PRESET_LABELS = {
  standard: 'Standard',
  dyslexia: 'Dyslexia Comfort',
  adhd: 'ADHD Focus',
  esl: 'ESL Bridge',
} as const

export type PresetId = keyof typeof PRESET_LABELS
export type ProfileId = PresetId | 'low-fatigue'

const PRESETS: Record<PresetId, Partial<AccessibilitySettings>> = {
  standard: {},
  dyslexia: { fontFamily: 'atkinson', fontSizePx: 21, lineHeight: 1.95, letterSpacingEm: .04, wordSpacingEm: .14, theme: 'cream' },
  adhd: { fontFamily: 'lexend', fontSizePx: 20, lineHeight: 1.85, readingRuler: true, focusTunnel: true, reducedMotion: true },
  esl: { fontFamily: 'atkinson', fontSizePx: 20, lineHeight: 1.85, wordSpacingEm: .08, syllableDots: true, ttsRate: .85 },
}

export function presetSettings(id: PresetId, current: AccessibilitySettings): AccessibilitySettings {
  return { ...DEFAULT_ACCESSIBILITY, ttsVoiceURI: current.ttsVoiceURI, ttsPitch: current.ttsPitch,
    characterShortcuts: current.characterShortcuts, ...PRESETS[id] }
}

export function restoreProfileId(value: unknown): ProfileId {
  if (value === 'dyslexia' || value === 'adhd' || value === 'esl' || value === 'low-fatigue') return value
  return 'standard'
}

export const FONT_LABELS: Record<AccessibilitySettings['fontFamily'], string> = {
  system: 'System',
  atkinson: 'Atkinson Hyperlegible',
  lexend: 'Lexend',
  opendyslexic: 'OpenDyslexic',
}

export const THEME_LABELS: Record<AccessibilitySettings['theme'], string> = {
  paper: 'Paper',
  cream: 'Cream',
  'slate-dark': 'Slate dark',
  'high-contrast': 'High contrast',
}

export const READING_RANGES = {
  fontSizePx: { label: 'Font size', min: 16, max: 26, step: 1, unit: ' px' },
  lineHeight: { label: 'Line height', min: 1.5, max: 2.2, step: .05, unit: '' },
  letterSpacingEm: { label: 'Letter spacing', min: 0, max: .12, step: .01, unit: ' em' },
  wordSpacingEm: { label: 'Word spacing', min: 0, max: .25, step: .01, unit: ' em' },
} as const

export const SPEECH_RANGES = {
  ttsRate: { label: 'Rate', min: .6, max: 1.5, step: .05, unit: '×' },
  ttsPitch: { label: 'Pitch', min: .5, max: 2, step: .05, unit: '×' },
} as const

function clamped(value: unknown, range: { min: number; max: number }, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(range.max, Math.max(range.min, value))
    : fallback
}

export function restoreAccessibility(saved: Partial<AccessibilitySettings> | undefined): AccessibilitySettings {
  const defaults = DEFAULT_ACCESSIBILITY
  return {
    fontFamily: typeof saved?.fontFamily === 'string' && Object.hasOwn(FONT_LABELS, saved.fontFamily) ? saved.fontFamily : defaults.fontFamily,
    fontSizePx: clamped(saved?.fontSizePx, READING_RANGES.fontSizePx, defaults.fontSizePx),
    lineHeight: clamped(saved?.lineHeight, READING_RANGES.lineHeight, defaults.lineHeight),
    letterSpacingEm: clamped(saved?.letterSpacingEm, READING_RANGES.letterSpacingEm, defaults.letterSpacingEm),
    wordSpacingEm: clamped(saved?.wordSpacingEm, READING_RANGES.wordSpacingEm, defaults.wordSpacingEm),
    theme: typeof saved?.theme === 'string' && Object.hasOwn(THEME_LABELS, saved.theme) ? saved.theme : defaults.theme,
    readingRuler: saved?.readingRuler === true,
    focusTunnel: saved?.focusTunnel === true,
    syllableDots: saved?.syllableDots === true,
    reducedMotion: saved?.reducedMotion === true,
    characterShortcuts: saved?.characterShortcuts !== false,
    ttsRate: clamped(saved?.ttsRate, SPEECH_RANGES.ttsRate, defaults.ttsRate),
    ttsPitch: clamped(saved?.ttsPitch, SPEECH_RANGES.ttsPitch, defaults.ttsPitch),
    ttsVoiceURI: typeof saved?.ttsVoiceURI === 'string' && saved.ttsVoiceURI ? saved.ttsVoiceURI : null,
  }
}
