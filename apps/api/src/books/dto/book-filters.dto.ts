import type { BookFilters } from '@projet/shared';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { Genre } from '../../generated/prisma/enums';

/**
 * Paramètres de requête de `GET /books`. Tous sont facultatifs et cumulables.
 *
 * @remarks
 * Dans une URL, tout arrive sous forme de chaîne : `available` est donc
 * converti explicitement. Seules les valeurs exactes `"true"` et `"false"` sont
 * acceptées ; `?available=1` ou `?available=` produisent une erreur 400.
 *
 * @example
 * `GET /api/books?search=hugo&genre=roman&available=true`
 */
export class BookFiltersDto implements BookFilters {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(Genre, { message: 'Genre invalide' })
  genre?: Genre;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean({ message: 'available doit valoir true ou false' })
  available?: boolean;
}
