import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, Outlet } from 'react-router'
import { api, setAccessToken, useAccessToken } from './api.ts'

type AccessTokenDto = {
  accessToken: string
  expiresAtUtc: string
}

type Credentials = {
  email: string
  password: string
}

async function logIn(credentials: Credentials) {
  const { accessToken } = await api<AccessTokenDto>('/api/users/login', { method: 'POST', body: credentials })
  setAccessToken(accessToken)
}

async function register(credentials: Credentials) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  await api('/api/users/register', { method: 'POST', body: { ...credentials, timezone } })
  await logIn(credentials)
}

export function RequireAuth() {
  const accessToken = useAccessToken()
  if (!accessToken) {
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}

export function LoginPage() {
  return (
    <AuthForm
      title="Enter the Realm"
      submitLabel="Log in"
      submit={logIn}
      passwordAutoComplete="current-password"
      footer={
        <>
          New here? <Link to="/register">Create an account</Link>
        </>
      }
    />
  )
}

export function RegisterPage() {
  return (
    <AuthForm
      title="Begin Your Campaign"
      submitLabel="Create account"
      submit={register}
      passwordAutoComplete="new-password"
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    />
  )
}

type AuthFormProps = {
  title: string
  submitLabel: string
  submit: (credentials: Credentials) => Promise<void>
  passwordAutoComplete: 'current-password' | 'new-password'
  footer: ReactNode
}

function AuthForm({ title, submitLabel, submit, passwordAutoComplete, footer }: AuthFormProps) {
  const accessToken = useAccessToken()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (accessToken) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(null)
    setPending(true)
    try {
      await submit({ email: String(form.get('email')), password: String(form.get('password')) })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong.')
      setPending(false)
    }
  }

  return (
    <section className="panel auth-panel">
      <h1 className="divider-heading">{title}</h1>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete={passwordAutoComplete} required />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending}>
          {submitLabel}
        </button>
      </form>
      <p className="muted">{footer}</p>
    </section>
  )
}
