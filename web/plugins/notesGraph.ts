// Vite plugin that builds graph.json (notes plus the [[wikilinks]] between them) so other sites
// can draw a graph view of the vault. Served at /graph.json in dev and emitted into dist on build.
// Links resolve like Obsidian: by path when one is given, else by file name, preferring the
// linking note's own category. Each pair of notes gets one link, whichever way it points.

import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { CATEGORIES } from '../src/categories'
import { noteViewPath } from '../src/lib/paths'
import { parseOrderFromRaw } from '../src/lib/parseNoteFile'
import { listMarkdown, toPosix, VAULT_DIR } from './vaultFiles'

type GraphNode = {
  id: string
  title: string
  categoryId: string
  categoryName: string
  url: string
}

type GraphLink = { source: string; target: string }

const EXCLUDED_FOLDERS = new Set(['DSA'])

function stripCode(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, '')
    .replace(/~~~[\s\S]*?~~~/g, '')
    .replace(/`[^`\n]*`/g, '')
}

function wikilinkTargets(raw: string): string[] {
  const out: string[] = []
  for (const m of stripCode(raw).matchAll(/(!?)\[\[([^\]\n]+)\]\]/g)) {
    if (m[1]) continue
    const target = m[2].split('|')[0].replace(/\\$/, '').split('#')[0].split('^')[0].trim()
    if (target) out.push(target)
  }
  return out
}

function stripMd(p: string): string {
  return p.replace(/\.md$/i, '').toLowerCase()
}

export function buildGraph(): { nodes: GraphNode[]; links: GraphLink[] } {
  const nodes: GraphNode[] = []
  const bodies = new Map<string, string>()

  for (const category of CATEGORIES) {
    if (EXCLUDED_FOLDERS.has(category.vaultFolder)) continue
    const folderDir = path.join(VAULT_DIR, category.vaultFolder)
    for (const file of listMarkdown(folderDir)) {
      const raw = fs.readFileSync(file, 'utf8')
      if (parseOrderFromRaw(raw) === undefined) continue
      const relativePath = toPosix(path.relative(folderDir, file))
      const id = `${category.vaultFolder}/${relativePath}`
      nodes.push({
        id,
        title: path.basename(file, path.extname(file)),
        categoryId: category.id,
        categoryName: category.name,
        url: noteViewPath(category.id, relativePath),
      })
      bodies.set(id, raw)
    }
  }

  const byName = new Map<string, GraphNode[]>()
  const byPath = new Map<string, GraphNode>()
  for (const node of nodes) {
    const name = node.title.toLowerCase()
    byName.set(name, [...(byName.get(name) ?? []), node])
    byPath.set(stripMd(node.id), node)
  }

  function resolve(target: string, from: GraphNode): GraphNode | undefined {
    const key = stripMd(target)
    if (key.includes('/')) {
      const exact = byPath.get(key)
      if (exact) return exact
      for (const [p, node] of byPath) if (p.endsWith(`/${key}`)) return node
    }
    const candidates = byName.get(key.split('/').pop() ?? key) ?? []
    return candidates.find((c) => c.categoryId === from.categoryId) ?? candidates[0]
  }

  const seen = new Set<string>()
  const links: GraphLink[] = []
  for (const node of nodes) {
    for (const target of wikilinkTargets(bodies.get(node.id) ?? '')) {
      const to = resolve(target, node)
      if (!to || to.id === node.id) continue
      const key = [node.id, to.id].sort().join('\u0000')
      if (seen.has(key)) continue
      seen.add(key)
      links.push({ source: node.id, target: to.id })
    }
  }

  return { nodes, links }
}

export function notesGraph(): Plugin {
  return {
    name: 'notes-graph',
    configureServer(server) {
      server.middlewares.use('/graph.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Access-Control-Allow-Origin', '*')
        res.end(JSON.stringify(buildGraph()))
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'graph.json', source: JSON.stringify(buildGraph()) })
    },
  }
}
