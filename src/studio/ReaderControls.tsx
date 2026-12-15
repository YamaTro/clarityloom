import {
  FONT_LABELS, PRESET_LABELS, READING_RANGES, SPEECH_RANGES, THEME_LABELS,
  type AccessibilitySettings, type PresetId, type ProfileId,
} from './accessibility'
import type { useSpeech } from './useSpeech'

type UpdateSettings = (changes: Partial<AccessibilitySettings>) => void

function RangeControl({ label, min, max, step, unit, value, onChange }: {
  label: string
  min: number
  max: number
  step: number
  unit: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="range-control">
      <span>{label}</span>
      <span aria-hidden="true">{value}{unit}</span>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label}
        aria-valuetext={`${value}${unit}`} onChange={event => onChange(event.currentTarget.valueAsNumber)} />
    </label>
  )
}

export function SensoryControls({ profile, settings, onPreset, onChange }: {
  profile: ProfileId
  settings: AccessibilitySettings
  onPreset: (id: PresetId) => void
  onChange: UpdateSettings
}) {
  return (
    <div className="sensory-controls">
      <div className="profile-bar" role="group" aria-label="Sensory presets">
        {(Object.keys(PRESET_LABELS) as PresetId[]).map(id => (
          <button type="button" key={id} className="button" aria-pressed={profile === id}
            onClick={() => onPreset(id)}>{PRESET_LABELS[id]}</button>
        ))}
      </div>
      <details className="reader-settings">
        <summary>Reading settings</summary>
        <div className="setting-grid">
          <label className="select-control">Font family
            <select value={settings.fontFamily} onChange={event => onChange({ fontFamily: event.currentTarget.value as AccessibilitySettings['fontFamily'] })}>
              {Object.entries(FONT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="select-control">Theme
            <select value={settings.theme} onChange={event => onChange({ theme: event.currentTarget.value as AccessibilitySettings['theme'] })}>
              {Object.entries(THEME_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {(Object.keys(READING_RANGES) as (keyof typeof READING_RANGES)[]).map(key => (
            <RangeControl key={key} {...READING_RANGES[key]} value={settings[key]} onChange={value => onChange({ [key]: value })} />
          ))}
        </div>
        <div className="reading-toggles">
          <label><input type="checkbox" checked={settings.syllableDots} onChange={event => onChange({ syllableDots: event.currentTarget.checked })} /> Syllable dots</label>
          <label><input type="checkbox" checked={settings.readingRuler} onChange={event => onChange({ readingRuler: event.currentTarget.checked })} /> Reading ruler</label>
          <label><input type="checkbox" checked={settings.reducedMotion} onChange={event => onChange({ reducedMotion: event.currentTarget.checked })} /> Reduce motion</label>
        </div>
      </details>
    </div>
  )
}

export function SpeechControls({ speech, settings, onToggle, onChange, canRead }: {
  speech: ReturnType<typeof useSpeech>
  settings: AccessibilitySettings
  onToggle: () => void
  onChange: UpdateSettings
  canRead: boolean
}) {
  const { playback, supported, voices, preferredVoice, selectedVoice, usesOnlineVoice, error, stop } = speech
  const isActive = playback.phase !== 'idle'
  const playLabel = playback.phase === 'paused' ? 'Resume' : isActive ? 'Pause' : 'Play'

  return (
    <div className="speech-controls" role="group" aria-label="Read aloud">
      <div className="speech-actions">
        <button type="button" className="button button-primary" aria-label={`${playLabel} read aloud`}
          aria-describedby={usesOnlineVoice ? 'speech-status speech-privacy' : 'speech-status'}
          aria-disabled={!supported || (!isActive && (!canRead || !selectedVoice))} onClick={onToggle}>{playLabel}</button>
        <button type="button" className="button" aria-disabled={!isActive} onClick={() => { if (isActive) stop() }}>Stop</button>
        <details className="reader-settings">
          <summary>Voice settings</summary>
          <div className="setting-grid">
            {voices.length > 0 && (
              <label className="select-control voice-select">English voice
                <select value={preferredVoice?.voiceURI ?? ''} aria-describedby={usesOnlineVoice ? 'speech-privacy' : undefined}
                  onChange={event => onChange({ ttsVoiceURI: event.currentTarget.value || null })}>
                  <option value="">Automatic (prefers on-device)</option>
                  {voices.map(voice => <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name} ({voice.lang}){voice.localService ? '' : ' (online)'}
                  </option>)}
                </select>
              </label>
            )}
            <RangeControl {...SPEECH_RANGES.ttsRate} value={settings.ttsRate} onChange={ttsRate => onChange({ ttsRate })} />
            <RangeControl {...SPEECH_RANGES.ttsPitch} value={settings.ttsPitch} onChange={ttsPitch => onChange({ ttsPitch })} />
          </div>
        </details>
      </div>
      <p id="speech-status" className="speech-status" role="status" aria-atomic="true">
        {error || (!supported ? 'Read aloud is unavailable in this browser.' :
          !selectedVoice && !isActive ? 'No English voice is available for read aloud in this browser.' :
            isActive ? (playback.phase === 'paused' ? 'Read aloud paused.' : `Reading sentence ${(playback.sentenceIndex ?? 0) + 1}.`) :
              playback.notice || (!canRead ? 'No words or numbers to read aloud here.' : ''))}
      </p>
      <p id="speech-privacy" className="speech-status" role="status">
        {usesOnlineVoice ? 'With an online voice, your browser may send the text it reads to the voice provider.' : ''}
      </p>
    </div>
  )
}
