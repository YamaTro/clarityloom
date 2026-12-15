import { useCallback, useEffect, useRef, useState } from 'react'
import type { AccessibilitySettings } from './accessibility'
import { estimateWordTimings, wordIndexAtBoundary } from './speechTiming'

type Phase = 'idle' | 'starting' | 'playing' | 'paused'
type SpeechSettings = Pick<AccessibilitySettings, 'ttsRate' | 'ttsPitch' | 'ttsVoiceURI'>

interface Playback {
  phase: Phase
  sentenceIndex?: number
  wordStart?: number
  notice?: string
}

interface SpeechRun {
  engine: SpeechSynthesis
  voice: SpeechSynthesisVoice
  utterance?: SpeechSynthesisUtterance
  pausedAt?: number
  timer?: ReturnType<typeof setTimeout>
  resumeClock?: (pausedMs: number) => void
}

const IDLE: Playback = { phase: 'idle' }
const BOUNDARY_GRACE_MS = 220

function speechEngine() {
  if (typeof window !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function') {
    return window.speechSynthesis
  }
}

function availableVoices(engine: SpeechSynthesis) {
  return engine.getVoices()
    .filter(voice => /^en(?:[-_]|$)/iu.test(voice.lang))
    .sort((first, second) => Number(second.localService) - Number(first.localService) ||
      Number(second.default) - Number(first.default))
}

export function useSpeech(sentences: readonly string[], settings: SpeechSettings) {
  const engine = speechEngine()
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [playback, setPlayback] = useState<Playback>(IDLE)
  const [error, setError] = useState('')
  const active = useRef<SpeechRun>(null)
  const preferredVoice = voices.find(voice => voice.voiceURI === settings.ttsVoiceURI)
  const selectedVoice = preferredVoice ?? voices[0]

  const cancelActive = useCallback(() => {
    const run = active.current
    if (!run) return
    active.current = null
    clearTimeout(run.timer)
    run.engine.cancel()
    if (run.engine.paused) run.engine.resume()
  }, [])

  useEffect(() => {
    if (!engine) return
    const refreshVoices = () => setVoices(availableVoices(engine))
    refreshVoices()
    engine.addEventListener('voiceschanged', refreshVoices)
    return () => {
      engine.removeEventListener('voiceschanged', refreshVoices)
      cancelActive()
    }
  }, [cancelActive, engine])

  function stop() {
    const wasActive = Boolean(active.current)
    cancelActive()
    setPlayback(wasActive ? { phase: 'idle', notice: 'Read aloud stopped.' } : IDLE)
    setError('')
  }

  function toggle(startIndex: number, singleSentence: boolean) {
    const run = active.current
    if (run) {
      if (run.pausedAt !== undefined) {
        const pausedMs = performance.now() - run.pausedAt
        run.pausedAt = undefined
        setPlayback(previous => ({ ...previous, phase: previous.wordStart === undefined ? 'starting' : 'playing' }))
        run.resumeClock?.(pausedMs)
        run.engine.resume()
      } else {
        run.pausedAt = performance.now()
        clearTimeout(run.timer)
        run.engine.pause()
        setPlayback(previous => ({ ...previous, phase: 'paused' }))
      }
      return
    }

    // Use the same voice shown in the controls so playback honors the privacy notice.
    const voice = selectedVoice
    if (!engine || !voice) return

    const session: SpeechRun = { engine, voice }
    const endIndex = singleSentence ? startIndex + 1 : sentences.length
    active.current = session
    setError('')

    function finish(notice?: string) {
      active.current = null
      clearTimeout(session.timer)
      if (session.engine.paused) session.engine.resume()
      setPlayback(notice ? { phase: 'idle', notice } : IDLE)
    }

    function fail() {
      finish()
      setError('Read aloud could not start or continue. Try another English voice in Voice settings.')
    }

    function speakNext(fromIndex: number) {
      try {
        for (let index = fromIndex; index < endIndex; index += 1) {
          if (prepareSentence(index)) return
        }
        finish('Read aloud finished.')
      } catch {
        cancelActive()
        fail()
      }
    }

    function prepareSentence(sentenceIndex: number) {
      const sentence = sentences[sentenceIndex]
      const words = estimateWordTimings(sentence, settings.ttsRate)
      if (!words.length) return false
      const utterance = new SpeechSynthesisUtterance(sentence)
      utterance.voice = voice
      utterance.lang = voice.lang
      utterance.rate = settings.ttsRate
      utterance.pitch = settings.ttsPitch
      session.utterance = utterance
      let currentWord = 0
      let lastBoundary = -1
      let anchorWord = 0
      let anchorTime: number | undefined

      function isCurrent() {
        return active.current === session && session.utterance === utterance
      }

      function highlight() {
        setPlayback({ phase: session.pausedAt === undefined ? 'playing' : 'paused', sentenceIndex, wordStart: words[currentWord].start })
      }

      function scheduleFallback() {
        clearTimeout(session.timer)
        const next = words[currentWord + 1]
        if (anchorTime === undefined || session.pausedAt !== undefined || !next) return
        const grace = lastBoundary >= 0 ? BOUNDARY_GRACE_MS : 0
        const dueAt = anchorTime + next.atMs - words[anchorWord].atMs + grace
        session.timer = setTimeout(() => {
          if (!isCurrent() || session.pausedAt !== undefined) return
          currentWord += 1
          highlight()
          scheduleFallback()
        }, Math.max(0, dueAt - performance.now()))
      }

      session.resumeClock = pausedMs => {
        if (anchorTime !== undefined) anchorTime += pausedMs
        scheduleFallback()
      }
      utterance.onstart = () => {
        if (!isCurrent() || anchorTime !== undefined) return
        anchorTime = session.pausedAt ?? performance.now()
        highlight()
        scheduleFallback()
      }
      utterance.onboundary = event => {
        if (!isCurrent() || session.pausedAt !== undefined || event.name === 'sentence') return
        const index = wordIndexAtBoundary(words, event.charIndex)
        if (index <= lastBoundary) return
        currentWord = lastBoundary = anchorWord = index
        anchorTime = performance.now()
        highlight()
        scheduleFallback()
      }
      utterance.onend = () => {
        if (!isCurrent()) return
        clearTimeout(session.timer)
        speakNext(sentenceIndex + 1)
      }
      utterance.onerror = () => {
        if (!isCurrent()) return
        fail()
      }
      setPlayback({ phase: session.pausedAt === undefined ? 'starting' : 'paused', sentenceIndex })
      session.engine.speak(utterance)
      return true
    }

    speakNext(startIndex)
  }

  const usesOnlineVoice = selectedVoice?.localService === false || active.current?.voice.localService === false
  return { voices, preferredVoice, selectedVoice, usesOnlineVoice, supported: Boolean(engine), playback, error, toggle, stop }
}
