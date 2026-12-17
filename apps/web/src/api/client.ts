import type { ApiErrorCode } from '@projet/shared'

/**
 * Erreur levée par {@link request} quand l'API répond avec un statut HTTP d'erreur.
 *
 * @remarks
 * `messages` contient toujours au moins un message affichable tel quel à
 * l'utilisateur (ex. avec `<ErrorList errors={err.messages} />`).
 * `code` n'est présent que pour les erreurs métier (`ApiError`) ; il est
 * absent pour les erreurs de validation (400) et les erreurs inattendues.
 *
 * @example
 * ```ts
 * try {
 *   await membersApi.remove(id)
 * } catch (err) {
 *   if (err instanceof ApiRequestError && err.code === 'HAS_ACTIVE_LOAN') {
 *     // message adapté
 *   }
 * }
 * ```
 */
export class ApiRequestError extends Error {
  readonly status: number
  readonly messages: string[]
  readonly code?: ApiErrorCode

  /**
   * @param status - Code HTTP de la réponse.
   * @param messages - Messages d'erreur ; joints par un saut de ligne dans `message`.
   * @param code - Code métier éventuel renvoyé par l'API.
   */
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

/**
 * Appel générique à l'API REST (préfixe `/api`, JSON).
 *
 * @typeParam T - Type du corps de réponse attendu, choisi par l'appelant.
 * @param path - Chemin relatif à `/api`, commençant par `/` (ex. `/books?genre=bd`).
 * Les paramètres de requête doivent déjà être encodés.
 * @param init - Options `fetch` (méthode, body déjà sérialisé en JSON…). Les
 * en-têtes fournis sont fusionnés avec `Content-Type: application/json` et
 * peuvent le surcharger.
 * @returns Le corps JSON de la réponse, ou `undefined` pour une réponse 204.
 * @throws {@link ApiRequestError} si le statut HTTP n'est pas 2xx. Le message est
 * extrait du corps (`message` texte ou tableau) ; si le corps n'est pas du JSON
 * lisible, le message de repli est `Erreur HTTP <status>`.
 * @throws `TypeError` (de `fetch`) en cas d'erreur réseau (API éteinte, CORS…) :
 * ce n'est **pas** une `ApiRequestError`, l'appelant doit prévoir ce cas.
 *
 * @remarks
 * `T` n'est pas vérifié à l'exécution : la réponse est simplement castée.
 * La cohérence repose sur les types partagés de `@projet/shared`.
 * Une réponse 2xx autre que 204 sans corps JSON provoquerait une `SyntaxError`.
 *
 * @example
 * ```ts
 * const books = await request<BookWithAvailability[]>('/books?available=true')
 * await request<void>(`/books/${id}`, { method: 'DELETE' }) // 204 → undefined
 * ```
 */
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
