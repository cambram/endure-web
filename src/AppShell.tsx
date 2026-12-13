import { Link, Outlet } from 'react-router'

export function AppShell() {
  return (
    <>
      <header className="app-header">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true" />
          Endure
        </Link>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </>
  )
}
