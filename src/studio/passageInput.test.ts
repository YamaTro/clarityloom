import { describe, expect, it, vi } from 'vitest'
import { PASSAGE_FILE_LIMIT, PASSAGE_LIMIT, passageInputError, readPassageFile } from './passageInput'

describe('passage input limits', () => {
  it.each(['', ' \r\n\t'])('rejects blank pasted text %j', text => {
    expect(passageInputError(text, 'paste')).toBe('Enter some passage text to analyze.')
  })

  it('accepts 20,000 characters and rejects longer pasted passages', () => {
    const text = 'a'.repeat(PASSAGE_LIMIT)
    expect(passageInputError(text, 'paste')).toBeUndefined()
    expect(passageInputError(`${text}b`, 'paste')).toMatch(/20,000 characters/u)
  })

  it.each(['', ' \n\t'])('rejects an empty or whitespace-only file %j', async text => {
    await expect(readPassageFile(new File([text], 'blank.txt'))).resolves.toEqual({
      error: 'This file is empty. Choose a file with passage text.',
    })
  })

  it('rejects the wrong file type before reading', async () => {
    const file = new File(['Text'], 'notes.pdf')
    const read = vi.spyOn(file, 'text')
    await expect(readPassageFile(file)).resolves.toMatchObject({ error: 'Choose a .txt or .md file.' })
    expect(read).not.toHaveBeenCalled()
  })

  it('rejects a known non-text file type despite a text extension', async () => {
    const file = new File(['%PDF'], 'notes.txt', { type: 'application/pdf' })
    await expect(readPassageFile(file)).resolves.toMatchObject({ error: 'Choose a .txt or .md file.' })
  })

  it('rejects an oversized upload before reading it', async () => {
    const file = new File(['x'.repeat(PASSAGE_FILE_LIMIT + 1)], 'large.txt')
    const read = vi.spyOn(file, 'text')
    await expect(readPassageFile(file)).resolves.toMatchObject({ error: expect.stringContaining('80,000 bytes') })
    expect(read).not.toHaveBeenCalled()
  })

  it('enforces the same text limit after decoding an upload', async () => {
    const file = new File(['é'.repeat(PASSAGE_LIMIT + 1)], 'large.txt')
    await expect(readPassageFile(file)).resolves.toMatchObject({ error: expect.stringContaining('20,000 characters') })
  })

  it('accepts local Markdown as plain text and preserves Unicode', async () => {
    const text = '# Notes\n観察した。🌱'
    await expect(readPassageFile(new File([text], 'Notes.MD'))).resolves.toEqual({ title: 'Notes', text })
  })

  it('rejects likely binary text files and reports read failures', async () => {
    await expect(readPassageFile(new File(['x\0y'], 'notes.txt'))).resolves.toMatchObject({ error: expect.stringContaining('UTF-8') })
    const file = new File(['Text'], 'notes.txt')
    vi.spyOn(file, 'text').mockRejectedValue(new Error('Read failed'))
    await expect(readPassageFile(file)).resolves.toMatchObject({ error: expect.stringContaining('could not be read') })
  })
})
