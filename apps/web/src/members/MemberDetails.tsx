import { useEffect, useState } from 'react'
import type { Id, MemberWithLoans } from '@projet/shared'
import { membersApi } from '../api/members'
import { formatDate, LOAN_STATUS } from '../loans/status'
import { secondaryButtonClass } from '../ui/styles'

/** Fiche d'un membre avec l'historique de ses emprunts. */
export function MemberDetails({ memberId, onClose }: { memberId: Id; onClose: () => void }) {
  const [member, setMember] = useState<MemberWithLoans | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    membersApi
      .get(memberId)
      .then(setMember)
      .catch((err: Error) => setError(err.message))
  }, [memberId])

  if (error) return <p className="text-red-700">{error}</p>
  if (!member) return <p className="animate-pulse text-slate-500">Chargement…</p>

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          {member.firstName} {member.lastName}
        </h2>
        <p className="text-sm text-slate-500">
          {member.email} · membre depuis le {formatDate(member.createdAt)}
        </p>
      </div>

      <div>
        <h3 className="mb-2 font-medium text-slate-700">
          Historique des emprunts ({member.loans.length})
        </h3>

        {member.loans.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
            Aucun emprunt pour l'instant.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {member.loans.map((loan) => (
              <li key={loan.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="font-medium text-slate-900">{loan.book.title}</p>
                  <p className="text-xs text-slate-500">
                    Emprunté le {formatDate(loan.borrowedAt)} ·{' '}
                    {/* Grâce à l'union discriminée, TS sait que returnedAt existe si status === 'rendu' */}
                    {loan.status === 'rendu'
                      ? `rendu le ${formatDate(loan.returnedAt)}`
                      : `à rendre le ${formatDate(loan.dueDate)}`}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${LOAN_STATUS[loan.status].className}`}
                >
                  {LOAN_STATUS[loan.status].label}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex justify-end">
        <button onClick={onClose} className={secondaryButtonClass}>
          Fermer
        </button>
      </div>
    </div>
  )
}
