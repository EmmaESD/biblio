import { PartialType } from '@nestjs/mapped-types';
import type { UpdateMemberDto as UpdateMemberContract } from '@projet/shared';
import { CreateMemberDto } from './create-member.dto';

export class UpdateMemberDto
  extends PartialType(CreateMemberDto)
  implements UpdateMemberContract {}
