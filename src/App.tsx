import { useEffect, useRef, useState } from 'react'
import { ActiveCheck } from './studio/ActiveCheck'
import { recordCheckAttempt, type CheckAnswers } from './studio/checks'
import { Library } from './studio/Library'
import { Studio } from './studio/Studio'
import { loadStore, saveStore, type ClarityLoomStoreV1 } from './studio/store'

const VIEWS = ['Studio', 'Active Check', 'Library & Progress'] as const

export function App() {
  const [view, setView] = useState<typeof VIEWS[number]>('Studio')
  const [store, setStore] = useState(loadStore)
  const [storageAvailable, setStorageAvailable] = useState(true)
  const [answers, setAnswers] = useState<ReadonlyMap<string, CheckAnswers>>(() => new Map())
  const [source, setSource] = useState<{ passageId: string; sentenceIndex: number }>()
  const shortcuts = useRef<HTMLDialogElement>(null)
  const shortcutReturnFocus = useRef<HTMLElement>(null)
  const shortcutClose = useRef<HTMLButtonElement>(null)
  const shortcutToggle = useRef<HTMLInputElement>(null)
  const main = useRef<HTMLElement>(null)
  const focusHeading = useRef(false)
  const passage = store.passages.find(entry => entry.id === store.activePassageId) ?? store.passages[0]
  const characterShortcuts = store.accessibility.characterShortcuts

  function navigate(next: typeof VIEWS[number]) {
    if (next === view) return
    focusHeading.current = true
    setSource(undefined)
    setView(next)
  }

  function openPassage(id: string, sentenceIndex?: number) {
    focusHeading.current = sentenceIndex === undefined
    setSource(sentenceIndex === undefined ? undefined : { passageId: id, sentenceIndex })
    setStore(previous => ({
      ...previous,
      activePassageId: id,
      ...(sentenceIndex !== undefined && {
        passages: previous.passages.map(entry => entry.id === id ? { ...entry, lastReadSentenceIdx: sentenceIndex } : entry),
        stats: { ...previous.stats, sentencesUnfolded: previous.stats.sentencesUnfolded + 1 },
      }),
    }))
    setView('Studio')
  }

  function replaceStore(next: ClarityLoomStoreV1) {
    setAnswers(new Map())
    setSource(undefined)
    setStore(next)
  }

  useEffect(() => setStorageAvailable(saveStore(store)), [store])

  useEffect(() => {
    if (!focusHeading.current) return
    focusHeading.current = false
    main.current?.querySelector('h1')?.focus()
  }, [view])

  function openShortcuts() {
    const dialog = shortcuts.current
    if (!dialog || dialog.open) return
    shortcutReturnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    shortcutClose.current?.focus()
  }

  useEffect(() => {
    function showShortcuts(event: KeyboardEvent) {
      const target = event.target
      if (!characterShortcuts || event.defaultPrevented || event.isComposing || event.repeat ||
        event.key !== '?' || event.altKey || event.ctrlKey || event.metaKey ||
        (target instanceof HTMLElement && (target.matches('input, textarea, select') || target.isContentEditable))) return
      event.preventDefault()
      openShortcuts()
    }

    window.addEventListener('keydown', showShortcuts)
    return () => window.removeEventListener('keydown', showShortcuts)
  }, [characterShortcuts])

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={event => {
        event.preventDefault()
        main.current?.focus({ preventScroll: true })
        main.current?.scrollIntoView?.({ block: 'start' })
      }}>Skip to content</a>
      <header className="site-header">
        <div className="site-bar">
          <button type="button" className="wordmark" onClick={() => navigate('Studio')}>
            <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
            ClarityLoom
          </button>
          <nav className="site-nav" aria-label="Main views">
            {VIEWS.map(option => (
              <button type="button" key={option} aria-current={view === option ? 'page' : undefined} onClick={() => navigate(option)}>{option}</button>
            ))}
          </nav>
          <button type="button" className="shortcut-trigger" aria-label="Keyboard shortcuts" aria-haspopup="dialog" onClick={openShortcuts}>?</button>
        </div>
      </header>
      <main id="main-content" ref={main} className="page-shell" tabIndex={-1} data-reduced-motion={store.accessibility.reducedMotion}>
        {!storageAvailable && <p className="storage-notice" role="status">Browser storage is unavailable or full. Your changes are available until you close or reload this page.</p>}
        {view === 'Studio' && <Studio store={store} updateStore={setStore} sourceIndex={source?.passageId === passage.id ? source.sentenceIndex : undefined} />}
        {view === 'Active Check' && (
          <ActiveCheck passage={passage} answers={answers.get(passage.id) ?? []}
            onAnswersChange={(next, completed) => {
              setAnswers(previous => new Map(previous).set(passage.id, next))
              if (completed) setStore(previous => recordCheckAttempt(previous, passage.id, completed))
            }}
            onSource={index => openPassage(passage.id, index)} />
        )}
        {view === 'Library & Progress' && <Library store={store} onOpen={openPassage} onReplace={replaceStore} />}
      </main>
      <footer className="site-footer">Reading analysis and progress stay in this browser.</footer>
      <dialog ref={shortcuts} className="shortcuts-dialog" aria-labelledby="shortcuts-title" onClose={() => {
        const previous = shortcutReturnFocus.current
        if (previous?.isConnected && previous !== document.body) previous.focus()
        else document.querySelector<HTMLButtonElement>('.shortcut-trigger')?.focus()
      }} onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          shortcuts.current?.close()
          return
        }
        if (event.key !== 'Tab') return
        const first = shortcutToggle.current
        const last = shortcutClose.current
        if (event.shiftKey && event.target === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && event.target === last) {
          event.preventDefault()
          first?.focus()
        }
      }}>
        <h2 id="shortcuts-title">Keyboard shortcuts</h2>
        <dl>
          <div><dt><kbd>Tab</kbd></dt><dd>Move between controls and into each sentence’s words.</dd></div>
          <div><dt><kbd>Enter</kbd> or <kbd>Space</kbd></dt><dd>Unfold a sentence, open a branch, or inspect a focused word.</dd></div>
          <div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Move between focused words, or between sentences in Focus Tunnel.</dd></div>
          <div><dt><kbd>Home</kbd> <kbd>End</kbd></dt><dd>While on a word, move to the first or last word in its sentence.</dd></div>
          <div><dt><kbd>Space</kbd></dt><dd>Play or pause read aloud when the Focus Tunnel canvas or its mode button has focus.</dd></div>
          <div><dt><kbd>U</kbd></dt><dd>Unfold the current sentence in Focus Tunnel.</dd></div>
          <div><dt><kbd>Esc</kbd></dt><dd>Close word details, fold a sentence, exit Focus Tunnel, or close this dialog.</dd></div>
          <div><dt><kbd>?</kbd></dt><dd>Open this dialog.</dd></div>
        </dl>
        <label className="shortcut-option">
          <input type="checkbox" ref={shortcutToggle} checked={characterShortcuts} onChange={event => {
            const checked = event.currentTarget.checked
            setStore(previous => ({ ...previous, accessibility: { ...previous.accessibility, characterShortcuts: checked } }))
          }} /> Enable single-character shortcuts (<kbd>?</kbd> and <kbd>U</kbd>)
        </label>
        <button ref={shortcutClose} type="button" className="button button-primary" onClick={() => shortcuts.current?.close()}>Close</button>
      </dialog>
    </>
  )
}
