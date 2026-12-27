// Remark plugin that keeps Obsidian's blank lines. Markdown collapses any run of blank lines into
// one block break, so this measures the blank lines between sibling blocks and turns them into a
// top margin of that many `--note-line` heights (block margins are zero in CSS).
// Fenced code and math put their props on the inner <code>, so they get a spacer div instead.

type Point = { line: number }
type MdNode = {
  type: string
  value?: string
  position?: { start: Point; end: Point }
  children?: MdNode[]
  data?: { hProperties?: Record<string, unknown> }
}

function gapStyle(blankLines: number): string {
  return `margin-top: calc(${blankLines} * var(--note-line))`
}

function spacerHtml(blankLines: number): string {
  return `<div style="${gapStyle(blankLines)}"></div>`
}

function applyGaps(parent: MdNode) {
  const children = parent.children
  if (!children) return
  for (let i = 0; i < children.length; i++) {
    const node = children[i]
    applyGaps(node)
    const prev = children[i - 1]
    if (!prev?.position || !node.position) continue
    const blankLines = node.position.start.line - prev.position.end.line - 1
    if (blankLines <= 0) continue

    if (node.type === 'html') {
      node.value = `${spacerHtml(blankLines)}\n${node.value ?? ''}`
    } else if (node.type === 'code' || node.type === 'math') {
      children.splice(i, 0, { type: 'html', value: spacerHtml(blankLines) })
      i++
    } else {
      node.data ??= {}
      node.data.hProperties ??= {}
      node.data.hProperties.style = gapStyle(blankLines)
    }
  }
}

export default function remarkBlankLineGaps() {
  return (tree: MdNode) => applyGaps(tree)
}
