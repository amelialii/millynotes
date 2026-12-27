// Node-side helpers shared by the Vite plugins for reading the Obsidian vault from disk.

import fs from 'node:fs'
import path from 'node:path'

export const REPO_DIR = path.resolve(__dirname, '../..')
export const VAULT_NAME = 'millynotes vault'
export const VAULT_DIR = path.join(REPO_DIR, VAULT_NAME)

export function listMarkdown(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.')) return []
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return listMarkdown(full)
    return entry.name.toLowerCase().endsWith('.md') ? [full] : []
  })
}

export function toPosix(p: string): string {
  return p.split(path.sep).join('/')
}
