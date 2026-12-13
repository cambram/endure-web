import { Link, Outlet } from 'react-router'
import { setAccessToken, useAccessToken } from './api.ts'

export function AppShell() {
  const accessToken = useAccessToken()

  return (
    <>
      <header className="app-header">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true" />
          Endure
        </Link>
        {accessToken && (
          <button type="button" className="header-action" onClick={() => setAccessToken(null)}>
            Log out
          </button>
        )}
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </>
  )
}
