import { PartialType } from '@nestjs/mapped-types';
import type { UpdateBookDto as UpdateBookContract } from '@projet/shared';
import { CreateBookDto } from './create-book.dto';

// PartialType = équivalent de Partial<T> qui conserve les règles de validation.
export class UpdateBookDto
  extends PartialType(CreateBookDto)
  implements UpdateBookContract {}
