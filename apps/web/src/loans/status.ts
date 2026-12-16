import type { IsoDate, LoanStatus } from '@projet/shared'

// Record<LoanStatus, ...> : un libellé et une couleur pour chaque statut possible.
export const LOAN_STATUS: Record<LoanStatus, { label: string; className: string }> = {
  en_cours: { label: 'En cours', className: 'bg-blue-100 text-blue-700' },
  en_retard: { label: 'En retard', className: 'bg-red-100 text-red-700' },
  rendu: { label: 'Rendu', className: 'bg-slate-100 text-slate-600' },
}

export const formatDate = (iso: IsoDate) => new Date(iso).toLocaleDateString('fr-FR')
