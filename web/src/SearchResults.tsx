// Result list for the nav search, shared by the desktop dropdown and the mobile search dialog.

import { Link } from 'react-router-dom'
import type { NoteRef } from './lib/notesIndex'
import { noteViewPath } from './lib/paths'

type Props = {
  id: string
  hits: NoteRef[]
  showEmpty: boolean
  hidden?: boolean
  className?: string
  onSelect: () => void
}

export default function SearchResults({ id, hits, showEmpty, hidden, className, onSelect }: Props) {
  return (
    <ul
      className={className ? `nav__search-results ${className}` : 'nav__search-results'}
      id={id}
      role="listbox"
      aria-label="Search results"
      hidden={hidden}
    >
      {showEmpty && hits.length === 0 ? (
        <li className="nav__search-empty" role="option">
          No notes match.
        </li>
      ) : (
        hits.map((h) => (
          <li key={`${h.categoryId}::${h.relativePath}`} role="option">
            <Link
              className="nav__search-hit"
              to={noteViewPath(h.categoryId, h.relativePath)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={onSelect}
            >
              <span className="nav__search-hit-title">{h.title}</span>
              <span className="nav__search-hit-meta">{h.categoryName}</span>
            </Link>
          </li>
        ))
      )}
    </ul>
  )
}
