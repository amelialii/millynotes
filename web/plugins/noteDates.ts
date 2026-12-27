// Vite plugin exposing `virtual:note-dates`: a map of `<vault folder>/<relative path>.md` to the
// ISO date the note was first added, taken from git history and followed through renames.
// Untracked files fall back to their creation time. CI needs full history (`fetch-depth: 0`).

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { listMarkdown, REPO_DIR, toPosix, VAULT_DIR, VAULT_NAME } from './vaultFiles'

const VIRTUAL_ID = 'virtual:note-dates'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

function git(args: string[]): string {
  try {
    return execFileSync('git', ['-c', 'core.quotepath=off', ...args], {
      cwd: REPO_DIR,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
  } catch {
    return ''
  }
}

function addedDatesFromGit(): Map<string, string> {
  const added = new Map<string, string>()
  let date = ''
  const log = git(['log', '--reverse', '-M', '--format=@%cI', '--name-status'])
  for (const line of log.split('\n')) {
    if (line.startsWith('@')) {
      date = line.slice(1)
      continue
    }
    const [status, from, to] = line.split('\t')
    if (status === 'A' && !added.has(from)) added.set(from, date)
    else if (status?.startsWith('R') && to) added.set(to, added.get(from) ?? date)
  }
  return added
}

export function buildNoteDates(): Record<string, string> {
  const added = addedDatesFromGit()
  const prefix = `${VAULT_NAME}/`
  const out: Record<string, string> = {}
  for (const file of listMarkdown(VAULT_DIR)) {
    const repoRel = toPosix(path.relative(REPO_DIR, file))
    out[repoRel.slice(prefix.length)] =
      added.get(repoRel) ?? fs.statSync(file).birthtime.toISOString()
  }
  return out
}

export function noteDates(): Plugin {
  return {
    name: 'note-dates',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined
      return `export default ${JSON.stringify(buildNoteDates())}`
    },
  }
}
