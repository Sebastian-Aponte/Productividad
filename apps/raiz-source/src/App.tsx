import { useEffect, useState } from 'react'
import { loadBibleCorpus, type BibleBook, type BibleCorpus } from './data/bible'
import { psalmOneGuide } from './data/study'
import './App.css'

type Screen = 'home' | 'study' | 'journal'
type NoteKey = 'observation' | 'context' | 'interpretation' | 'application'
type StudyFieldKey = NoteKey | 'literaryContext' | 'structure' | 'wordStudy' | 'crossRefs' | 'synthesis' | 'sources' | 'translation' | 'method' | 'areaId' | 'projectId' | 'status' | 'tags' | 'relatedNoteIds' | 'templateId'
type StudyNotes = Record<NoteKey, string> & {
  literaryContext: string
  structure: string
  wordStudy: string
  crossRefs: string
  synthesis: string
  sources: string
  translation: string
  method: string
  areaId: string
  projectId: string
  status: string
  tags: string[]
  relatedNoteIds: string[]
  templateId: string
}
type NotesByPassage = Record<string, StudyNotes>
type StorageStatus = 'ready' | 'error'

const STORAGE_KEY = 'raiz-study-notes-v1'
const STUDY_MIGRATION_KEY = 'raiz-cota-migration-v1'
const DEFAULT_BOOK_ID = 'salmos'
const DEFAULT_CHAPTER = 1
const EMPTY_NOTES: StudyNotes = {
  observation: '',
  context: '',
  interpretation: '',
  application: '',
  literaryContext: '',
  structure: '',
  wordStudy: '',
  crossRefs: '',
  synthesis: '',
  sources: '',
  translation: 'RVR1909',
  method: 'inductive',
  areaId: 'fe',
  projectId: '',
  status: 'active',
  tags: ['fe', 'estudio-biblico'],
  relatedNoteIds: [],
  templateId: 'pasaje',
}

type CotaStudy = {
  id: string
  title?: string
  book?: string
  bookId?: string
  chapter?: number
  passage?: string
  translation?: string
  method?: string
  context?: string
  literaryContext?: string
  observations?: string
  structure?: string
  wordStudy?: string
  interpretation?: string
  crossRefs?: string
  synthesis?: string
  application?: string
  sources?: string
  areaId?: string
  projectId?: string
  status?: string
  tags?: string[]
  relatedNoteIds?: string[]
  templateId?: string
  sourceApp?: string
  [key: string]: unknown
}

type CotaNote = { id: string; title: string }
type CotaProject = { id: string; name: string }
type CotaStudyTemplate = { id: string; label: string; observations: string; wordStudy: string; interpretation: string }

type CotaCoreApi = {
  studyTemplates: CotaStudyTemplate[]
  areas: { id: string; label: string }[]
  getStudies: () => CotaStudy[]
  getNotes: () => CotaNote[]
  getProjects: () => CotaProject[]
  saveStudy: (study: CotaStudy) => CotaStudy
}

declare global {
  interface Window {
    CotaCore?: CotaCoreApi
  }
}

const notePrompts: { key: NoteKey; title: string; prompt: string }[] = [
  {
    key: 'observation',
    title: '1. Observación',
    prompt: '¿Qué palabras, repeticiones, contrastes o imágenes notas en el pasaje?',
  },
  {
    key: 'context',
    title: '2. Contexto',
    prompt: '¿Qué aporta el género, el pasaje completo y su lugar en el libro?',
  },
  {
    key: 'interpretation',
    title: '3. Interpretación',
    prompt: '¿Qué habría comunicado este texto a sus primeros lectores? ¿Qué dudas quedan?',
  },
  {
    key: 'application',
    title: '4. Aplicación',
    prompt: 'A la luz de esa lectura, ¿qué respuesta concreta y realista quieres considerar?',
  },
]

function normalizeStudyNotes(value: unknown): StudyNotes | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  const requiredKeys: NoteKey[] = ['observation', 'context', 'interpretation', 'application']
  if (!requiredKeys.every((key) => typeof record[key] === 'string')) return null
  return {
    observation: record.observation as string,
    context: record.context as string,
    interpretation: record.interpretation as string,
    application: record.application as string,
    literaryContext: typeof record.literaryContext === 'string' ? record.literaryContext : '',
    structure: typeof record.structure === 'string' ? record.structure : '',
    wordStudy: typeof record.wordStudy === 'string' ? record.wordStudy : '',
    crossRefs: typeof record.crossRefs === 'string' ? record.crossRefs : '',
    synthesis: typeof record.synthesis === 'string' ? record.synthesis : '',
    sources: typeof record.sources === 'string' ? record.sources : '',
    translation: typeof record.translation === 'string' ? record.translation : 'RVR1909',
    method: typeof record.method === 'string' ? record.method : 'inductive',
    areaId: typeof record.areaId === 'string' ? record.areaId : 'fe',
    projectId: typeof record.projectId === 'string' ? record.projectId : '',
    status: typeof record.status === 'string' ? record.status : 'active',
    tags: Array.isArray(record.tags) ? record.tags.filter((tag): tag is string => typeof tag === 'string') : ['fe', 'estudio-biblico'],
    relatedNoteIds: Array.isArray(record.relatedNoteIds) ? record.relatedNoteIds.filter((id): id is string => typeof id === 'string') : [],
    templateId: typeof record.templateId === 'string' ? record.templateId : 'pasaje',
  }
}

function isNotesByPassage(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  return Object.values(value).every((study) => normalizeStudyNotes(study) !== null)
}

