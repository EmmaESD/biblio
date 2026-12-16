import type { CreateMemberDto as CreateMemberContract } from '@projet/shared';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Les décorateurs de validation s'exécutent de bas en haut :
// on vérifie d'abord le type, puis la présence, puis la longueur.
export class CreateMemberDto implements CreateMemberContract {
  @Transform(trim)
  @MaxLength(100, { message: 'Le prénom est trop long (100 caractères max.)' })
  @IsNotEmpty({ message: 'Le prénom est obligatoire' })
  @IsString({ message: 'Le prénom est obligatoire' })
  firstName: string;

  @Transform(trim)
  @MaxLength(100, { message: 'Le nom est trop long (100 caractères max.)' })
  @IsNotEmpty({ message: 'Le nom est obligatoire' })
  @IsString({ message: 'Le nom est obligatoire' })
  lastName: string;

  // L'email est enregistré en minuscules pour éviter les doublons "Jean@x.fr" / "jean@x.fr"
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: "L'email n'est pas valide" })
  email: string;
}
