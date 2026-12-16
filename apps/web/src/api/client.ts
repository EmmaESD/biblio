import type { ApiErrorCode } from '@projet/shared'

/** Erreur renvoyée par l'API, avec le message à afficher à l'utilisateur. */
export class ApiRequestError extends Error {
  readonly status: number
  readonly messages: string[]
  readonly code?: ApiErrorCode

  constructor(status: number, messages: string[], code?: ApiErrorCode) {
    super(messages.join('\n'))
    this.status = status
    this.messages = messages
    this.code = code
  }
}

/** Corps d'erreur possible : nos erreurs métier (ApiError) ou celles de ValidationPipe. */
interface ErrorBody {
  code?: ApiErrorCode
  message?: string | string[]
}

/** Appel générique à l'API : le type de retour T est choisi par l'appelant. */
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as ErrorBody
    const messages = Array.isArray(body.message)
      ? body.message
      : [body.message ?? `Erreur HTTP ${res.status}`]
    throw new ApiRequestError(res.status, messages, body.code)
  }

  // 204 No Content : pas de corps à lire
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}
