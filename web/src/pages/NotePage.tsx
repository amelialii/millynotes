// Renders one vault note. The raw markdown is rewritten for the web (images, wikilinks, tab
// indentation), then rendered with GFM, KaTeX math, Prism highlighting and heading anchors.

import { Children, isValidElement, useEffect, type ComponentProps, type ReactNode } from 'react'
import ReactMarkdown, { type Components, type ExtraProps } from 'react-markdown'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import rehypeKatex from 'rehype-katex'
import rehypePrism from 'rehype-prism-plus'
import rehypeRaw from 'rehype-raw'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { getCategoryById } from '../categories'
import remarkBlankLineGaps from '../lib/blankLineGaps'
import { getNoteRaw } from '../lib/notesIndex'
import { stripFrontmatter, titleFromPathKey } from '../lib/parseNoteFile'
import { categoryPath } from '../lib/paths'
import { preserveLeadingTabsOutsideCode } from '../lib/preserveLineLeadingIndent'
import { preprocessVaultMarkdown } from '../lib/vaultImages'
import { convertWikiLinks, slugifyHeading } from '../lib/wikiLinks'

type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

function nodeText(node: ReactNode): string {
  return Children.toArray(node)
    .map((c) => {
      if (typeof c === 'string' || typeof c === 'number') return String(c)
      if (isValidElement<{ children?: ReactNode }>(c)) return nodeText(c.props.children)
      return ''
    })
    .join('')
}

function heading(Tag: HeadingTag) {
  return function Heading({ children, ...props }: ComponentProps<HeadingTag> & ExtraProps) {
    delete props.node
    return (
      <Tag {...props} id={slugifyHeading(nodeText(children))}>
        {children}
      </Tag>
    )
  }
}

const markdownComponents: Components = {
  a({ href, children }) {
    if (href?.startsWith('/')) {
      return (
        <Link to={href} className="wikilink">
          {children}
        </Link>
      )
    }
    return <a href={href}>{children}</a>
  },
  h1: heading('h1'),
  h2: heading('h2'),
  h3: heading('h3'),
  h4: heading('h4'),
  h5: heading('h5'),
  h6: heading('h6'),
}

const remarkPlugins = [remarkGfm, remarkMath, remarkBreaks, remarkBlankLineGaps]
const rehypePlugins = [
  [rehypeKatex, { strict: false }],
  rehypeRaw,
  [rehypePrism, { ignoreMissing: true }],
] satisfies ComponentProps<typeof ReactMarkdown>['rehypePlugins']

function decodePathParam(param: string | undefined): string {
  if (!param) return ''
  try {
    return decodeURIComponent(param)
  } catch {
    return param
  }
}

function renderableMarkdown(raw: string, vaultFolder: string, relativePath: string): string {
  const withImages = preprocessVaultMarkdown(stripFrontmatter(raw), vaultFolder, relativePath)
  return preserveLeadingTabsOutsideCode(convertWikiLinks(withImages, vaultFolder))
}

export default function NotePage() {
  const { categoryId, notePath } = useParams<{ categoryId: string; notePath: string }>()
  const { hash } = useLocation()
  const category = categoryId ? getCategoryById(categoryId) : undefined

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  }, [hash, notePath])

  if (!category) return <Navigate to="/" replace />

  const relativePath = decodePathParam(notePath)
  const raw = relativePath ? getNoteRaw(category.vaultFolder, relativePath) : null
  if (!raw) return <Navigate to={categoryPath(category.id)} replace />

  return (
    <article className="note-view">
      <Link to={categoryPath(category.id)} className="note-view__back">
        ← {category.name}
      </Link>
      <h1 className="note-view__title">{titleFromPathKey(relativePath)}</h1>
      <div className="note-view__body">
        <ReactMarkdown
          remarkPlugins={remarkPlugins}
          rehypePlugins={rehypePlugins}
          components={markdownComponents}
        >
          {renderableMarkdown(raw, category.vaultFolder, relativePath)}
        </ReactMarkdown>
      </div>
    </article>
  )
}
