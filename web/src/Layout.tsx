// Page shell: top nav with search (dropdown on desktop, dialog on mobile), sidebar menu,
// routed content and footer. Navigating closes any open menu or search and scrolls to the top.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { MIN_QUERY_LENGTH, searchNotes } from './lib/notesIndex'
import SearchResults from './SearchResults'
import Sidebar from './Sidebar'

export default function Layout() {
  const { pathname } = useLocation()
  const [query, setQuery] = useState('')
  const [panelOpen, setPanelOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [lastPathname, setLastPathname] = useState(pathname)
  const wrapRef = useRef<HTMLDivElement>(null)

  if (pathname !== lastPathname) {
    setLastPathname(pathname)
    setMobileSearchOpen(false)
    setPanelOpen(false)
    setMenuOpen(false)
  }

  const hits = useMemo(() => searchNotes(query), [query])
  const canSearch = query.trim().length >= MIN_QUERY_LENGTH
  const showResults = panelOpen && canSearch

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setPanelOpen(false)
    }
    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [])

  useEffect(() => {
    if (!mobileSearchOpen && !menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMobileSearchOpen(false)
      setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileSearchOpen, menuOpen])

  const onQueryChange = (e: ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value)
    setPanelOpen(true)
  }

  const closeSearch = () => {
    setPanelOpen(false)
    setMobileSearchOpen(false)
  }

  const openMobileSearch = () => {
    setMobileSearchOpen(true)
    setPanelOpen(true)
  }

  return (
    <div className="layout">
      <header className="nav">
        <div className="nav__inner">
          <div className="nav__title-group">
            <button
              type="button"
              className="nav__menu-btn"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="site-sidebar"
              onClick={() => setMenuOpen((o) => !o)}
            >
              <svg width={18} height={18} viewBox="0 0 24 24" aria-hidden>
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <img
              className="nav__portrait"
              src={`${import.meta.env.BASE_URL}portrait.svg`}
              width={40}
              height={40}
              alt=""
            />
            <h1 className="nav__brand">
              <Link to="/" className="nav__brand-link">
                Amelia&apos;s Notes & Brain Dump.
              </Link>
            </h1>
          </div>
          <div className="nav__search-wrap" ref={wrapRef}>
            <label className="nav__search nav__search--desktop" aria-label="Search">
              <input
                type="search"
                placeholder="Search…"
                autoComplete="off"
                value={query}
                onChange={onQueryChange}
                onFocus={() => setPanelOpen(true)}
                aria-autocomplete="list"
                aria-controls="nav-search-results"
                aria-expanded={showResults}
              />
              <SearchResults
                id="nav-search-results"
                hits={hits}
                showEmpty={canSearch}
                hidden={!showResults}
                onSelect={closeSearch}
              />
            </label>
            <button
              type="button"
              className="nav__search-btn"
              aria-label="Open search"
              onClick={openMobileSearch}
            >
              <svg className="nav__search-btn-icon" width={18} height={18} viewBox="0 0 24 24" aria-hidden>
                <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M16.2 16.2 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {mobileSearchOpen && (
        <div className="nav__search-mobile" role="dialog" aria-modal="true" aria-label="Search notes">
          <button
            type="button"
            className="nav__search-mobile-backdrop"
            aria-label="Close search"
            onClick={() => setMobileSearchOpen(false)}
          />
          <div className="nav__search-mobile-panel">
            <label className="nav__search nav__search--mobile-field" aria-label="Search">
              <input
                type="search"
                placeholder="Search…"
                autoComplete="off"
                value={query}
                onChange={onQueryChange}
                onFocus={() => setPanelOpen(true)}
                aria-autocomplete="list"
                aria-controls="nav-search-results-mobile"
                aria-expanded={showResults}
                autoFocus
              />
            </label>
            <SearchResults
              id="nav-search-results-mobile"
              className="nav__search-results--mobile"
              hits={hits}
              showEmpty={canSearch}
              onSelect={closeSearch}
            />
          </div>
        </div>
      )}

      <div className="shell">
        {menuOpen && (
          <button
            type="button"
            className="shell__backdrop"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
        )}
        <aside id="site-sidebar" className={`shell__sidebar${menuOpen ? ' shell__sidebar--open' : ''}`}>
          <Sidebar />
        </aside>
        <main className="shell__main">
          <Outlet />
        </main>
      </div>

      <footer className="footer">
        <p>© {new Date().getFullYear()} Amelia Li</p>
      </footer>
    </div>
  )
}
