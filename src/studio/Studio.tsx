import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react'
import { presetSettings, type AccessibilitySettings, type PresetId, type ProfileId } from './accessibility'
import { downloadFile } from './download'
import { passageInputError, readPassageFile } from './passageInput'
import { SensoryControls, SpeechControls } from './ReaderControls'
import { Sentence, type WordSelection } from './Sentence'
import { analyzePassage, HARDEST_LOAD, loadLevel } from './reading'
import { createCustomPassage, saveWord, type ClarityLoomStoreV1, type Passage, type SavedWord } from './store'
import { createStudyPack } from './studyPack'
import { useSpeech } from './useSpeech'

type UpdateStore = (update: (previous: ClarityLoomStoreV1) => ClarityLoomStoreV1) => void
const MODES = ['X-Ray', 'Unfold All', 'Focus Tunnel'] as const
type Mode = typeof MODES[number]

function PassagePicker({ passages, activeId, onPick, onAdd }: {
  passages: Passage[]
  activeId: string
  onPick: (id: string) => void
  onAdd: (passage: Passage) => void
}) {
  const [pasting, setPasting] = useState(false)
  const [pasteError, setPasteError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const pasteButton = useRef<HTMLButtonElement>(null)
  const pasteText = useRef<HTMLTextAreaElement>(null)
  const fileReadId = useRef(0)
  const samples = passages.filter(passage => passage.isSample)
  const customs = passages.filter(passage => !passage.isSample)

  useEffect(() => () => { fileReadId.current += 1 }, [])

  function addPassage(title: string, text: string) {
    const bytes = crypto.getRandomValues(new Uint32Array(4))
    const id = `custom-${Array.from(bytes, value => value.toString(16).padStart(8, '0')).join('')}`
    const passage = createCustomPassage(id, title, text, new Date().toISOString())
    if (!passage) return
    fileReadId.current++
    setPasteError('')
    setUploadError('')
    setPasting(false)
    onAdd(passage)
  }

  function submitPaste(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = String(form.get('passage'))
    const error = passageInputError(text, 'paste')
    if (error) {
      setPasteError(error)
      pasteText.current?.focus()
      return
    }
    addPassage(String(form.get('title')), text)
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    const readId = ++fileReadId.current
    setUploadError('')
    const result = await readPassageFile(file)
    if (readId !== fileReadId.current) return
    if ('error' in result) setUploadError(result.error)
    else addPassage(result.title, result.text)
  }

  function renderPassages(list: Passage[]) {
    return (
      <ul className="passage-list">
        {list.map(({ id, title }) => (
          <li key={id}>
            <button type="button" className="passage-option" aria-current={id === activeId ? 'true' : undefined} onClick={() => {
              fileReadId.current++
              setPasteError('')
              setUploadError('')
              onPick(id)
            }}>{title}</button>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <aside className="passage-picker" aria-labelledby="passage-picker-title">
      <h2 id="passage-picker-title">Passages</h2>
      <h3>Sample passages</h3>
      {renderPassages(samples)}
      {customs.length > 0 && <><h3>Your passages</h3>{renderPassages(customs)}</>}
      <div className="input-actions">
        <button type="button" ref={pasteButton} className="button" aria-expanded={pasting} aria-controls="paste-passage" onClick={() => {
          fileReadId.current++
          setPasteError('')
          setUploadError('')
          setPasting(!pasting)
        }}>Paste your own</button>
        <button type="button" className="button" aria-describedby="upload-passage-error" onClick={() => fileInput.current?.click()}>Upload .txt or .md</button>
        <input type="file" accept=".txt,.md" ref={fileInput} hidden onChange={upload} />
      </div>
      <p id="upload-passage-error" className="form-error" role="alert">{uploadError}</p>
      <div id="paste-passage" hidden={!pasting}>
        {pasting && (
          <form className="paste-form" onSubmit={submitPaste} noValidate>
            <label htmlFor="paste-title">Title (optional)</label>
            <input id="paste-title" name="title" placeholder="Pasted passage" />
            <label htmlFor="paste-text">Passage text</label>
            <textarea id="paste-text" name="passage" rows={6} required ref={pasteText}
              aria-invalid={pasteError ? true : undefined} aria-describedby="paste-passage-error"
              onChange={() => setPasteError('')} />
            <p id="paste-passage-error" className="form-error" role="alert">{pasteError}</p>
            <div className="paste-actions">
              <button type="submit" className="button button-primary">Analyze passage</button>
              <button type="button" className="button" onClick={() => {
                setPasting(false)
                setPasteError('')
                pasteButton.current?.focus()
              }}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </aside>
  )
}

function PassageReader({ passage, analysis, wordBank, settings, profile, sourceIndex, unfoldHintDismissed, updateStore }: {
  passage: Passage
  analysis: ReturnType<typeof analyzePassage>
  wordBank: SavedWord[]
  settings: AccessibilitySettings
  profile: ProfileId
  sourceIndex?: number
  unfoldHintDismissed: boolean
  updateStore: UpdateStore
}) {
  const { sentences, averageLoad, hardestCount, readSeconds } = analysis
  const [unfoldAll, setUnfoldAll] = useState(false)
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(() => new Set(sourceIndex === undefined ? [] : [sourceIndex]))
  const [word, setWord] = useState<{ sentence: number; selection: WordSelection }>()
  const canvas = useRef<HTMLElement>(null)
  const sentenceList = useRef<HTMLOListElement>(null)
  const xrayButton = useRef<HTMLButtonElement>(null)
  const mode = settings.focusTunnel ? 'Focus Tunnel' : unfoldAll ? 'Unfold All' : 'X-Ray'
  const focusIndex = Math.max(0, Math.min(passage.lastReadSentenceIdx, sentences.length - 1))
  const savedWords = useMemo(() => new Set(wordBank.map(entry => entry.word)), [wordBank])
  const speechSentences = useMemo(() => sentences.map(({ sentence }) => sentence), [sentences])
  const speech = useSpeech(speechSentences, settings)
  const spokenSentence = speech.playback.sentenceIndex
  const focusTunnel = mode === 'Focus Tunnel'
  const canRead = focusTunnel ? Boolean(sentences[focusIndex]?.breakdown.length.wordCount) :
    sentences.some((sentence, index) => index >= focusIndex && sentence.breakdown.length.wordCount > 0)

  useEffect(() => {
    if (sourceIndex !== undefined) canvas.current?.querySelector<HTMLButtonElement>('[data-source="true"] .sentence-toggle')?.focus()
  }, [sourceIndex])

  useEffect(() => {
    if (spokenSentence === undefined || focusTunnel) return
    canvas.current?.querySelector(`[data-sentence-index="${spokenSentence}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [spokenSentence, focusTunnel])

  function updateSettings(changes: Partial<AccessibilitySettings>) {
    if (changes.focusTunnel !== undefined || changes.ttsRate !== undefined ||
      changes.ttsPitch !== undefined || changes.ttsVoiceURI !== undefined) speech.stop()
    updateStore(previous => ({ ...previous, accessibility: { ...previous.accessibility, ...changes } }))
  }

  function choosePreset(id: PresetId) {
    speech.stop()
    setUnfoldAll(false)
    setWord(undefined)
    updateStore(previous => ({
      ...previous,
      activeProfileId: id,
      accessibility: presetSettings(id, previous.accessibility),
    }))
  }

  function updateProgress(nextIndex: number, unfolded = 0) {
    updateStore(previous => ({
      ...previous,
      passages: previous.passages.map(entry => entry.id === passage.id ? { ...entry, lastReadSentenceIdx: nextIndex } : entry),
      stats: { ...previous.stats, sentencesUnfolded: previous.stats.sentencesUnfolded + unfolded },
    }))
  }

  function changeMode(next: Mode) {
    if (next === mode) return
    updateSettings({ focusTunnel: next === 'Focus Tunnel' })
    setUnfoldAll(next === 'Unfold All')
    setWord(undefined)
    if (next === 'Unfold All') {
      setExpanded(new Set(sentences.map((_, index) => index)))
      updateProgress(focusIndex, sentences.length - expanded.size)
    } else if (next === 'X-Ray') {
      setExpanded(new Set())
    }
  }

  function toggleSentence(index: number) {
    const next = new Set(expanded)
    if (next.delete(index)) {
      setExpanded(next)
      return
    }
    if (index !== focusIndex) speech.stop()
    next.add(index)
    setExpanded(next)
    updateProgress(index, 1)
  }

  function moveFocus(offset: number, restoreFocus = false) {
    const next = focusIndex + offset
    if (next < 0 || next >= sentences.length) return
    if (restoreFocus) sentenceList.current?.focus({ preventScroll: true })
    speech.stop()
    setWord(undefined)
    updateProgress(next)
  }

  function toggleSpeech() {
    if (speech.playback.phase !== 'idle' || (speech.supported && canRead && speech.selectedVoice)) {
      speech.toggle(focusIndex, focusTunnel)
    }
  }

  function focusKeys(event: KeyboardEvent<HTMLElement>) {
    const target = event.target
    const unfoldKey = event.key.toLowerCase() === 'u'
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || (event.shiftKey && !unfoldKey) ||
      event.nativeEvent.isComposing || !(target instanceof HTMLElement) || target.closest('input, textarea, select, [contenteditable]')) return
    if (event.key === 'Escape' && word) {
      canvas.current?.querySelector<HTMLButtonElement>('.word-token[aria-expanded="true"]')?.focus()
      setWord(undefined)
      return
    }
    if (!focusTunnel) {
      const sentence = target.closest<HTMLElement>('.sentence[data-open="true"]')
      if (event.key === 'Escape' && sentence) {
        sentence.querySelector<HTMLButtonElement>('.sentence-toggle')?.focus()
        toggleSentence(Number(sentence.dataset.sentenceIndex))
      }
      return
    }
    const activeModeButton = Boolean(target.closest('.mode-switcher [aria-pressed="true"]'))
    const ownsReadingKeys = activeModeButton || target === sentenceList.current || Boolean(target.closest('.sentence, .focus-controls'))
    if (event.key === 'Escape') {
      changeMode('X-Ray')
      xrayButton.current?.focus()
      return
    }
    if (!ownsReadingKeys) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      moveFocus(event.key === 'ArrowRight' ? 1 : -1, Boolean(target.closest('.sentence')))
    } else if (event.key === ' ' && (target === sentenceList.current || activeModeButton)) {
      event.preventDefault()
      if (!event.repeat) toggleSpeech()
    } else if (settings.characterShortcuts && unfoldKey && sentences.length > 0) {
      event.preventDefault()
      if (!event.repeat && !expanded.has(focusIndex)) toggleSentence(focusIndex)
    }
  }

  const visible = focusTunnel ? sentences.slice(focusIndex, focusIndex + 1) : sentences
  const readTime = readSeconds < 60 ? `${readSeconds} sec` : `${Math.ceil(readSeconds / 60)} min`
  const typography = {
    '--reading-size': `${settings.fontSizePx}px`,
    '--reading-leading': settings.lineHeight,
    '--reading-letters': `${settings.letterSpacingEm}em`,
    '--reading-words': `${settings.wordSpacingEm}em`,
  } as CSSProperties

  return (
    <section className="reading-canvas" aria-labelledby="passage-title" ref={canvas}
      onKeyDown={focusKeys} style={typography}
      data-theme={settings.theme} data-font={settings.fontFamily}>
      <div className="passage-heading">
        <p className="subject">{passage.subject === 'Custom' ? 'Your passage' : passage.subject}</p>
        <h2 id="passage-title" tabIndex={-1}>{passage.title}</h2>
        <dl className="passage-summary">
          <div><dt>Cognitive load</dt><dd><span className="summary-load" data-load={loadLevel(averageLoad)}>{averageLoad}</span><span className="summary-unit"> / 100</span></dd></div>
          <div><dt>Est. reading time</dt><dd>{readTime}</dd></div>
          <div><dt>Hardest sentences</dt><dd>{hardestCount} <span className="summary-unit">at {HARDEST_LOAD}+</span></dd></div>
        </dl>
      </div>
      <SensoryControls profile={profile} settings={settings} onPreset={choosePreset} onChange={updateSettings} />
      <div className="reader-toolbar">
        <div className="mode-switcher" role="group" aria-label="Reading mode">
          {MODES.map(option => <button type="button" key={option} ref={option === 'X-Ray' ? xrayButton : undefined}
            aria-pressed={mode === option} onClick={() => changeMode(option)}>{option}</button>)}
        </div>
        <div className="load-legend" role="group" aria-label="Cognitive load legend">
          <span data-load="low">Low</span><span data-load="moderate">Moderate</span><span data-load="high">High</span>
        </div>
      </div>
      <SpeechControls speech={speech} settings={settings} onToggle={toggleSpeech} onChange={updateSettings} canRead={canRead} />
      {!unfoldHintDismissed && (
        <div className="reader-hint">
          <p>Click a sentence’s Unfold button to see how its clauses fit together.</p>
          <button type="button" className="button" aria-label="Dismiss the unfold hint" onClick={() => {
            sentenceList.current?.querySelector<HTMLButtonElement>('.sentence-toggle')?.focus()
            updateStore(previous => ({ ...previous, unfoldHintDismissed: true }))
          }}>Dismiss</button>
        </div>
      )}
      {focusTunnel && sentences.length > 0 && (
        <div className="focus-controls" role="group" aria-label="Focus Tunnel navigation">
          <button type="button" className="button" aria-disabled={focusIndex === 0} onClick={() => moveFocus(-1)}>← Previous</button>
          <span role="status">{focusIndex + 1} of {sentences.length}</span>
          <button type="button" className="button" aria-disabled={focusIndex === sentences.length - 1} onClick={() => moveFocus(1)}>Next →</button>
        </div>
      )}
      <ol className="sentence-list" start={focusTunnel ? focusIndex + 1 : 1} role="list" ref={sentenceList}
        tabIndex={focusTunnel ? 0 : undefined} aria-label={focusTunnel ? 'Focused sentence' : undefined}>
        {visible.map((sentence, position) => {
          const index = focusTunnel ? focusIndex : position
          return (
            <Sentence
              key={index}
              {...sentence}
              index={index}
              expanded={expanded.has(index)}
              source={index === sourceIndex}
              syllableDots={settings.syllableDots}
              ruler={settings.readingRuler && index === (spokenSentence ?? focusIndex)}
              spokenWordStart={index === spokenSentence ? speech.playback.wordStart : undefined}
              onToggle={() => toggleSentence(index)}
              selectedWord={word?.sentence === index ? word.selection : undefined}
              onSelectWord={selection => setWord(selection ? { sentence: index, selection } : undefined)}
              savedWords={savedWords}
              onSaveWord={details => {
                const entry = { ...details, sourcePassageId: passage.id, sourceSentenceIndex: index, savedAt: new Date().toISOString() }
                updateStore(previous => saveWord(previous, entry))
              }}
            />
          )
        })}
      </ol>
      <button type="button" className="button study-pack" onClick={() => {
        downloadFile('clarityloom-study-pack.md', createStudyPack(passage, wordBank), 'text/markdown;charset=utf-8')
      }}>Export Study Pack</button>
    </section>
  )
}

export function Studio({ store, sourceIndex, updateStore }: {
  store: ClarityLoomStoreV1
  sourceIndex?: number
  updateStore: UpdateStore
}) {
  const passage = store.passages.find(entry => entry.id === store.activePassageId) ?? store.passages[0]
  const analysis = useMemo(() => analyzePassage(passage.rawText), [passage.rawText])
  const focusNewPassage = useRef(false)

  function addPassage(next: Passage) {
    focusNewPassage.current = true
    updateStore(previous => ({ ...previous, activePassageId: next.id, passages: [...previous.passages, next] }))
  }

  return (
    <>
      <div className="studio-heading">
        <h1 tabIndex={-1}>Reading Studio</h1>
        <p>See where a passage gets dense and unfold it one clause at a time.</p>
      </div>
      <p className="sr-only" role="status">{passage.title}. Cognitive load {analysis.averageLoad} out of 100.</p>
      <div className="studio-layout">
        <PassagePicker passages={store.passages} activeId={passage.id} onAdd={addPassage} onPick={id => {
          updateStore(previous => ({ ...previous, activePassageId: id }))
        }} />
        <div ref={element => {
          if (element && focusNewPassage.current) {
            focusNewPassage.current = false
            element.querySelector<HTMLHeadingElement>('#passage-title')?.focus()
          }
        }} className="reader-column">
          <PassageReader key={passage.id} passage={passage} analysis={analysis} wordBank={store.wordBank}
            settings={store.accessibility} profile={store.activeProfileId} sourceIndex={sourceIndex}
            unfoldHintDismissed={store.unfoldHintDismissed} updateStore={updateStore} />
        </div>
      </div>
    </>
  )
}
