import type { MemberFilters } from '@projet/shared';
import { IsOptional, IsString } from 'class-validator';

// Paramètres de requête de GET /members (ex. ?search=dupont)
export class MemberFiltersDto implements MemberFilters {
  @IsOptional()
  @IsString()
  search?: string;
}
