import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  Member,
  MemberWithLoanCount,
  MemberWithLoans,
} from '@projet/shared';
import { Prisma } from '../generated/prisma/client';
import { apiError, isPrismaError, PrismaErrorCode } from '../common/api-error';
import { ACTIVE_LOAN, BOOK_SELECT, toBook, toLoan } from '../common/loans';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMemberDto } from './dto/create-member.dto';
import { MemberFiltersDto } from './dto/member-filters.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

/** Champs d'un membre renvoyés au front (sans updatedAt). */
const MEMBER_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  createdAt: true,
} satisfies Prisma.MemberSelect;

type MemberRow = Prisma.MemberGetPayload<{ select: typeof MEMBER_SELECT }>;

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: MemberFiltersDto): Promise<MemberWithLoanCount[]> {
    const where: Prisma.MemberWhereInput = {};

    if (filters.search) {
      const search = { contains: filters.search, mode: 'insensitive' } as const;
      where.OR = [
        { firstName: search },
        { lastName: search },
        { email: search },
      ];
    }

    const members = await this.prisma.member.findMany({
      where,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: {
        ...MEMBER_SELECT,
        // Les emprunts actifs suffisent pour compter en cours / en retard
        loans: { where: ACTIVE_LOAN, select: { dueDate: true } },
      },
    });

    const now = new Date();
    return members.map(({ loans, ...member }) => ({
      ...toMember(member),
      activeLoanCount: loans.length,
      overdueLoanCount: loans.filter((l) => l.dueDate < now).length,
    }));
  }

  async findOne(id: string): Promise<MemberWithLoans> {
    const member = await this.prisma.member.findUnique({
      where: { id },
      select: {
        ...MEMBER_SELECT,
        loans: {
          orderBy: { borrowedAt: 'desc' },
          include: { book: { select: BOOK_SELECT } },
        },
      },
    });
    if (!member) throw memberNotFound(id);

    const now = new Date();
    const { loans, ...rest } = member;
    return {
      ...toMember(rest),
      loans: loans.map(({ book, ...loan }) => ({
        ...toLoan(loan, now),
        book: toBook(book),
      })),
    };
  }

  async create(dto: CreateMemberDto): Promise<Member> {
    try {
      const member = await this.prisma.member.create({
        data: dto,
        select: MEMBER_SELECT,
      });
      return toMember(member);
    } catch (e) {
      throw mapPrismaError(e, '');
    }
  }

  async update(id: string, dto: UpdateMemberDto): Promise<Member> {
    try {
      const member = await this.prisma.member.update({
        where: { id },
        data: dto,
        select: MEMBER_SELECT,
      });
      return toMember(member);
    } catch (e) {
      throw mapPrismaError(e, id);
    }
  }

  async remove(id: string): Promise<void> {
    const activeLoans = await this.prisma.loan.count({
      where: { memberId: id, ...ACTIVE_LOAN },
    });
    if (activeLoans > 0) {
      throw new ConflictException(
        apiError(
          409,
          'HAS_ACTIVE_LOAN',
          "Ce membre a des emprunts en cours : il doit d'abord rendre ses livres.",
        ),
      );
    }

    try {
      // Les emprunts terminés sont supprimés avec le membre (historique).
      await this.prisma.$transaction([
        this.prisma.loan.deleteMany({ where: { memberId: id } }),
        this.prisma.member.delete({ where: { id } }),
      ]);
    } catch (e) {
      throw mapPrismaError(e, id);
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────

/** Convertit une ligne Prisma (createdAt: Date) en Member partagé (createdAt: string ISO). */
function toMember({ createdAt, ...member }: MemberRow): Member {
  return { ...member, createdAt: createdAt.toISOString() };
}

function memberNotFound(id: string) {
  return new NotFoundException(
    apiError(404, 'MEMBER_NOT_FOUND', `Membre introuvable (id : ${id})`),
  );
}

function mapPrismaError(e: unknown, id: string) {
  if (isPrismaError(e, PrismaErrorCode.NotFound)) return memberNotFound(id);
  if (isPrismaError(e, PrismaErrorCode.UniqueConstraint)) {
    return new ConflictException(
      apiError(
        409,
        'EMAIL_ALREADY_EXISTS',
        'Un membre avec cet email existe déjà.',
      ),
    );
  }
  return e;
}