function readStoredNotes(): { notes: NotesByPassage; status: StorageStatus; error: string } {
  try {
    const savedNotes = window.localStorage.getItem(STORAGE_KEY)
    const notes: NotesByPassage = {}
    if (savedNotes) {
      const parsedNotes: unknown = JSON.parse(savedNotes)
      const singleStudy = normalizeStudyNotes(parsedNotes)
      if (singleStudy) {
        notes[`${DEFAULT_BOOK_ID}:${DEFAULT_CHAPTER}`] = singleStudy
      } else if (isNotesByPassage(parsedNotes)) {
        Object.entries(parsedNotes).forEach(([key, value]) => {
          const studyNotes = normalizeStudyNotes(value)
          if (!studyNotes) throw new Error('El formato de una nota guardada no es válido.')
          notes[key] = studyNotes
        })
      } else {
        throw new Error('El formato de las notas guardadas no es válido.')
      }
    }

    window.CotaCore?.getStudies().forEach((study) => {
      if (!study.bookId || !Number.isInteger(study.chapter) || Number(study.chapter) < 1) return
      const key = `${study.bookId}:${study.chapter}`
      const sharedNotes = normalizeStudyNotes({
        observation: study.observations || '',
        context: study.context || '',
        interpretation: study.interpretation || '',
        application: study.application || '',
        literaryContext: study.literaryContext || '',
        structure: study.structure || '',
        wordStudy: study.wordStudy || '',
        crossRefs: study.crossRefs || '',
        synthesis: study.synthesis || '',
        sources: study.sources || '',
        translation: study.translation || 'RVR1909',
        method: study.method || 'inductive',
        areaId: study.areaId || 'fe',
        projectId: study.projectId || '',
        status: study.status || 'active',
        tags: study.tags || ['fe', 'estudio-biblico'],
        relatedNoteIds: study.relatedNoteIds || [],
        templateId: study.templateId || 'pasaje',
      })
      if (sharedNotes) notes[key] = sharedNotes
    })
    return { notes, status: 'ready', error: '' }
  } catch (error) {
    console.error('No se pudieron cargar las notas de estudio.', error)
    return {
      notes: {},
      status: 'error',
      error: 'No se pudieron cargar tus notas guardadas en este dispositivo.',
    }
  }
}

function findCotaStudy(bookId: string, chapter: number) {
  return window.CotaCore?.getStudies().find(
    (study) => study.bookId === bookId && Number(study.chapter) === chapter,
  )
}

function saveCotaStudy(bookId: string, chapter: number, bookName: string, notes: StudyNotes) {
  const core = window.CotaCore
  if (!core) return
  const existing = findCotaStudy(bookId, chapter)
  core.saveStudy({
    ...existing,
    id: existing?.id || `raiz-${bookId}-${chapter}`,
    title: existing?.title || `${bookName} ${chapter}`,
    book: bookName,
    bookId,
    chapter,
    passage: `${bookName} ${chapter}`,
    translation: notes.translation,
    method: notes.method,
    context: notes.context,
    literaryContext: notes.literaryContext,
    observations: notes.observation,
    structure: notes.structure,
    wordStudy: notes.wordStudy,
    interpretation: notes.interpretation,
    crossRefs: notes.crossRefs,
    synthesis: notes.synthesis,
    application: notes.application,
    sources: notes.sources,
    areaId: notes.areaId,
    projectId: notes.projectId,
    status: notes.status,
    tags: notes.tags,
    relatedNoteIds: notes.relatedNoteIds,
    templateId: notes.templateId,
    sourceApp: 'raiz',
  })
}

function parsePassageReference(reference: string, books: BibleBook[]) {
  const normalized = reference.trim().toLocaleLowerCase()
  const book = books
    .slice()
    .sort((left, right) => right.name.length - left.name.length)
    .find((item) => normalized.startsWith(`${item.name.toLocaleLowerCase()} `))
  if (!book) return null
  const rest = reference.trim().slice(book.name.length).trim()
  const chapter = Number(rest.match(/^(\d+)/)?.[1])
  return Number.isInteger(chapter) && chapter > 0 && chapter <= book.chapters.length
    ? { bookId: book.id, chapter }
    : null
}

