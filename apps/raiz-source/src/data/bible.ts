export interface BibleVerse {
  number: number
  text: string
}

export interface BibleChapter {
  number: number
  verses: BibleVerse[]
}

export interface BibleBook {
  id: string
  name: string
  testament: 'antiguo' | 'nuevo'
  chapters: BibleChapter[]
}

export interface BibleCorpus {
  version: string
  language: string
  source: {
    release: string
    url: string
    copyright: string
  }
  books: BibleBook[]
}

function isBibleVerse(value: unknown): value is BibleVerse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'number' in value &&
    typeof value.number === 'number' &&
    'text' in value &&
    typeof value.text === 'string'
  )
}

function isBibleChapter(value: unknown): value is BibleChapter {
  return (
    typeof value === 'object' &&
    value !== null &&
    'number' in value &&
    typeof value.number === 'number' &&
    'verses' in value &&
    Array.isArray(value.verses) &&
    value.verses.every(isBibleVerse)
  )
}

function isBibleBook(value: unknown): value is BibleBook {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'testament' in value &&
    (value.testament === 'antiguo' || value.testament === 'nuevo') &&
    'chapters' in value &&
    Array.isArray(value.chapters) &&
    value.chapters.every(isBibleChapter)
  )
}

function isBibleCorpus(value: unknown): value is BibleCorpus {
  if (typeof value !== 'object' || value === null) return false
  if (
    !('version' in value) ||
    typeof value.version !== 'string' ||
    !('language' in value) ||
    typeof value.language !== 'string' ||
    !('source' in value) ||
    typeof value.source !== 'object' ||
    value.source === null ||
    !('release' in value.source) ||
    typeof value.source.release !== 'string' ||
    !('url' in value.source) ||
    typeof value.source.url !== 'string' ||
    !('copyright' in value.source) ||
    typeof value.source.copyright !== 'string' ||
    !('books' in value) ||
    !Array.isArray(value.books)
  ) {
    return false
  }
  return value.books.length === 66 && value.books.every(isBibleBook)
}

export async function loadBibleCorpus(): Promise<BibleCorpus> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/rvr1909.json`)
  if (!response.ok) {
    throw new Error(`No se pudo cargar la Biblia RVR1909 (HTTP ${response.status}).`)
  }

  const data: unknown = await response.json()
  if (!isBibleCorpus(data)) {
    throw new Error('El archivo de la Biblia RVR1909 no tiene el formato esperado.')
  }
  return data
}
