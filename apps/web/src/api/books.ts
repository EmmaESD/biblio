import type {
  Book,
  BookFilters,
  BookWithAvailability,
  CreateBookDto,
  Id,
  UpdateBookDto,
} from '@projet/shared'
import { request } from './client'

/**
 * Sérialise les filtres de livres en chaîne de requête.
 *
 * @param filters - Filtres à sérialiser.
 * @returns `''` si aucun filtre n'est actif, sinon `?clé=valeur&…` (valeurs encodées).
 *
 * @remarks
 * `search` et `genre` vides sont omis. `available: false` est en revanche
 * **conservé** (`?available=false`) : il signifie « livres empruntés », ce qui
 * est différent de « pas de filtre ».
 *
 * @example
 * ```ts
 * toQueryString({ search: 'hugo', available: false }) // '?search=hugo&available=false'
 * toQueryString({ search: '' })                       // ''
 * ```
 */
function toQueryString(filters: BookFilters): string {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.genre) params.set('genre', filters.genre)
  if (filters.available !== undefined) params.set('available', String(filters.available))
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export const booksApi = {
  list: (filters: BookFilters = {}) =>
    request<BookWithAvailability[]>(`/books${toQueryString(filters)}`),

  get: (id: Id) => request<BookWithAvailability>(`/books/${id}`),

  create: (dto: CreateBookDto) =>
    request<Book>('/books', { method: 'POST', body: JSON.stringify(dto) }),

  update: (id: Id, dto: UpdateBookDto) =>
    request<Book>(`/books/${id}`, { method: 'PATCH', body: JSON.stringify(dto) }),

  remove: (id: Id) => request<void>(`/books/${id}`, { method: 'DELETE' }),
}