function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [storedState] = useState(readStoredNotes)
  const [notesByPassage, setNotesByPassage] = useState<NotesByPassage>(storedState.notes)
  const [storageStatus, setStorageStatus] = useState<StorageStatus>(storedState.status)
  const [storageError, setStorageError] = useState(storedState.error)
  const [online, setOnline] = useState(navigator.onLine)
  const [corpus, setCorpus] = useState<BibleCorpus | null>(null)
  const [corpusLoading, setCorpusLoading] = useState(false)
  const [corpusError, setCorpusError] = useState('')
  const [selectedBookId, setSelectedBookId] = useState(DEFAULT_BOOK_ID)
  const [selectedChapter, setSelectedChapter] = useState(DEFAULT_CHAPTER)
  const currentPassageKey = `${selectedBookId}:${selectedChapter}`
  const currentNotes = notesByPassage[currentPassageKey] ?? EMPTY_NOTES
  const currentBookName = corpus?.books.find((book) => book.id === selectedBookId)?.name || selectedBookId
  const legacyStudies = window.CotaCore?.getStudies().filter(
    (study) => !study.bookId || !Number.isInteger(study.chapter),
  ) || []

  useEffect(() => {
    const updateConnection = () => setOnline(navigator.onLine)
    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)
    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
    }
  }, [])

  const migrateLegacyNotes = (books: BibleBook[]) => {
    const core = window.CotaCore
    if (!core || storageStatus !== 'ready') return
    try {
      if (window.localStorage.getItem(STUDY_MIGRATION_KEY)) return
      Object.entries(storedState.notes).forEach(([key, notes]) => {
        const [bookId, chapterValue] = key.split(':')
        const chapter = Number(chapterValue)
        if (!bookId || !Number.isInteger(chapter) || chapter < 1) return
        const bookName = books.find((book) => book.id === bookId)?.name || bookId
        saveCotaStudy(bookId, chapter, bookName, notes)
      })
      window.localStorage.setItem(STUDY_MIGRATION_KEY, new Date().toISOString())
    } catch (error) {
      console.error('No se pudieron integrar las notas anteriores con Cota.', error)
      setStorageError('Tus notas anteriores siguen guardadas; no se pudieron integrar todavía con el espacio compartido.')
      setStorageStatus('error')
    }
  }

  const loadCorpus = async () => {
    setCorpusLoading(true)
    setCorpusError('')
    try {
      const loadedCorpus = await loadBibleCorpus()
      if (!loadedCorpus.books.some((book) => book.id === DEFAULT_BOOK_ID)) {
        throw new Error('El corpus no contiene el libro de Salmos.')
      }
      migrateLegacyNotes(loadedCorpus.books)
      const params = new URLSearchParams(window.location.search)
      const requestedBook = params.get('bookId')
      const requestedChapter = Number(params.get('chapter'))
      const directPassage = requestedBook && Number.isInteger(requestedChapter)
        ? loadedCorpus.books.find((book) => book.id === requestedBook && requestedChapter > 0 && requestedChapter <= book.chapters.length)
        : null
      const referencedPassage = params.get('reference')
        ? parsePassageReference(params.get('reference') || '', loadedCorpus.books)
        : null
      if (directPassage) {
        setSelectedBookId(directPassage.id)
        setSelectedChapter(requestedChapter)
      } else if (referencedPassage) {
        setSelectedBookId(referencedPassage.bookId)
        setSelectedChapter(referencedPassage.chapter)
      }
      setCorpus(loadedCorpus)
    } catch (error) {
      console.error('No se pudo preparar la biblioteca bíblica.', error)
      setCorpusError('No se pudo cargar la Biblia. Comprueba la conexión o vuelve a intentarlo.')
    } finally {
      setCorpusLoading(false)
    }
  }

  const openStudy = () => {
    setScreen('study')
    if (!corpus && !corpusLoading) void loadCorpus()
  }

  const openJournal = () => {
    setScreen('journal')
    if (!corpus && !corpusLoading) void loadCorpus()
  }

  const openSavedPassage = (bookId: string, chapter: number) => {
    setSelectedBookId(bookId)
    setSelectedChapter(chapter)
    setScreen('study')
  }

  const persistNotes = (updatedNotes: StudyNotes) => {
    const updatedNotesByPassage = { ...notesByPassage, [currentPassageKey]: updatedNotes }
    setNotesByPassage(updatedNotesByPassage)

    try {
      saveCotaStudy(selectedBookId, selectedChapter, currentBookName, updatedNotes)
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedNotesByPassage))
      if (storageStatus !== 'ready') {
        setStorageStatus('ready')
        setStorageError('')
      }
    } catch (error) {
      console.error('No se pudieron guardar las notas de estudio.', error)
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedNotesByPassage))
      } catch (fallbackError) {
        console.error('Tampoco se pudo guardar una copia local de las notas.', fallbackError)
      }
      setStorageError('No se pudieron integrar tus cambios con Cota. Revisa el almacenamiento del navegador.')
      setStorageStatus('error')
    }
  }

  const updateNote = (key: StudyFieldKey, value: string | string[]) => {
    persistNotes({ ...currentNotes, [key]: value } as StudyNotes)
  }

  const changeBook = (bookId: string) => {
    setSelectedBookId(bookId)
    setSelectedChapter(1)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#inicio" onClick={() => setScreen('home')} aria-label="Raíz, inicio">
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>
            <strong>raíz</strong>
            <small>Estudio bíblico</small>
          </span>
        </a>
        <div className="topbar-meta">
          <a className="button button-outline" href="../../index.html">Cota · Apps</a>
          <span className={`connection ${online ? 'is-online' : 'is-offline'}`}>
            <span className="connection-dot" />
            {online ? 'Con conexión' : 'Sin conexión'}
          </span>
          <span className="version-label">MVP · RVR1909</span>
        </div>
      </header>

      <div className="page-layout">
        <aside className="sidebar" aria-label="Navegación principal">
          <p className="nav-caption">TU ESPACIO</p>
          <nav className="nav-list">
            <button className={screen === 'home' ? 'nav-item active' : 'nav-item'} onClick={() => setScreen('home')}>
              <span aria-hidden="true">⌂</span> Inicio
            </button>
            <button className={screen === 'study' ? 'nav-item active' : 'nav-item'} onClick={openStudy}>
              <span aria-hidden="true">▤</span> Leer y estudiar
            </button>
            <button className={screen === 'journal' ? 'nav-item active' : 'nav-item'} onClick={openJournal}>
              <span aria-hidden="true">✎</span> Mi cuaderno
            </button>
          </nav>
          <div className="sidebar-note">
            <span className="sidebar-note-icon" aria-hidden="true">✦</span>
            <p>Lee despacio.<br />Pregunta al texto.<br />Aplica con contexto.</p>
          </div>
          <p className="sidebar-footer">Tus notas permanecen en este dispositivo.</p>
        </aside>

        <main className="main-content">
          {storageError && (
            <div className="storage-alert" role="alert">
              <strong>Problema con tus notas</strong>
              <span>{storageError}</span>
            </div>
          )}

          {screen === 'home' && <HomeScreen onStart={openStudy} />}
          {screen === 'study' && (
            <>
              {corpusLoading && <div className="library-status" role="status">Preparando la Biblia RVR1909 completa…</div>}
              {corpusError && (
                <div className="storage-alert" role="alert">
                  <strong>No se pudo abrir la Biblia</strong>
                  <span>{corpusError}</span>
                  <button className="text-button retry-button" onClick={() => void loadCorpus()}>Reintentar</button>
                </div>
              )}
              {corpus && !corpusLoading && (
                <StudyScreen
                  books={corpus.books}
                  selectedBookId={selectedBookId}
                  selectedChapter={selectedChapter}
                  onBookChange={changeBook}
                  onPassageChange={(bookId, chapter) => {
                    setSelectedBookId(bookId)
                    setSelectedChapter(chapter)
                  }}
                  notes={currentNotes}
                  storageStatus={storageStatus}
                  onNoteChange={updateNote}
                  onOpenJournal={openJournal}
                  projects={window.CotaCore?.getProjects() || []}
                  sharedNotes={window.CotaCore?.getNotes() || []}
                  areas={window.CotaCore?.areas || []}
                  templates={window.CotaCore?.studyTemplates || []}
                  onTemplateChange={(templateId) => {
                    const template = window.CotaCore?.studyTemplates.find((item) => item.id === templateId)
                    if (!template) return
                     persistNotes({
                       ...currentNotes,
                       templateId: template.id,
                       observation: currentNotes.observation || template.observations,
                       wordStudy: currentNotes.wordStudy || template.wordStudy,
                       interpretation: currentNotes.interpretation || template.interpretation,
                     })
                  }}
                />
              )}
            </>
          )}
          {screen === 'journal' && (
            <>
              {corpusLoading && <div className="library-status" role="status">Preparando referencias para tu cuaderno…</div>}
              {corpusError && (
                <div className="storage-alert" role="alert">
                  <strong>No se pudieron cargar las referencias</strong>
                  <span>{corpusError}</span>
                  <button className="text-button retry-button" onClick={() => void loadCorpus()}>Reintentar</button>
                </div>
              )}
              <JournalScreen
                notesByPassage={notesByPassage}
                books={corpus?.books ?? []}
                legacyStudies={legacyStudies}
                onOpenPassage={openSavedPassage}
                onStartStudy={openStudy}
              />
            </>
          )}
        </main>
      </div>
      <footer className="app-footer">
        <span>Raíz · Un espacio para leer con atención y responder con sentido.</span>
        <a href="https://github.com/nehemiaharchives/bbl/releases/tag/v2.0" target="_blank" rel="noreferrer">
          Fuente RVR1909: bbl RVR09 v2.0
        </a>
      </footer>
    </div>
  )
}

function HomeScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="home-screen">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">UN ESTUDIO CON RAÍCES</p>
          <h1>Más que leer.<br /><em>Comprender y vivir.</em></h1>
        </div>
        <div className="welcome-symbol" aria-hidden="true">
          <span className="symbol-sun" />
          <span className="symbol-hill hill-back" />
          <span className="symbol-hill hill-front" />
          <span className="symbol-cross">✝</span>
        </div>
      </div>

      <section className="daily-card" aria-labelledby="daily-title">
        <div className="daily-main">
          <div className="daily-topline">
            <span className="tag tag-light">LECTURA DESTACADA</span>
          </div>
          <p className="daily-reference">Salmo 1:1–6 <span>·</span> Reina-Valera 1909</p>
          <h2 id="daily-title">Dos caminos, dos maneras de vivir</h2>
          <p className="daily-summary">
            Lee el poema completo antes de detenerte en una frase. Observa su contraste entre
            el árbol junto al agua y la paja llevada por el viento.
          </p>
          <button className="button button-light" onClick={onStart}>
            Comenzar estudio <span aria-hidden="true">→</span>
          </button>
        </div>
        <div className="daily-side">
          <span className="daily-side-label">LEE EL PASAJE COMPLETO</span>
          <blockquote>«Antes en la ley de Jehová está su delicia, Y en su ley medita de día y de noche.»</blockquote>
          <span className="quote-reference">SALMO 1:2</span>
          <div className="context-chip"><span aria-hidden="true">◉</span> 6 versículos · contexto incluido</div>
        </div>
      </section>

      <div className="home-section-heading">
        <div>
          <p className="eyebrow">UN MÉTODO, NO SOLO UNA FRASE</p>
          <h2>Estudia con profundidad</h2>
        </div>
        <button className="text-button" onClick={onStart}>Ver guía de estudio <span aria-hidden="true">→</span></button>
      </div>
      <section className="method-grid" aria-label="Pasos del estudio">
        {notePrompts.map((item, index) => (
          <article className="method-card" key={item.key}>
            <span className={`method-number method-number-${index + 1}`}>0{index + 1}</span>
            <h3>{item.title.replace(/^\d+\.\s/, '')}</h3>
            <p>{[
              'Observa con cuidado las palabras, imágenes y estructura.',
              'Sitúa cada frase en su género, pasaje y libro.',
              'Distingue lo que dice el texto de lo que suponemos.',
              'Escribe una respuesta personal nacida del sentido del pasaje.',
            ][index]}</p>
          </article>
        ))}
      </section>
      <p className="sample-notice">
        La Biblia completa RVR1909 ya está disponible para navegar. Las fichas históricas y exegéticas
        se ampliarán con fuentes verificables; por ahora Salmo 1 ofrece las primeras claves de lectura.
      </p>
    </div>
  )
}

