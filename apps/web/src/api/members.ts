import type {
  CreateMemberDto,
  Id,
  Member,
  MemberFilters,
  MemberWithLoanCount,
  MemberWithLoans,
  UpdateMemberDto,
} from '@projet/shared'
import { request } from './client'

export const membersApi = {
  list: (filters: MemberFilters = {}) => {
    const qs = filters.search ? `?search=${encodeURIComponent(filters.search)}` : ''
    return request<MemberWithLoanCount[]>(`/members${qs}`)
  },

  get: (id: Id) => request<MemberWithLoans>(`/members/${id}`),

  create: (dto: CreateMemberDto) =>
    request<Member>('/members', { method: 'POST', body: JSON.stringify(dto) }),

  update: (id: Id, dto: UpdateMemberDto) =>
    request<Member>(`/members/${id}`, { method: 'PATCH', body: JSON.stringify(dto) }),

  remove: (id: Id) => request<void>(`/members/${id}`, { method: 'DELETE' }),
}
