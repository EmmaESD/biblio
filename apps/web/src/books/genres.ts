import type { Genre } from '@projet/shared'

// Record<Genre, string> oblige à donner un libellé pour CHAQUE genre :
// si on ajoute un genre dans le type partagé, TypeScript signale l'oubli ici.
export const GENRE_LABELS: Record<Genre, string> = {
  roman: 'Roman',
  bd: 'BD',
  science: 'Science',
  histoire: 'Histoire',
  jeunesse: 'Jeunesse',
  autre: 'Autre',
}

export const GENRES = Object.keys(GENRE_LABELS) as Genre[]
