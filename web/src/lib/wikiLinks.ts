// Converts Obsidian `[[note#heading|alias]]` links into markdown links to site routes, skipping
// code. A target resolves to a note in the current vault folder first, then any other category.

import { CATEGORIES } from '../categories'
import { listNotesForVaultFolder } from './notesIndex'
import { normalizeRelPath } from './parseNoteFile'
import { noteViewPath } from './paths'

type NoteTarget = { categoryId: string; relativePath: string }

export function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
}

function stripMd(p: string): string {
  return p.replace(/\.md$/i, '')
}

function resolveNote(currentVaultFolder: string, target: string): NoteTarget | null {
  const want = stripMd(normalizeRelPath(target.trim())).toLowerCase()
  if (!want) return null
  const ordered = [
    ...CATEGORIES.filter((c) => c.vaultFolder === currentVaultFolder),
    ...CATEGORIES.filter((c) => c.vaultFolder !== currentVaultFolder),
  ]
  for (const category of ordered) {
    for (const n of listNotesForVaultFolder(category.vaultFolder)) {
      const rel = stripMd(n.relativePath).toLowerCase()
      if (rel === want || rel.endsWith(`/${want}`)) {
        return { categoryId: category.id, relativePath: n.relativePath }
      }
    }
  }
  return null
}

function escapeLinkText(s: string): string {
  return s.replace(/([[\]\\])/g, '\\$1')
}

function convertSegment(text: string, vaultFolder: string): string {
  return text.replace(/(?<!!)\[\[([^\]\n]+)\]\]/g, (full, inner: string) => {
    const [rawRef, ...aliasParts] = inner.split('|')
    const ref = rawRef.replace(/\\$/, '')
    const alias = aliasParts.join('|').trim()
    const hashAt = ref.indexOf('#')
    const notePart = (hashAt === -1 ? ref : ref.slice(0, hashAt)).trim()
    const heading = hashAt === -1 ? '' : ref.slice(hashAt + 1).replace(/^\^/, '').trim()
    const label = escapeLinkText(alias || (notePart ? stripMd(notePart) : heading))
    const anchor = heading ? `#${slugifyHeading(heading.split('#').pop() ?? heading)}` : ''

    if (!notePart) return anchor ? `[${label}](${anchor})` : full
    const note = resolveNote(vaultFolder, notePart)
    if (!note) return label
    return `[${label}](<${noteViewPath(note.categoryId, note.relativePath)}${anchor}>)`
  })
}

export function convertWikiLinks(body: string, vaultFolder: string): string {
  return body
    .split(/(```[\s\S]*?```|`[^`\n]*`)/g)
    .map((segment) => (segment.startsWith('`') ? segment : convertSegment(segment, vaultFolder)))
    .join('')
}
