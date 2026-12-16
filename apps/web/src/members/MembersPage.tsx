import { useEffect, useState } from 'react'
import type { CreateMemberDto, Member, MemberWithLoanCount } from '@projet/shared'
import { ApiRequestError } from '../api/client'
import { membersApi } from '../api/members'
import { formatDate } from '../loans/status'
import { Modal } from '../ui/Modal'
import { inputClass, primaryButtonClass } from '../ui/styles'
import { MemberDetails } from './MemberDetails'
import { MemberForm } from './MemberForm'

/** Fenêtre ouverte : aucune, création, modification ou fiche détaillée. */
type ModalState =
  | { mode: 'closed' }
  | { mode: 'create' }
  | { mode: 'edit'; member: Member }
  | { mode: 'details'; member: Member }

export function MembersPage() {
  const [members, setMembers] = useState<MemberWithLoanCount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' })
  const [search, setSearch] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      membersApi
        .list({ search: search.trim() || undefined })
        .then((data) => {
          setMembers(data)
          setError(null)
        })
        .catch((err: Error) => setError(err.message))
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(timer)
  }, [search, reloadKey])

  const reload = () => setReloadKey((k) => k + 1)
  const close = () => setModal({ mode: 'closed' })

  async function handleSubmit(dto: CreateMemberDto) {
    if (modal.mode === 'edit') {
      await membersApi.update(modal.member.id, dto)
    } else {
      await membersApi.create(dto)
    }
    close()
    reload()
  }

  async function handleDelete(member: Member) {
    if (!confirm(`Supprimer ${member.firstName} ${member.lastName} ?`)) return
    try {
      await membersApi.remove(member.id)
      reload()
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Suppression impossible')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-slate-900">Membres</h2>
        <button onClick={() => setModal({ mode: 'create' })} className={primaryButtonClass}>
          + Ajouter un membre
        </button>
      </div>

      <input
        type="search"
        placeholder="Rechercher par nom, prénom ou email…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className={`${inputClass} sm:max-w-sm`}
      />

      {error && (
        <div className="flex items-start justify-between gap-4 rounded-lg bg-red-50 px-4 py-3 text-red-700">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="font-bold" aria-label="Fermer">
            ×
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Nom</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Membre depuis</th>
              <th className="px-4 py-3 font-medium">Emprunts en cours</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((member) => (
              <tr key={member.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <button
                    onClick={() => setModal({ mode: 'details', member })}
                    className="font-medium text-slate-900 hover:text-blue-600 hover:underline"
                  >
                    {member.lastName.toUpperCase()} {member.firstName}
                  </button>
                </td>
                <td className="px-4 py-3 text-slate-700">{member.email}</td>
                <td className="px-4 py-3 text-slate-700">{formatDate(member.createdAt)}</td>
                <td className="px-4 py-3">
                  <span className="text-slate-700">{member.activeLoanCount} / 3</span>
                  {member.overdueLoanCount > 0 && (
                    <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                      {member.overdueLoanCount} en retard
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    onClick={() => setModal({ mode: 'edit', member })}
                    className="rounded px-2 py-1 text-blue-600 hover:bg-blue-50"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => handleDelete(member)}
                    className="rounded px-2 py-1 text-red-600 hover:bg-red-50"
                  >
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && members.length === 0 && (
          <p className="px-4 py-8 text-center text-slate-500">Aucun membre trouvé.</p>
        )}
        {loading && members.length === 0 && (
          <p className="animate-pulse px-4 py-8 text-center text-slate-500">Chargement…</p>
        )}
      </div>

      {modal.mode === 'details' && (
        <Modal onClose={close} size="lg">
          <MemberDetails memberId={modal.member.id} onClose={close} />
        </Modal>
      )}

      {(modal.mode === 'create' || modal.mode === 'edit') && (
        <Modal onClose={close}>
          <MemberForm
            key={modal.mode === 'edit' ? modal.member.id : 'new'}
            member={modal.mode === 'edit' ? modal.member : undefined}
            onSubmit={handleSubmit}
            onCancel={close}
          />
        </Modal>
      )}
    </div>
  )
}
