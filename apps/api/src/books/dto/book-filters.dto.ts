import type { BookFilters } from '@projet/shared';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { Genre } from '../../generated/prisma/enums';

// Paramètres de requête de GET /books (ex. ?search=hugo&genre=roman&available=true)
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
