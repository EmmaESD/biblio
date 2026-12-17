import type { CreateBookDto as CreateBookContract } from '@projet/shared';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { Genre } from '../../generated/prisma/enums';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/**
 * Corps de `POST /books` : règles de validation et de normalisation d'un livre.
 *
 * @remarks
 * `implements` garantit que la classe respecte le type partagé avec le front.
 * Le `ValidationPipe` global applique d'abord les `@Transform`, puis les règles ;
 * en cas d'échec il répond **400** avec `message: string[]` (un message par
 * champ invalide). Tout champ non déclaré ici est refusé (`forbidNonWhitelisted`).
 *
 * Normalisations (effets de bord sur les données reçues) :
 * - `title` et `author` sont `trim()` : `'   '` devient `''` et est donc refusé ;
 * - `isbn` est débarrassé de ses espaces et tirets ; une chaîne vide devient `undefined`.
 *
 * @example
 * ```json
 * {
 *   "title": "  Les Misérables ",
 *   "author": "Victor Hugo",
 *   "genre": "roman",
 *   "publishedYear": 1862,
 *   "isbn": "978-2-07-040922-8"
 * }
 * ```
 * est enregistré avec `title: "Les Misérables"` et `isbn: "9782070409228"`.
 */
export class CreateBookDto implements CreateBookContract {
  @Transform(trim)
  @IsString({ message: 'Le titre est obligatoire' })
  @IsNotEmpty({ message: 'Le titre est obligatoire' })
  title: string;

  @Transform(trim)
  @IsString({ message: "L'auteur est obligatoire" })
  @IsNotEmpty({ message: "L'auteur est obligatoire" })
  author: string;

  @IsEnum(Genre, { message: 'Genre invalide' })
  genre: Genre;

  /**
   * Année de publication, entre 0 et l'année en cours (incluses).
   *
   * @remarks
   * La borne max est calculée **au chargement du module** (démarrage de l'API) :
   * si le serveur tourne sans redémarrer au passage du 1er janvier, l'année
   * nouvelle reste refusée jusqu'au prochain redémarrage.
   * Une chaîne (`"1862"`) est refusée : le front doit envoyer un nombre.
   */
  @IsInt({ message: "L'année doit être un nombre entier" })
  @Min(0)
  @Max(new Date().getFullYear(), {
    message: "L'année ne peut pas être dans le futur",
  })
  publishedYear: number;

  /**
   * ISBN facultatif : 10 caractères (9 chiffres + chiffre ou `X`) ou 13 chiffres.
   *
   * @remarks
   * Seul le format est vérifié, pas la clé de contrôle : un ISBN bien formé
   * mais inexistant est accepté. Le `X` final doit être en majuscule.
   */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.replace(/[\s-]/g, '') || undefined
      : value,
  )
  @Matches(/^(\d{9}[\dX]|\d{13})$/, {
    message: "L'ISBN doit contenir 10 ou 13 chiffres",
  })
  isbn?: string;
}
