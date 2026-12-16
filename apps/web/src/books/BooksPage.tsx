import { useEffect, useState } from 'react'
import type { Book, BookFilters, BookWithAvailability, CreateBookDto, Genre } from '@projet/shared'
import { booksApi } from '../api/books'
import { ApiRequestError } from '../api/client'
import { Modal } from '../ui/Modal'
import { inputClass, primaryButtonClass } from '../ui/styles'
import { BookForm } from './BookForm'
import { GENRE_LABELS, GENRES } from './genres'

/** État du formulaire : fermé, création, ou modification d'un livre donné. */
type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; book: Book }

type AvailabilityFilter = 'all' | 'available' | 'borrowed'

export function BooksPage() {
  const [books, setBooks] = useState<BookWithAvailability[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>({ mode: 'closed' })

  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState<Genre | ''>('')
  const [availability, setAvailability] = useState<AvailabilityFilter>('all')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const filters: BookFilters = {
      search: search.trim() || undefined,
      genre: genre || undefined,
      available: availability === 'all' ? undefined : availability === 'available',
    }

    // Petit délai pour ne pas appeler l'API à chaque frappe
    const timer = setTimeout(() => {
      setLoading(true)
      booksApi
        .list(filters)
        .then((data) => {
          setBooks(data)
          setError(null)
        })
        .catch((err: Error) => setError(err.message))
        .finally(() => setLoading(false))
    }, 250)

    return () => clearTimeout(timer)
  }, [search, genre, availability, reloadKey])

  const reload = () => setReloadKey((k) => k + 1)

  async function handleSubmit(dto: CreateBookDto) {
    if (form.mode === 'edit') {
      await booksApi.update(form.book.id, dto)
    } else {
      await booksApi.create(dto)
    }
    setForm({ mode: 'closed' })
    reload()
  }

  async function handleDelete(book: Book) {
    if (!confirm(`Supprimer « ${book.title} » ?`)) return
    try {
      await booksApi.remove(book.id)
      reload()
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Suppression impossible')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-slate-900">Livres</h2>
        <button onClick={() => setForm({ mode: 'create' })} className={primaryButtonClass}>
          + Ajouter un livre
        </button>
      </div>

      {/* Filtres */}
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          type="search"
          placeholder="Rechercher un titre ou un auteur…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={inputClass}
        />
        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value as Genre | '')}
          className={inputClass}
        >
          <option value="">Tous les genres</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {GENRE_LABELS[g]}
            </option>
          ))}
        </select>
        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value as AvailabilityFilter)}
          className={inputClass}
        >
          <option value="all">Tous les livres</option>
          <option value="available">Disponibles</option>
          <option value="borrowed">Empruntés</option>
        </select>
      </div>

      {error && (
        <div className="flex items-start justify-between gap-4 rounded-lg bg-red-50 px-4 py-3 text-red-700">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="font-bold" aria-label="Fermer">
            ×
          </button>
        </div>
      )}

      {/* Tableau */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Titre</th>
              <th className="px-4 py-3 font-medium">Auteur</th>
              <th className="px-4 py-3 font-medium">Genre</th>
              <th className="px-4 py-3 font-medium">Année</th>
              <th className="px-4 py-3 font-medium">Statut</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {books.map((book) => (
              <tr key={book.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {book.title}
                  {book.isbn && (
                    <span className="block text-xs font-normal text-slate-400">
                      ISBN {book.isbn}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-700">{book.author}</td>
                <td className="px-4 py-3 text-slate-700">{GENRE_LABELS[book.genre]}</td>
                <td className="px-4 py-3 text-slate-700">{book.publishedYear}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      book.available
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {book.available ? 'Disponible' : 'Emprunté'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    onClick={() => setForm({ mode: 'edit', book })}
                    className="rounded px-2 py-1 text-blue-600 hover:bg-blue-50"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => handleDelete(book)}
                    className="rounded px-2 py-1 text-red-600 hover:bg-red-50"
                  >
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && books.length === 0 && (
          <p className="px-4 py-8 text-center text-slate-500">Aucun livre trouvé.</p>
        )}
        {loading && books.length === 0 && (
          <p className="animate-pulse px-4 py-8 text-center text-slate-500">Chargement…</p>
        )}
      </div>

      {/* Fenêtre du formulaire */}
      {form.mode !== 'closed' && (
        <Modal onClose={() => setForm({ mode: 'closed' })}>
          <BookForm
            key={form.mode === 'edit' ? form.book.id : 'new'}
            book={form.mode === 'edit' ? form.book : undefined}
            onSubmit={handleSubmit}
            onCancel={() => setForm({ mode: 'closed' })}
          />
        </Modal>
      )}
    </div>
  )
}
