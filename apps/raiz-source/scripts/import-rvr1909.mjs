import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'

const sourceRelease = 'https://github.com/nehemiaharchives/bbl/releases/tag/v2.0'
const expectedChapterTotal = 1189
const expectedVerseTotal = 31102
const books = [
  ['genesis', 'Génesis', 50],
  ['exodo', 'Éxodo', 40],
  ['levitico', 'Levítico', 27],
  ['numeros', 'Números', 36],
  ['deuteronomio', 'Deuteronomio', 34],
  ['josue', 'Josué', 24],
  ['jueces', 'Jueces', 21],
  ['rut', 'Rut', 4],
  ['1-samuel', '1 Samuel', 31],
  ['2-samuel', '2 Samuel', 24],
  ['1-reyes', '1 Reyes', 22],
  ['2-reyes', '2 Reyes', 25],
  ['1-cronicas', '1 Crónicas', 29],
  ['2-cronicas', '2 Crónicas', 36],
  ['esdras', 'Esdras', 10],
  ['nehemias', 'Nehemías', 13],
  ['ester', 'Ester', 10],
  ['job', 'Job', 42],
  ['salmos', 'Salmos', 150],
  ['proverbios', 'Proverbios', 31],
  ['eclesiastes', 'Eclesiastés', 12],
  ['cantares', 'Cantares', 8],
  ['isaias', 'Isaías', 66],
  ['jeremias', 'Jeremías', 52],
  ['lamentaciones', 'Lamentaciones', 5],
  ['ezequiel', 'Ezequiel', 48],
  ['daniel', 'Daniel', 12],
  ['oseas', 'Oseas', 14],
  ['joel', 'Joel', 3],
  ['amos', 'Amós', 9],
  ['abdias', 'Abdías', 1],
  ['jonas', 'Jonás', 4],
  ['miqueas', 'Miqueas', 7],
  ['nahum', 'Nahúm', 3],
  ['habacuc', 'Habacuc', 3],
  ['sofonias', 'Sofonías', 3],
  ['hageo', 'Hageo', 2],
  ['zacarias', 'Zacarías', 14],
  ['malaquias', 'Malaquías', 4],
  ['mateo', 'Mateo', 28],
  ['marcos', 'Marcos', 16],
  ['lucas', 'Lucas', 24],
  ['juan', 'Juan', 21],
  ['hechos', 'Hechos', 28],
  ['romanos', 'Romanos', 16],
  ['1-corintios', '1 Corintios', 16],
  ['2-corintios', '2 Corintios', 13],
  ['galatas', 'Gálatas', 6],
  ['efesios', 'Efesios', 6],
  ['filipenses', 'Filipenses', 4],
  ['colosenses', 'Colosenses', 4],
  ['1-tesalonicenses', '1 Tesalonicenses', 5],
  ['2-tesalonicenses', '2 Tesalonicenses', 3],
  ['1-timoteo', '1 Timoteo', 6],
  ['2-timoteo', '2 Timoteo', 4],
  ['tito', 'Tito', 3],
  ['filemon', 'Filemón', 1],
  ['hebreos', 'Hebreos', 13],
  ['santiago', 'Santiago', 5],
  ['1-pedro', '1 Pedro', 5],
  ['2-pedro', '2 Pedro', 3],
  ['1-juan', '1 Juan', 5],
  ['2-juan', '2 Juan', 1],
  ['3-juan', '3 Juan', 1],
  ['judas', 'Judas', 1],
  ['apocalipsis', 'Apocalipsis', 22],
]

const sourceDirectory = process.argv[2]
if (!sourceDirectory) {
  throw new Error('Uso: npm run import:rvr1909 -- <carpeta_extraida_del_corpus>')
}

const sourcePath = resolve(sourceDirectory)
const manifestPath = join(sourcePath, 'rvr09.0.manifest.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
if (
  manifest.code !== 'rvr09' ||
  manifest.languageCode !== 'es' ||
  manifest.year !== 1909 ||
  manifest.copyright !== 'Public Domain' ||
  manifest.version !== 'v2.0'
) {
  throw new Error('El manifiesto no corresponde al corpus RVR09 público esperado.')
}

const sourceFiles = readdirSync(sourcePath)
const sourceFileSet = new Set(sourceFiles)
const bibleBooks = books.map(([id, name, chapterCount], bookIndex) => {
  const chapters = Array.from({ length: chapterCount }, (_, chapterIndex) => {
    const chapterNumber = chapterIndex + 1
    const fileName = `rvr09.${bookIndex + 1}.${chapterNumber}.txt`
    if (!sourceFileSet.has(fileName)) {
      throw new Error(`Falta el capítulo requerido: ${fileName}`)
    }

    const lines = readFileSync(join(sourcePath, fileName), 'utf8').split(/\r?\n/)
    const verses = []
    let previousVerseNumber = 0

    for (const [lineIndex, line] of lines.entries()) {
      const text = line.trim()
      if (!text) continue

      const verseMatch = /^(\d+)\s+(.+)$/.exec(text)
      if (!verseMatch) {
        if (verses.length === 0) {
          throw new Error(`${fileName}:${lineIndex + 1} continúa antes del primer versículo.`)
        }
        verses[verses.length - 1].text += ` ${text}`
        continue
      }

      const verseNumber = Number(verseMatch[1])
      if (verseNumber !== previousVerseNumber + 1) {
        throw new Error(`${fileName}:${lineIndex + 1} tiene una numeración de versículos inesperada.`)
      }
      verses.push({ number: verseNumber, text: verseMatch[2].trim() })
      previousVerseNumber = verseNumber
    }

    if (verses.length === 0) throw new Error(`${fileName} no contiene versículos.`)
    return { number: chapterNumber, verses }
  })

  return {
    id,
    name,
    testament: bookIndex < 39 ? 'antiguo' : 'nuevo',
    chapters,
  }
})

const corpus = {
  version: 'RVR1909',
  language: 'es',
  source: {
    release: 'bbl RVR09 v2.0',
    url: sourceRelease,
    copyright: 'Public Domain (según el manifiesto del corpus)',
  },
  books: bibleBooks,
}
const chapterTotal = bibleBooks.reduce((total, book) => total + book.chapters.length, 0)
const verseTotal = bibleBooks.reduce(
  (total, book) => total + book.chapters.reduce((bookTotal, chapter) => bookTotal + chapter.verses.length, 0),
  0,
)
if (chapterTotal !== expectedChapterTotal || verseTotal !== expectedVerseTotal) {
  throw new Error(
    `El corpus tiene ${chapterTotal} capítulos y ${verseTotal} versículos; se esperaba ${expectedChapterTotal} y ${expectedVerseTotal}.`,
  )
}

const outputDirectory = resolve('public/data')
mkdirSync(outputDirectory, { recursive: true })
const outputPath = join(outputDirectory, 'rvr1909.json')
writeFileSync(outputPath, JSON.stringify(corpus))

console.log(`Importados ${bibleBooks.length} libros, ${chapterTotal} capítulos y ${verseTotal} versículos.`)
console.log(`Archivo creado: ${outputPath}`)
