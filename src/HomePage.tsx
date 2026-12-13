import { useEffect, useState } from 'react'
import { api } from './api.ts'

type AppUserDto = {
  id: string
  email: string
  timezone: string
  createdAtUtc: string
}

export function HomePage() {
  const [appUser, setAppUser] = useState<AppUserDto | null>(null)

  useEffect(() => {
    api<AppUserDto>('/api/users/me').then(setAppUser, () => {})
  }, [])

  return (
    <section className="panel">
      <h1 className="divider-heading">Your Campaign Awaits</h1>
      {appUser && <p>Signed in as {appUser.email}</p>}
      <p className="muted">Choose your race, pick your class and prepare for the final boss.</p>
    </section>
  )
}