function StudyScreen({
  books,
  selectedBookId,
  selectedChapter,
  onBookChange,
  onPassageChange,
  notes,
  storageStatus,
  onNoteChange,
  onOpenJournal,
  projects,
  sharedNotes,
  areas,
  templates,
  onTemplateChange,
}: {
  books: BibleBook[]
  selectedBookId: string
  selectedChapter: number
  onBookChange: (bookId: string) => void
  onPassageChange: (bookId: string, chapter: number) => void
  notes: StudyNotes
  storageStatus: StorageStatus
  onNoteChange: (key: StudyFieldKey, value: string | string[]) => void
  onOpenJournal: () => void
  projects: CotaProject[]
  sharedNotes: CotaNote[]
  areas: { id: string; label: string }[]
  templates: CotaStudyTemplate[]
  onTemplateChange: (templateId: string) => void
}) {
  const [promptStatus, setPromptStatus] = useState('')
  const [providersReady, setProvidersReady] = useState(false)
  const [promptOrigin, setPromptOrigin] = useState<'passage' | 'notes' | null>(null)
  const book = books.find((item) => item.id === selectedBookId)
  if (!book) {
    return <div className="storage-alert" role="alert">No se encontró el libro seleccionado en RVR1909.</div>
  }

  const chapter = book.chapters.find((item) => item.number === selectedChapter)
  if (!chapter) {
    return <div className="storage-alert" role="alert">No se encontró el capítulo seleccionado.</div>
  }

  const bookIndex = books.findIndex((item) => item.id === book.id)
  const isPsalmOne = book.id === DEFAULT_BOOK_ID && chapter.number === DEFAULT_CHAPTER
  const canGoPrevious = chapter.number > 1 || bookIndex > 0
  const canGoNext = chapter.number < book.chapters.length || bookIndex < books.length - 1
  const reference = `${book.name} ${chapter.number}`

  const copyAnalysisPrompt = async (includeNotes: boolean) => {
    setProvidersReady(false)
    setPromptOrigin(includeNotes ? 'notes' : 'passage')
    const passageText = chapter.verses
      .map((verse) => `${reference}:${verse.number} ${verse.text}`)
      .join('\n')
    const userInterpretation = [
      ...notePrompts.map(({ key, title }) => `${title}: ${notes[key].trim() || '(sin respuesta)'}`),
      `Contexto literario: ${notes.literaryContext || '(sin respuesta)'}`,
      `Estructura y flujo: ${notes.structure || '(sin respuesta)'}`,
      `Estudio de palabras: ${notes.wordStudy || '(sin respuesta)'}`,
      `Referencias cruzadas: ${notes.crossRefs || '(sin respuesta)'}`,
      `Síntesis: ${notes.synthesis || '(sin respuesta)'}`,
      `Fuentes: ${notes.sources || '(sin respuesta)'}`,
    ].join('\n')
    const prompt = [
      `Actúa como asistente de investigación bíblica y realiza un análisis exegético cuidadoso de ${reference}, desde una perspectiva académica, transparente y respetuosa.`,
      '',
      'Trabaja con el texto proporcionado. No inventes datos, fuentes, variantes manuscritas ni formas del hebreo, arameo o griego. Si no puedes verificar un dato o no tienes acceso a una fuente, dilo claramente. Distingue observaciones textuales, inferencias, interpretaciones debatidas y aplicaciones.',
      '',
      'Organiza la respuesta en estas secciones:',
      '1. Resumen del pasaje y su argumento dentro del capítulo y del libro.',
      '2. Contexto histórico, literario y canónico, indicando qué datos son seguros y cuáles debatidos.',
      '3. Género, estructura, paralelismos, repeticiones, conectores, imágenes y palabras clave.',
      '4. Observaciones de traducción. Cuando sea pertinente, analiza el hebreo, arameo o griego original, identificando idioma, forma léxica, morfología y rango semántico; explica límites y evita derivar significado solo de la etimología.',
      '5. Variantes textuales relevantes solo si puedes nombrar los testigos y fuentes verificables; de lo contrario, indica que no las has comprobado.',
      '6. Principales opciones interpretativas, sus argumentos y objeciones; separa consenso académico de puntos discutidos.',
      '7. Síntesis exegética que responda qué comunica el texto en su contexto y qué no permite concluir por sí solo.',
      '8. Bibliografía y recursos verificables para profundizar, con autor, título y datos suficientes para localizar cada fuente. No atribuyas citas sin verificarlas.',
      '9. Preguntas abiertas para continuar el estudio.',
      '',
      'Responde en español. No sustituyas el análisis por una aplicación devocional ni impongas una conclusión doctrinal; si mencionas perspectivas confesionales, identifícalas.',
      '',
      `Referencia y traducción: ${reference}, Reina-Valera 1909.`,
      'Texto leído:',
      passageText,
    ]

    if (includeNotes) {
      prompt.push(
        '',
        'Revisa también estas notas del lector. No las des por correctas automáticamente ni las descartes: evalúa cada afirmación a la luz del pasaje, distingue observación de interpretación, señala aciertos, supuestos, posibles errores y preguntas que convendría investigar. Sugiere una formulación más precisa sin reemplazar la voz del lector.',
        'Notas del lector:',
        userInterpretation,
      )
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('El portapapeles no está disponible en este navegador.')
      }
      await navigator.clipboard.writeText(prompt.join('\n'))
      setProvidersReady(true)
      setPromptStatus(
        includeNotes
          ? 'Prompt copiado. Tus notas no se han enviado; pégalo en la herramienta que elijas.'
          : 'Prompt copiado. No se ha enviado ningún dato; pégalo en la herramienta que elijas.',
      )
    } catch (error) {
      console.error('No se pudo copiar el prompt de análisis.', error)
      setPromptStatus('No se pudo copiar el prompt. Revisa los permisos del portapapeles e inténtalo de nuevo.')
    }
  }

  const changeChapter = (direction: -1 | 1) => {
    const nextChapterNumber = chapter.number + direction
    if (nextChapterNumber >= 1 && nextChapterNumber <= book.chapters.length) {
      onPassageChange(book.id, nextChapterNumber)
      return
    }
    const adjacentBook = books[bookIndex + direction]
    if (adjacentBook) {
      onPassageChange(
        adjacentBook.id,
        direction === 1 ? 1 : adjacentBook.chapters.length,
      )
    }
  }

  return (
    <div className="study-screen">
      <div className="study-heading">
        <div>
          <p className="eyebrow">LECTURA GUIADA · {book.testament === 'antiguo' ? 'ANTIGUO TESTAMENTO' : 'NUEVO TESTAMENTO'}</p>
          <h1>{reference}</h1>
          <p className="study-subtitle">Reina-Valera 1909 <span>·</span> {chapter.verses.length} versículos</p>
        </div>
        <button className="button button-outline" onClick={onOpenJournal}>Abrir mi cuaderno <span aria-hidden="true">↗</span></button>
      </div>

      <div className="reader-toolbar">
        <label className="reader-select">
          <span>Libro</span>
          <select value={book.id} onChange={(event) => onBookChange(event.target.value)}>
            <optgroup label="Antiguo Testamento">
              {books.filter((item) => item.testament === 'antiguo').map((item) => (
                <option value={item.id} key={item.id}>{item.name}</option>
              ))}
            </optgroup>
            <optgroup label="Nuevo Testamento">
              {books.filter((item) => item.testament === 'nuevo').map((item) => (
                <option value={item.id} key={item.id}>{item.name}</option>
              ))}
            </optgroup>
          </select>
        </label>
        <label className="reader-select chapter-select">
          <span>Capítulo</span>
          <select
            value={chapter.number}
            onChange={(event) => onPassageChange(book.id, Number(event.target.value))}
          >
            {book.chapters.map((item) => <option value={item.number} key={item.number}>{item.number}</option>)}
          </select>
        </label>
        <div className="chapter-navigation" aria-label="Navegar capítulos">
          <button
            className="chapter-step"
            onClick={() => changeChapter(-1)}
            disabled={!canGoPrevious}
            aria-label="Capítulo anterior"
          >←</button>
          <span>{chapter.number} / {book.chapters.length}</span>
          <button
            className="chapter-step"
            onClick={() => changeChapter(1)}
            disabled={!canGoNext}
            aria-label="Capítulo siguiente"
          >→</button>
        </div>
      </div>

      <div className="study-layout">
        <article className="passage-card">
          <div className="card-heading">
            <div><span className="section-marker">01</span><h2>Lee el capítulo completo</h2></div>
            <span className="tag">RVR1909</span>
          </div>
          <p className="reader-instruction">
            {isPsalmOne
              ? 'Lee de principio a fin. Nota las imágenes y el contraste entre los dos caminos.'
              : 'Lee el capítulo completo antes de aislar una frase. Observa palabras, imágenes y conexiones.'}
          </p>
          <div className="verse-list">
            {chapter.verses.map((verse) => (
              <p className="verse" key={verse.number}>
                <sup>{verse.number}</sup>{verse.text}
              </p>
            ))}
          </div>
          <div className="passage-source">{reference} · Reina-Valera 1909</div>
          <div className="analysis-actions">
            <button className="button button-analysis" onClick={() => void copyAnalysisPrompt(false)}>
              Copiar prompt de análisis exegético
            </button>
            <p>Se copia el pasaje para que lo pegues en ChatGPT, Gemini u otra herramienta. No se envía desde Raíz.</p>
            {promptOrigin === 'passage' && promptStatus && <p className="prompt-status" role="status">{promptStatus}</p>}
            {promptOrigin === 'passage' && providersReady && <AiProviderLinks />}
          </div>
        </article>

        <aside className="context-card">
          <div className="card-heading">
            <div><span className="section-marker">02</span><h2>En su contexto</h2></div>
            <span className="context-icon" aria-hidden="true">⌕</span>
          </div>
          {isPsalmOne ? (
            <>
              <div className="context-item">
                <span className="context-label">UBICACIÓN</span>
                <p>{psalmOneGuide.context.location}</p>
              </div>
              <div className="context-item">
                <span className="context-label">GÉNERO Y FORMA</span>
                <p>{psalmOneGuide.context.form}</p>
              </div>
              <div className="context-item">
                <span className="context-label">CLAVES DE LECTURA</span>
                <ul>
                  {psalmOneGuide.context.clues.map((clue) => <li key={clue}>{clue}</li>)}
                </ul>
              </div>
              <div className="context-caution">
                <span aria-hidden="true">ⓘ</span>
                <p>Una lectura responsable considera el poema entero; no convierte una línea aislada en una promesa automática.</p>
              </div>
            </>
          ) : (
            <>
              <div className="context-item">
                <span className="context-label">UBICACIÓN</span>
                <p>{book.testament === 'antiguo' ? 'Antiguo Testamento' : 'Nuevo Testamento'} · {book.name}, capítulo {chapter.number}.</p>
              </div>
              <div className="context-item">
                <span className="context-label">CÓMO ESTUDIARLO</span>
                <ul>
                  <li>Lee el capítulo completo y ubícalo en la estructura del libro.</li>
                  <li>Observa el género, las repeticiones y las conexiones con los párrafos cercanos.</li>
                  <li>Separa lo que afirma el texto de las conclusiones que aún requieren comprobarse.</li>
                </ul>
              </div>
              <div className="context-caution">
                <span aria-hidden="true">ⓘ</span>
                <p>La ficha exegética de este pasaje aún no está documentada. No se presenta una interpretación como conclusión académica.</p>
              </div>
            </>
          )}
        </aside>
      </div>

      <section className="study-notes-section">
        <div className="notes-section-heading">
          <div>
            <p className="eyebrow">TU PROCESO DE LECTURA</p>
            <h2>Del texto a la vida</h2>
          </div>
          <span className="save-status">
            {storageStatus === 'ready' ? 'Guardado automáticamente' : 'Guardado no disponible'}
          </span>
        </div>
        <div className="notes-grid">
          {notePrompts.map(({ key, title, prompt }) => (
            <label className="note-card" key={key}>
              <span className="note-title">{title}</span>
              <span className="note-prompt">{prompt}</span>
              <textarea
                value={notes[key]}
                onChange={(event) => onNoteChange(key, event.target.value)}
                placeholder="Escribe aquí tus ideas…"
                rows={4}
              />
            </label>
          ))}
        </div>
        <details className="advanced-study">
          <summary>Investigación avanzada y conexiones</summary>
          <div className="advanced-study-grid">
            <label className="note-card">
              <span className="note-title">Plantilla</span>
              <select value={notes.templateId} onChange={(event) => onTemplateChange(event.target.value)}>
                {templates.map((template) => <option value={template.id} key={template.id}>{template.label}</option>)}
              </select>
            </label>
            <label className="note-card">
              <span className="note-title">Traducción consultada</span>
              <input value={notes.translation} onChange={(event) => onNoteChange('translation', event.target.value)} />
            </label>
            <label className="note-card">
              <span className="note-title">Método</span>
              <select value={notes.method} onChange={(event) => onNoteChange('method', event.target.value)}>
                <option value="inductive">Inductivo / exegético</option>
                <option value="historical">Histórico-gramatical</option>
                <option value="literary">Literario / canónico</option>
                <option value="thematic">Temático</option>
                <option value="lectio">Lectio divina / devocional</option>
                <option value="other">Otro / propio</option>
              </select>
            </label>
            <label className="note-card">
              <span className="note-title">Estado</span>
              <select value={notes.status} onChange={(event) => onNoteChange('status', event.target.value)}>
                <option value="active">En curso</option>
                <option value="paused">En pausa</option>
                <option value="completed">Concluido</option>
              </select>
            </label>
            <label className="note-card">
              <span className="note-title">Área</span>
              <select value={notes.areaId} onChange={(event) => onNoteChange('areaId', event.target.value)}>
                <option value="">Sin área</option>
                {areas.map((area) => <option value={area.id} key={area.id}>{area.label}</option>)}
              </select>
            </label>
            <label className="note-card">
              <span className="note-title">Proyecto relacionado</span>
              <select value={notes.projectId} onChange={(event) => onNoteChange('projectId', event.target.value)}>
                <option value="">Sin proyecto vinculado</option>
                {projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}
              </select>
            </label>
            <label className="note-card">
              <span className="note-title">Contexto literario</span>
              <textarea value={notes.literaryContext} onChange={(event) => onNoteChange('literaryContext', event.target.value)} rows={4} />
            </label>
            <label className="note-card">
              <span className="note-title">Estructura y flujo</span>
              <textarea value={notes.structure} onChange={(event) => onNoteChange('structure', event.target.value)} rows={4} />
            </label>
            <label className="note-card">
              <span className="note-title">Palabras / gramática</span>
              <textarea value={notes.wordStudy} onChange={(event) => onNoteChange('wordStudy', event.target.value)} rows={4} />
            </label>
            <label className="note-card">
              <span className="note-title">Referencias cruzadas</span>
              <textarea value={notes.crossRefs} onChange={(event) => onNoteChange('crossRefs', event.target.value)} rows={4} />
            </label>
            <label className="note-card">
              <span className="note-title">Síntesis</span>
              <textarea value={notes.synthesis} onChange={(event) => onNoteChange('synthesis', event.target.value)} rows={4} />
            </label>
            <label className="note-card">
              <span className="note-title">Fuentes y citas</span>
              <textarea value={notes.sources} onChange={(event) => onNoteChange('sources', event.target.value)} rows={4} />
            </label>
            <label className="note-card">
              <span className="note-title">Etiquetas compartidas</span>
              <input
                value={notes.tags.join(', ')}
                onChange={(event) => onNoteChange('tags', Array.from(new Set(event.target.value.split(/[,\n]/).map((tag) => tag.trim().replace(/^#/, '').toLocaleLowerCase()).filter(Boolean))))}
                placeholder="fe, estudio-biblico"
              />
            </label>
            <label className="note-card">
              <span className="note-title">Notas vinculadas</span>
              <select
                multiple
                value={notes.relatedNoteIds}
                onChange={(event) => onNoteChange('relatedNoteIds', Array.from(event.target.selectedOptions, (option) => option.value))}
              >
                {sharedNotes.map((note) => <option value={note.id} key={note.id}>{note.title}</option>)}
              </select>
            </label>
          </div>
          <p className="notes-footnote">Cada estudio se guarda en el espacio local de Cota y queda disponible desde Notas, proyectos y etiquetas. Contrasta los datos lingüísticos y las interpretaciones con fuentes verificables.</p>
        </details>
        <p className="notes-footnote">Tus respuestas son personales y se guardan únicamente en el almacenamiento de este navegador, asociadas a este capítulo.</p>
        <div className="interpretation-actions">
          <button className="button button-outline" onClick={() => void copyAnalysisPrompt(true)}>
            Copiar prompt para revisar mi interpretación
          </button>
          <p>Incluye el texto del capítulo y tus cuatro campos de notas. Tú decides dónde pegarlo.</p>
          {promptOrigin === 'notes' && promptStatus && <p className="prompt-status" role="status">{promptStatus}</p>}
          {promptOrigin === 'notes' && providersReady && <AiProviderLinks />}
        </div>
      </section>
    </div>
  )
}

function AiProviderLinks() {
  return (
    <div className="provider-links" aria-label="Abrir una herramienta de IA">
      <span>Pega el prompt copiado en:</span>
      <a href="https://chatgpt.com/" target="_blank" rel="noreferrer">ChatGPT</a>
      <a href="https://gemini.google.com/app" target="_blank" rel="noreferrer">Gemini</a>
      <a href="https://claude.ai/new" target="_blank" rel="noreferrer">Claude</a>
    </div>
  )
}

function JournalScreen({
  notesByPassage,
  books,
  legacyStudies,
  onOpenPassage,
  onStartStudy,
}: {
  notesByPassage: NotesByPassage
  books: BibleBook[]
  legacyStudies: CotaStudy[]
  onOpenPassage: (bookId: string, chapter: number) => void
  onStartStudy: () => void
}) {
  const entries = Object.entries(notesByPassage).flatMap(([key, notes]) => {
    const [bookId, chapterValue] = key.split(':')
    const chapter = Number(chapterValue)
    const book = books.find((item) => item.id === bookId)
    const sections = notePrompts
      .map(({ key: noteKey, title }) => ({
        title: title.replace(/^\d+\.\s/, ''),
        text: notes[noteKey].trim(),
      }))
      .filter((section) => section.text.length > 0)

    if (sections.length === 0) return []
    return [{
      key,
      bookId,
      chapter,
      reference: book ? `${book.name} ${chapter}` : `Pasaje ${key}`,
      sections,
    }]
  })
  entries.sort((left, right) => {
    const leftBookIndex = books.findIndex((book) => book.id === left.bookId)
    const rightBookIndex = books.findIndex((book) => book.id === right.bookId)
    return leftBookIndex - rightBookIndex || left.chapter - right.chapter
  })
  const noteCount = entries.reduce((total, entry) => total + entry.sections.length, 0)

  return (
    <div className="journal-screen">
      <p className="eyebrow">TU ESPACIO PERSONAL</p>
      <h1>Mi cuaderno</h1>
      <p className="journal-intro">Un resumen de tus estudios guardados en este dispositivo. Abre un pasaje para continuar editando.</p>
      <div className="journal-summary" aria-label="Resumen del cuaderno">
        <article className="journal-stat">
          <strong>{entries.length}</strong>
          <span>{entries.length === 1 ? 'pasaje estudiado' : 'pasajes estudiados'}</span>
        </article>
        <article className="journal-stat">
          <strong>{noteCount}</strong>
          <span>{noteCount === 1 ? 'nota escrita' : 'notas escritas'}</span>
        </article>
      </div>
      {entries.length === 0 ? (
        <div className="journal-empty-state">
          <h2>Aún no tienes notas guardadas</h2>
          <p>Empieza un estudio y tus respuestas aparecerán aquí automáticamente.</p>
          <button className="button button-analysis" onClick={onStartStudy}>Ir a leer y estudiar</button>
        </div>
      ) : (
        <div className="journal-entry-list">
          {entries.map((entry) => (
            <article className="journal-summary-entry" key={entry.key}>
              <div className="journal-summary-heading">
                <div>
                  <span className="tag">RVR1909</span>
                  <h2>{entry.reference}</h2>
                </div>
                <button
                  className="button button-outline"
                  onClick={() => onOpenPassage(entry.bookId, entry.chapter)}
                  disabled={!books.some((book) => book.id === entry.bookId)}
                >
                  Ver y editar
                </button>
              </div>
              <div className="journal-summary-notes">
                {entry.sections.map((section) => (
                  <div className="journal-summary-note" key={section.title}>
                    <strong>{section.title}</strong>
                    <p>{section.text}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
      {legacyStudies.length > 0 && (
        <section className="legacy-study-section">
          <p className="eyebrow">COMPATIBILIDAD</p>
          <h2>Estudios guardados anteriormente</h2>
          <p>Estas fichas se conservan en el espacio local de Cota. Puedes seguir abriéndolas mientras las integras al nuevo cuaderno.</p>
          <div className="journal-entry-list">
            {legacyStudies.map((study) => (
              <article className="journal-summary-entry" key={study.id}>
                <div className="journal-summary-heading">
                  <div>
                    <span className="tag">{study.status === 'completed' ? 'Concluido' : 'Estudio'}</span>
                    <h2>{study.title || study.passage || 'Estudio sin título'}</h2>
                    <p>{study.passage || study.book}</p>
                  </div>
                  <a className="button button-outline" href={`../fichas-estudio/?study=${encodeURIComponent(study.id)}`}>Abrir ficha anterior</a>
                </div>
                <p>{study.synthesis || study.interpretation || study.observations || 'Sin síntesis registrada.'}</p>
              </article>
            ))}
          </div>
        </section>
      )}
      <p className="notes-footnote">Este resumen se genera localmente. No se crea una cuenta ni se envían tus notas a un servidor.</p>
    </div>
  )
}

export default App
