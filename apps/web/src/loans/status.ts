import type { IsoDate, LoanStatus } from '@projet/shared'

// Record<LoanStatus, ...> : un libellé et une couleur pour chaque statut possible.
export const LOAN_STATUS: Record<LoanStatus, { label: string; className: string }> = {
  en_cours: { label: 'En cours', className: 'bg-blue-100 text-blue-700' },
  en_retard: { label: 'En retard', className: 'bg-red-100 text-red-700' },
  rendu: { label: 'Rendu', className: 'bg-slate-100 text-slate-600' },
}

/**
 * Formate une date ISO en date courte française (jj/mm/aaaa).
 *
 * @param iso - Date au format ISO 8601, telle que renvoyée par l'API.
 * @returns La date formatée, ex. `'17/12/2026'`.
 *
 * @remarks
 * La date est affichée dans le **fuseau du navigateur** : `2026-12-16T23:30:00Z`
 * s'affiche `17/12/2026` en France. Une chaîne invalide donne `'Invalid Date'`
 * (aucune exception levée).
 *
 * @example
 * ```ts
 * formatDate('2026-12-16T10:00:00.000Z') // '16/12/2026'
 * ```
 */
export const formatDate =(iso: IsoDate) => new Date(iso).toLocaleDateString('fr-FR')
