// In-memory index of every vault note bundled into the site. Only notes with an `order:` in
// their frontmatter are listed, searched and shown as recent; any note can still be opened by path.

import noteDates from 'virtual:note-dates'
import { CATEGORIES, type CategoryDef } from '../categories'
import { normalizeRelPath, parseOrderFromRaw, stripFrontmatter, titleFromPathKey } from './parseNoteFile'

export type ListedNote = {
  title: string
  order: number
  relativePath: string
}

export type NoteRef = {
  categoryId: string
  categoryName: string
  relativePath: string
  title: string
}

export type RecentNote = NoteRef & { added: Date }

type IndexedNote = ListedNote & { category: CategoryDef; raw: string }

const rawModules = import.meta.glob('../../../millynotes vault/**/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

const rawByKey = new Map<string, string>()
const notesByFolder = new Map<string, IndexedNote[]>(CATEGORIES.map((c) => [c.vaultFolder, []]))

function noteKey(vaultFolder: string, relativePath: string): string {
  return `${vaultFolder}::${normalizeRelPath(relativePath)}`
}

function locate(globKey: string): { category: CategoryDef; relativePath: string } | null {
  const normalized = globKey.replace(/\\/g, '/')
  for (const category of CATEGORIES) {
    const needle = `millynotes vault/${category.vaultFolder}/`
    const i = normalized.lastIndexOf(needle)
    if (i !== -1) return { category, relativePath: normalizeRelPath(normalized.slice(i + needle.length)) }
  }
  return null
}

for (const [globKey, raw] of Object.entries(rawModules)) {
  const found = locate(globKey)
  if (!found) continue
  const { category, relativePath } = found
  rawByKey.set(noteKey(category.vaultFolder, relativePath), raw)
  const order = parseOrderFromRaw(raw)
  if (order === undefined) continue
  notesByFolder.get(category.vaultFolder)?.push({
    title: titleFromPathKey(relativePath),
    order,
    relativePath,
    category,
    raw,
  })
}

for (const notes of notesByFolder.values()) notes.sort((a, b) => a.order - b.order)

const allNotes = [...notesByFolder.values()].flat()

function toRef(n: IndexedNote): NoteRef {
  return {
    categoryId: n.category.id,
    categoryName: n.category.name,
    relativePath: n.relativePath,
    title: n.title,
  }
}

export function getNoteRaw(vaultFolder: string, relativePath: string): string | null {
  return rawByKey.get(noteKey(vaultFolder, relativePath)) ?? null
}

export function listNotesForVaultFolder(vaultFolder: string): ListedNote[] {
  return notesByFolder.get(vaultFolder) ?? []
}

export const MIN_QUERY_LENGTH = 2

export function searchNotes(query: string, limit = 40): NoteRef[] {
  const trimmed = query.trim().toLowerCase()
  if (trimmed.length < MIN_QUERY_LENGTH) return []
  const terms = trimmed.split(/\s+/)

  const hits: NoteRef[] = []
  for (const n of allNotes) {
    const haystack = `${n.title}\n${n.relativePath}\n${stripFrontmatter(n.raw)}`.toLowerCase()
    if (!terms.every((t) => haystack.includes(t))) continue
    hits.push(toRef(n))
    if (hits.length >= limit) break
  }
  return hits.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }))
}

export function listRecentNotes(limit = 12): RecentNote[] {
  return allNotes
    .flatMap((n) => {
      const iso = noteDates[`${n.category.vaultFolder}/${n.relativePath}`]
      return iso ? [{ ...toRef(n), added: new Date(iso) }] : []
    })
    .sort((a, b) => b.added.getTime() - a.added.getTime())
    .slice(0, limit)
}
