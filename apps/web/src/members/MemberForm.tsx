import { useState, type FormEvent } from 'react'
import type { CreateMemberDto, Member } from '@projet/shared'
import { ApiRequestError } from '../api/client'
import { ErrorList } from '../ui/ErrorList'
import { Field } from '../ui/Field'
import { inputClass, primaryButtonClass, secondaryButtonClass } from '../ui/styles'

interface MemberFormProps {
  /** Membre à modifier ; absent = création. */
  member?: Member
  onSubmit: (dto: CreateMemberDto) => Promise<void>
  onCancel: () => void
}

export function MemberForm({ member, onSubmit, onCancel }: MemberFormProps) {
  // Ici tous les champs sont des string : on peut utiliser directement CreateMemberDto
  const [values, setValues] = useState<CreateMemberDto>({
    firstName: member?.firstName ?? '',
    lastName: member?.lastName ?? '',
    email: member?.email ?? '',
  })
  const [errors, setErrors] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  const set = (field: keyof CreateMemberDto) => (value: string) =>
    setValues((v) => ({ ...v, [field]: value }))

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setErrors([])
    try {
      await onSubmit(values)
    } catch (err) {
      setErrors(err instanceof ApiRequestError ? err.messages : ['Erreur inattendue'])
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">
        {member ? 'Modifier le membre' : 'Ajouter un membre'}
      </h2>

      <ErrorList errors={errors} />

      <div className="grid grid-cols-2 gap-4">
        <Field label="Prénom">
          <input
            required
            value={values.firstName}
            onChange={(e) => set('firstName')(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Nom">
          <input
            required
            value={values.lastName}
            onChange={(e) => set('lastName')(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Email">
        <input
          required
          type="email"
          value={values.email}
          onChange={(e) => set('email')(e.target.value)}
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
