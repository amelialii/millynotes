// Resolves images referenced from notes to bundled Vite asset URLs. Handles Obsidian embeds
// (`![[file]]`, `![[file|caption]]`, `![[file|300]]` where digits are a saved pixel width) and
// relative markdown `![](...)` paths, looking in the note's folder, its `img/` and `attachments/`
// subfolders, then anywhere under the category by file name when that name is unique.

const imageModules = import.meta.glob('../../../millynotes vault/**/*.{png,jpg,jpeg,gif,webp,svg}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const VAULT_PREFIX = 'millynotes vault/'
const IMAGE_FOLDERS = ['img/', 'attachments/', '']

const urlByVaultRelPath = new Map<string, string>()
for (const [globKey, url] of Object.entries(imageModules)) {
  const normalized = globKey.replace(/\\/g, '/')
  const i = normalized.lastIndexOf(VAULT_PREFIX)
  if (i !== -1) urlByVaultRelPath.set(normalized.slice(i + VAULT_PREFIX.length), url)
}

function isExternal(src: string): boolean {
  return /^https?:\/\//i.test(src)
}

function parentDir(path: string): string {
  const i = path.lastIndexOf('/')
  return i === -1 ? '' : path.slice(0, i)
}

function escapeHtmlAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

function findByFileName(prefix: string, fileName: string): string[] {
  const out: string[] = []
  for (const [rel, url] of urlByVaultRelPath) {
    if (rel.startsWith(prefix) && rel.endsWith(`/${fileName}`)) out.push(url)
  }
  return out
}

export function resolveVaultImageUrl(
  vaultFolder: string,
  noteRelativePath: string,
  ref: string,
): string | null {
  const trimmed = ref.trim()
  if (isExternal(trimmed)) return trimmed

  const clean = trimmed.replace(/^\.\//, '').replace(/^\/+/, '')
  const fileName = clean.split('/').pop() ?? clean
  const noteDir = parentDir(noteRelativePath)
  const base = noteDir ? `${vaultFolder}/${noteDir}/` : `${vaultFolder}/`

  const candidates = IMAGE_FOLDERS.map((folder) => `${base}${folder}${clean}`)
  if (clean.includes('/')) candidates.unshift(`${vaultFolder}/${clean}`)
  if (noteDir && fileName !== clean) {
    candidates.push(`${base}img/${fileName}`, `${base}attachments/${fileName}`)
  }
  for (const c of candidates) {
    const url = urlByVaultRelPath.get(c)
    if (url) return url
  }

  if (noteDir) {
    const [nearby] = findByFileName(base, fileName)
    if (nearby) return nearby
  }

  const loose = findByFileName(`${vaultFolder}/`, fileName)
  return loose.length === 1 ? loose[0] : null
}

export function preprocessVaultMarkdown(
  body: string,
  vaultFolder: string,
  noteRelativePath: string,
): string {
  return body
    .replace(/!\[\[([^\]]+)\]\]/g, (full, inner: string) => {
      const [rawTarget, rawOption] = inner.split('|')
      const target = rawTarget.trim()
      if (!target) return full
      const url = resolveVaultImageUrl(vaultFolder, noteRelativePath, target)
      if (!url) return full
      const alt = target.replace(/\.[^./\\]+$/, '').replace(/[/_-]+/g, ' ')
      const width = rawOption?.trim()
      if (width && /^\d+$/.test(width)) {
        return `<img src="${url}" alt="${escapeHtmlAttr(alt)}" width="${width}" />`
      }
      return `![${alt}](${url})`
    })
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (full, alt: string, src: string) => {
      if (isExternal(src.trim())) return full
      const url = resolveVaultImageUrl(vaultFolder, noteRelativePath, src)
      return url ? `![${alt}](${url})` : full
    })
}
