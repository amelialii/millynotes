// Helpers for reading a note's raw markdown: frontmatter `order:`, title and path normalization.

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/

export function parseOrderFromRaw(raw: string): number | undefined {
  const m = raw.match(FRONTMATTER)
  if (!m) return undefined
  const orderLine = /^order:\s*(\d+)\s*$/m.exec(m[1])
  return orderLine ? Number.parseInt(orderLine[1], 10) : undefined
}

export function titleFromPathKey(pathKey: string): string {
  const base = pathKey.split(/[/\\]/).pop() ?? pathKey
  return base.replace(/\.md$/i, '')
}

export function stripFrontmatter(raw: string): string {
  const m = raw.match(FRONTMATTER)
  return m ? raw.slice(m[0].length) : raw
}

export function normalizeRelPath(p: string): string {
  return p.replace(/\\/g, '/').replace(/\/+/g, '/')
}
