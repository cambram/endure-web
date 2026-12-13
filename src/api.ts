const apiUrl = import.meta.env.VITE_API_URL

if (!apiUrl) {
  throw new Error('VITE_API_URL is not set. Add it to .env.development or the build environment.')
}

export const accessTokenStorageKey = 'endure.accessToken'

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
  const accessToken = localStorage.getItem(accessTokenStorageKey)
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
  const fallback = `The request failed with status ${response.status}.`
  if (!response.headers.get('Content-Type')?.includes('application/problem+json')) {
    return fallback
  }
  const problem = (await response.json()) as ProblemDetails
  return problem.detail ?? problem.title ?? fallback
}
