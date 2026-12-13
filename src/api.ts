import { useSyncExternalStore } from 'react'

const apiUrl = import.meta.env.VITE_API_URL

if (!apiUrl) {
  throw new Error('VITE_API_URL is not set. Add it to .env.development or the build environment.')
}

export const accessTokenStorageKey = 'endure.accessToken'
const accessTokenChanged = 'endure.accessTokenChanged'

export function setAccessToken(accessToken: string | null) {
  if (accessToken === null) {
    localStorage.removeItem(accessTokenStorageKey)
  } else {
    localStorage.setItem(accessTokenStorageKey, accessToken)
  }
  window.dispatchEvent(new Event(accessTokenChanged))
}

function subscribeToAccessToken(onChange: () => void) {
  window.addEventListener(accessTokenChanged, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(accessTokenChanged, onChange)
    window.removeEventListener('storage', onChange)
  }
}

function readAccessToken() {
  return localStorage.getItem(accessTokenStorageKey)
}

export function useAccessToken() {
  return useSyncExternalStore(subscribeToAccessToken, readAccessToken)
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type ApiRequest = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

export async function api<T>(path: string, request: ApiRequest = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  const accessToken = readAccessToken()
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }

  let body: string | undefined
  if (request.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(request.body)
  }

  const response = await fetch(`${apiUrl}${path}`, { method: request.method ?? 'GET', headers, body })
  if (!response.ok) {
    if (response.status === 401) {
      setAccessToken(null)
    }
    throw new ApiError(response.status, await readErrorMessage(response))
  }
  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

type ProblemDetails = {
  title?: string
  detail?: string
}

async function readErrorMessage(response: Response): Promise<string> {
  if (response.status === 429) {
    return 'Too many attempts. Wait a minute, then try again.'
  }
  const fallback = `The request failed with status ${response.status}.`
  if (!response.headers.get('Content-Type')?.includes('application/problem+json')) {
    return fallback
  }
  const problem = (await response.json()) as ProblemDetails
  return problem.detail ?? problem.title ?? fallback
}
