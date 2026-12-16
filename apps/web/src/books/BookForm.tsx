import { useState, type FormEvent } from 'react'
import type { Book, CreateBookDto, Genre } from '@projet/shared'
import { ApiRequestError } from '../api/client'
import { ErrorList } from '../ui/ErrorList'
import { Field } from '../ui/Field'
import { inputClass, primaryButtonClass, secondaryButtonClass } from '../ui/styles'
import { GENRE_LABELS, GENRES } from './genres'

interface BookFormProps {
  /** Livre à modifier ; absent = création. */
  book?: Book
  onSubmit: (dto: CreateBookDto) => Promise<void>
  onCancel: () => void
}

/** Valeurs du formulaire : tout est en string, comme dans les <input>. */
type FormValues = Record<keyof CreateBookDto, string>

function toFormValues(book?: Book): FormValues {
  return {
    title: book?.title ?? '',
    author: book?.author ?? '',
    genre: book?.genre ?? 'roman',
    publishedYear: book ? String(book.publishedYear) : '',
    isbn: book?.isbn ?? '',
  }
}

function toDto(values: FormValues): CreateBookDto {
  return {
    title: values.title,
    author: values.author,
    genre: values.genre as Genre,
    publishedYear: Number(values.publishedYear),
    ...(values.isbn.trim() && { isbn: values.isbn }),
  }
}

export function BookForm({ book, onSubmit, onCancel }: BookFormProps) {
  const [values, setValues] = useState<FormValues>(() => toFormValues(book))
  const [errors, setErrors] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  const set = (field: keyof FormValues) => (value: string) =>
    setValues((v) => ({ ...v, [field]: value }))

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setErrors([])
    try {
      await onSubmit(toDto(values))
    } catch (err) {
      setErrors(err instanceof ApiRequestError ? err.messages : ['Erreur inattendue'])
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">
        {book ? 'Modifier le livre' : 'Ajouter un livre'}
      </h2>

      <ErrorList errors={errors} />

      <Field label="Titre">
        <input
          required
          value={values.title}
          onChange={(e) => set('title')(e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field label="Auteur">
        <input
          required
          value={values.author}
          onChange={(e) => set('author')(e.target.value)}
          className={inputClass}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Genre">
          <select
            value={values.genre}
            onChange={(e) => set('genre')(e.target.value)}
            className={inputClass}
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {GENRE_LABELS[g]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Année de publication">
          <input
            required
            type="number"
            value={values.publishedYear}
            onChange={(e) => set('publishedYear')(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="ISBN (facultatif)">
        <input
          value={values.isbn}
          onChange={(e) => set('isbn')(e.target.value)}
          placeholder="978-2-07-040850-4"
          className={inputClass}
        />
      </Field>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>
          Annuler
        </button>
        <button type="submit" disabled={submitting} className={primaryButtonClass}>
          {submitting ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </form>
  )
}
