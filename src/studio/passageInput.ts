export const PASSAGE_LIMIT = 20_000
export const PASSAGE_FILE_LIMIT = 80_000
export const PASSAGE_LIMIT_MESSAGE = 'Passages can be up to 20,000 characters. Split longer text into smaller passages.'

export function passageInputError(text: string, source: 'paste' | 'file'): string | undefined {
  if (text.length > PASSAGE_LIMIT) return PASSAGE_LIMIT_MESSAGE
  if (!text.trim()) return source === 'paste' ? 'Enter some passage text to analyze.' : 'This file is empty. Choose a file with passage text.'
}

export async function readPassageFile(file: File): Promise<{ title: string; text: string } | { error: string }> {
  const extension = /\.(?:txt|md)$/iu
  const textType = /^(?:text\/|application\/(?:octet-stream|(?:x-)?markdown)$)/iu
  if (!extension.test(file.name) || (file.type && !textType.test(file.type))) {
    return { error: 'Choose a .txt or .md file.' }
  }
  if (file.size > PASSAGE_FILE_LIMIT) {
    return { error: 'Passage files can be up to 80,000 bytes. Split larger files into smaller passages.' }
  }
  try {
    const text = await file.text()
    if (text.includes('\0')) return { error: 'Choose a .txt or .md file saved as UTF-8 text.' }
    const error = passageInputError(text, 'file')
    if (error) return { error }
    return { title: file.name.replace(extension, '') || file.name, text }
  } catch {
    return { error: 'This file could not be read. Try selecting it again.' }
  }
}
