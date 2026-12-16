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

// `implements` garantit que la classe respecte le type partagé avec le front.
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

  @IsInt({ message: "L'année doit être un nombre entier" })
  @Min(0)
  @Max(new Date().getFullYear(), {
    message: "L'année ne peut pas être dans le futur",
  })
  publishedYear: number;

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
