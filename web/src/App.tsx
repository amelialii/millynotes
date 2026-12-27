// App routes. Old category URLs (`sql-notes`, `sql-notes-for-ta`) redirect to `database-intro`.
// With a relative build base on GitHub project pages, the router base is the repo segment.

import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import Layout from './Layout'
import { categoryPath, noteViewPath } from './lib/paths'
import CategoryPage from './pages/CategoryPage'
import Home from './pages/Home'
import NotePage from './pages/NotePage'
import './App.css'

const LEGACY_CATEGORY_IDS = ['sql-notes', 'sql-notes-for-ta']
const LEGACY_TARGET_ID = 'database-intro'

function routerBasename(): string | undefined {
  const base = import.meta.env.BASE_URL
  if (base !== './' && base !== '/') return base.replace(/\/$/, '') || undefined
  if (window.location.hostname.endsWith('github.io')) {
    const first = window.location.pathname.split('/').filter(Boolean)[0]
    if (first) return `/${first}`
  }
  return undefined
}

function LegacyNoteRedirect() {
  const { notePath } = useParams<{ notePath: string }>()
  const to = notePath ? noteViewPath(LEGACY_TARGET_ID, notePath) : categoryPath(LEGACY_TARGET_ID)
  return <Navigate to={to} replace />
}

export default function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          {LEGACY_CATEGORY_IDS.map((legacyId) => [
            <Route
              key={legacyId}
              path={`/category/${legacyId}`}
              element={<Navigate to={categoryPath(LEGACY_TARGET_ID)} replace />}
            />,
            <Route
              key={`${legacyId}-note`}
              path={`/category/${legacyId}/note/:notePath`}
              element={<LegacyNoteRedirect />}
            />,
          ])}
          <Route path="/category/:categoryId/note/:notePath" element={<NotePage />} />
          <Route path="/category/:categoryId" element={<CategoryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
