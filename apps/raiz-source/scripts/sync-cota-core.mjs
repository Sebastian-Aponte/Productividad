import { copyFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = resolve(projectDirectory, '..', '..', 'shared', 'cota-core.js')
const destination = resolve(projectDirectory, 'public', 'cota-core.js')

copyFileSync(source, destination)
