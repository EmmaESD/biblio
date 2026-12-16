import type {
  Book,
  BookFilters,
  BookWithAvailability,
  CreateBookDto,
  Id,
  UpdateBookDto,
} from '@projet/shared'
import { request } from './client'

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
