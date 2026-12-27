import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useParams,
} from 'react-router-dom'
import Layout from './Layout'
import Home from './pages/Home'
import CategoryPage from './pages/CategoryPage'
import NotePage from './pages/NotePage'
import './App.css'

function routerBasename(): string | undefined {
  const raw = import.meta.env.BASE_URL
  if (raw !== './' && raw !== '/') {
    return raw.replace(/\/$/, '') || undefined
  }
  // Relative production base: custom domain is at /; GitHub project pages are /repo/...
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
    const first = window.location.pathname.split('/').filter(Boolean)[0]
    if (first) return `/${first}`
  }
  return undefined
}

function LegacyDatabaseIntroNoteRedirect() {
  const { notePath } = useParams<{ notePath: string }>()
  if (!notePath) return <Navigate to="/category/database-intro" replace />
  return (
    <Navigate
      to={`/category/database-intro/note/${encodeURIComponent(notePath)}`}
      replace
    />
  )
}

export default function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          {['sql-notes', 'sql-notes-for-ta'].map((legacyId) => [
            <Route
              key={legacyId}
              path={`/category/${legacyId}`}
              element={<Navigate to="/category/database-intro" replace />}
            />,
            <Route
              key={`${legacyId}-note`}
              path={`/category/${legacyId}/note/:notePath`}
              element={<LegacyDatabaseIntroNoteRedirect />}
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
