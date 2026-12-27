// Keeps Obsidian-style indentation that markdown would otherwise collapse. Outside fenced code,
// leading tabs (also after a `>` quote) become non-breaking spaces, except on tab-indented list
// items, which need their tabs to nest. An unindented line right after a list item would be
// folded into it ("lazy continuation"), so an empty HTML comment is inserted to end the list.

const NBSP_PER_TAB = 4
const LIST_ITEM = /^\s*([-*+]|\d+[.)])\s/
const TAB_LIST_ITEM = /^\t+([-*+]|\d+[.)])\s/

function tabsToNbsp(tabs: string): string {
  return '\u00a0'.repeat(tabs.length * NBSP_PER_TAB)
}

function transformIndentedLine(line: string): string {
  if (!line.trim()) return ''
  if (TAB_LIST_ITEM.test(line)) return line

  const quoted = line.match(/^(> ?\s*)(\t+)(.*)$/)
  if (quoted) return quoted[1] + tabsToNbsp(quoted[2]) + quoted[3]

  const plain = line.match(/^(\t+)(.*)$/)
  if (plain) return tabsToNbsp(plain[1]) + plain[2]

  return line
}

export function preserveLeadingTabsOutsideCode(body: string): string {
  let inFence = false
  let inList = false
  const out: string[] = []

  for (const line of body.split(/\r?\n/)) {
    if (line.trimStart().startsWith('```')) {
      inFence = !inFence
      inList = false
      out.push(line)
      continue
    }
    if (inFence) {
      out.push(line)
      continue
    }

    const isListItem = LIST_ITEM.test(line)
    const startsUnindented = /^\S/.test(line)
    if (inList && !isListItem && startsUnindented) out.push('<!---->')
    if (isListItem) inList = true
    else if (!line.trim() || startsUnindented) inList = false

    out.push(transformIndentedLine(line))
  }

  return out.join('\n')
}
