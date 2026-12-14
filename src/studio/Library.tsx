import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { splitSentences } from '../nlp'
import { defaultStore, exportStore, importStore, type ClarityLoomStoreV1 } from './store'

export function Library({ store, onOpen, onReplace }: {
  store: ClarityLoomStoreV1
  onOpen: (id: string) => void
  onReplace: (next: ClarityLoomStoreV1) => void
}) {
  const importInput = useRef<HTMLInputElement>(null)
  const readVersion = useRef(0)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const sources = new Map(store.passages.map(passage => [passage.id, passage]))
  const sourceSentences = new Map<string, string[]>()
  const completed = store.passages.filter(passage => passage.checkAttempts > 0)
  const avgLoad = completed.length
    ? Math.round(completed.reduce((sum, passage) => sum + passage.avgCognitiveLoad, 0) / completed.length)
    : undefined

  useEffect(() => () => { readVersion.current += 1 }, [])

  function downloadBackup() {
    const blob = new Blob([exportStore(store)], { type: 'application/json' })
    const href = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = href
    link.download = 'clarityloom-backup.json'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }

  async function restoreBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    const version = ++readVersion.current
    setError('')
    setStatus('')
    try {
      const content = await file.text()
      if (version !== readVersion.current) return
      const next = importStore(content)
      if (!window.confirm('Replace your current passages, Word Bank, progress, and settings with this backup?')) return
      onReplace(next)
      setStatus('Backup imported.')
    } catch {
      if (version === readVersion.current) setError('Could not import this file. Choose a ClarityLoom version 1 JSON backup.')
    }
  }

  function resetData() {
    if (!window.confirm('Reset local data? This removes custom passages, saved words, progress, and reading settings.')) return
    readVersion.current += 1
    onReplace(defaultStore())
    setError('')
    setStatus('Local data reset.')
  }

  return (
    <section className="study-view" aria-labelledby="library-heading">
      <div className="studio-heading library-heading">
        <h1 id="library-heading" tabIndex={-1}>Library &amp; Progress</h1>
        <span className="privacy-badge">100% Local in Your Browser</span>
      </div>
      <dl className="progress-stats">
        <div><dt>Passages completed</dt><dd>{store.stats.passagesCompleted}</dd></div>
        <div><dt>Sentences unfolded</dt><dd>{store.stats.sentencesUnfolded}</dd></div>
        <div><dt>Checks passed</dt><dd>{store.stats.checksPassed}</dd></div>
        <div><dt>Average completed load</dt><dd>{avgLoad === undefined ? '—' : `${avgLoad}/100`}</dd></div>
      </dl>
      <section className="study-panel" aria-labelledby="saved-passages-heading">
        <h2 id="saved-passages-heading">Saved passages</h2>
        <ul className="library-list" role="list">
          {store.passages.map(passage => (
            <li key={passage.id} className="library-passage">
              <div>
                <h3>{passage.title}</h3>
                <p>Load {passage.avgCognitiveLoad}/100 · {passage.checkBestScore === null
                  ? 'No checks completed'
                  : `Check mastery ${passage.checkBestScore}%`} · {passage.checkAttempts} {passage.checkAttempts === 1 ? 'attempt' : 'attempts'}</p>
              </div>
              <button type="button" className="button" aria-label={`Open ${passage.title} in Studio`} onClick={() => onOpen(passage.id)}>Open in Studio</button>
            </li>
          ))}
        </ul>
      </section>
      <section className="study-panel" aria-labelledby="word-bank-heading">
        <h2 id="word-bank-heading">Word Bank</h2>
        {store.wordBank.length ? (
          <ul className="library-list" role="list">
            {store.wordBank.map(({ word, syllables, morphemes, sourcePassageId, sourceSentenceIndex }) => {
              const passage = sources.get(sourcePassageId)
              if (passage && sourceSentenceIndex !== undefined && !sourceSentences.has(sourcePassageId)) {
                sourceSentences.set(sourcePassageId, splitSentences(passage.rawText))
              }
              const source = sourceSentenceIndex === undefined ? undefined : sourceSentences.get(sourcePassageId)?.[sourceSentenceIndex]
              return (
                <li key={word} className="library-word">
                  <h3>{word}</h3>
                  <dl>
                    <dt>Syllables</dt><dd>{syllables || 'Unavailable'}</dd>
                    <dt>Roots and affixes</dt><dd>{morphemes.length ? morphemes.map(({ part, meaning, origin }) =>
                      `${part} ${meaning} (${origin})`).join(' · ') : 'No glossary matches'}</dd>
                    <dt>Source</dt><dd>{passage?.title ?? 'Passage unavailable'}</dd>
                  </dl>
                  {source && <blockquote className="check-excerpt">{source}</blockquote>}
                </li>
              )
            })}
          </ul>
        ) : <p className="empty-library">Select a word in Studio and save it to build your Word Bank.</p>}
      </section>
      <section className="study-panel" aria-labelledby="backup-heading">
        <h2 id="backup-heading">Local data</h2>
        <div className="library-actions">
          <button type="button" className="button" onClick={downloadBackup}>Export JSON</button>
          <button type="button" className="button" onClick={() => importInput.current?.click()}>Import JSON</button>
          <input ref={importInput} type="file" accept=".json,application/json" hidden onChange={restoreBackup} />
          <button type="button" className="button reset-data" onClick={resetData}>Reset data</button>
        </div>
        <p role="status">{status}</p>
        {error && <p className="form-error" role="alert">{error}</p>}
      </section>
    </section>
  )
}
