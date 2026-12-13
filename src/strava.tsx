import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from './api.ts'
import connectButton from './btn_strava_connect_with_orange.svg'

type UserDto = { id: string; email: string; timezone: string; stravaConnected: boolean; createdAtUtc: string }

type StravaStatus = 'loading' | 'connected' | 'disconnected' | 'failed'

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong.'
}

export function StravaCard() {
  const [status, setStatus] = useState<StravaStatus>('loading')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<UserDto>('/api/users/me').then(
      (user) => setStatus(user.stravaConnected ? 'connected' : 'disconnected'),
      (e) => {
        setError(errorMessage(e))
        setStatus('failed')
      },
    )
  }, [])

  async function connect() {
    setError(null)
    try {
      const { url } = await api<{ url: string }>('/api/strava/authorize-url')
      window.location.assign(url)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  if (status === 'loading') return null
  if (status === 'connected') return <p className="strava-connected">Strava connected</p>

  return (
    <div className="strava-card">
      <p className="muted">Link Strava and your training will appear here.</p>
      {status === 'disconnected' && (
        <button type="button" className="strava-connect" onClick={connect}>
          <img src={connectButton} alt="Connect with Strava" width={237} height={48} />
        </button>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export function StravaCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [apiError, setApiError] = useState<string | null>(null)
  const posted = useRef(false) // a code is single-use, so StrictMode's second effect must not post again

  const code = params.get('code')
  const state = params.get('state')
  const scope = params.get('scope') ?? ''
  const error =
    params.get('error') === 'access_denied'
      ? 'You denied access, so Strava was not connected.'
      : !code || !state
        ? 'Strava did not send back a code. Start the connection again from the dashboard.'
        : apiError

  useEffect(() => {
    if (!code || !state || params.get('error') || posted.current) return
    posted.current = true
    api<UserDto>('/api/strava/connect', { method: 'POST', body: { code, state, scope } }).then(
      () => navigate('/', { replace: true }),
      (e) => setApiError(errorMessage(e)),
    )
  }, [code, state, scope, params, navigate])

  if (error === null) return <p className="muted">Connecting Strava…</p>
  return (
    <section className="panel">
      <h1 className="divider-heading">Strava Not Connected</h1>
      <p className="form-error" role="alert">
        {error}
      </p>
      <p>
        <Link to="/">Back to the dashboard</Link>
      </p>
    </section>
  )
}
