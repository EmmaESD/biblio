import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Book, BookWithAvailability } from '@projet/shared';
import { Prisma } from '../generated/prisma/client';
import { apiError, isPrismaError, PrismaErrorCode } from '../common/api-error';
import { ACTIVE_LOAN, BOOK_SELECT, toBook } from '../common/loans';
import { PrismaService } from '../prisma/prisma.service';
import { BookFiltersDto } from './dto/book-filters.dto';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

/** Sélection d'un livre + nombre d'emprunts actifs (pour calculer `available`). */
const BOOK_WITH_ACTIVE_COUNT = {
  ...BOOK_SELECT,
  _count: { select: { loans: { where: ACTIVE_LOAN } } },
} satisfies Prisma.BookSelect;

type BookWithCountRow = Prisma.BookGetPayload<{
  select: typeof BOOK_WITH_ACTIVE_COUNT;
}>;

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: BookFiltersDto): Promise<BookWithAvailability[]> {
    const where: Prisma.BookWhereInput = {};

    if (filters.search) {
      const search = { contains: filters.search, mode: 'insensitive' } as const;
      where.OR = [{ title: search }, { author: search }];
    }
    if (filters.genre) {
      where.genre = filters.genre;
    }
    if (filters.available !== undefined) {
      where.loans = filters.available
        ? { none: ACTIVE_LOAN }
        : { some: ACTIVE_LOAN };
    }

    const books = await this.prisma.book.findMany({
      where,
      orderBy: { title: 'asc' },
      select: BOOK_WITH_ACTIVE_COUNT,
    });
    return books.map(withAvailability);
  }

  async findOne(id: string): Promise<BookWithAvailability> {
    const book = await this.prisma.book.findUnique({
      where: { id },
      select: BOOK_WITH_ACTIVE_COUNT,
    });
    if (!book) throw bookNotFound(id);
    return withAvailability(book);
  }

  async create(dto: CreateBookDto): Promise<Book> {
    try {
      const book = await this.prisma.book.create({
        data: dto,
        select: BOOK_SELECT,
      });
      return toBook(book);
    } catch (e) {
      throw mapPrismaError(e, '');
    }
  }

  async update(id: string, dto: UpdateBookDto): Promise<Book> {
    try {
      const book = await this.prisma.book.update({
        where: { id },
        data: dto,
        select: BOOK_SELECT,
      });
      return toBook(book);
    } catch (e) {
      throw mapPrismaError(e, id);
    }
  }

  async remove(id: string): Promise<void> {
    const activeLoans = await this.prisma.loan.count({
      where: { bookId: id, ...ACTIVE_LOAN },
    });
    if (activeLoans > 0) {
      throw new ConflictException(
        apiError(
          409,
          'HAS_ACTIVE_LOAN',
          'Ce livre est actuellement emprunté : il ne peut pas être supprimé.',
        ),
      );
    }

    try {
      // Les emprunts terminés sont supprimés avec le livre (historique).
      await this.prisma.$transaction([
        this.prisma.loan.deleteMany({ where: { bookId: id } }),
        this.prisma.book.delete({ where: { id } }),
      ]);
    } catch (e) {
      throw mapPrismaError(e, id);
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────

function withAvailability({
  _count,
  ...book
}: BookWithCountRow): BookWithAvailability {
  return { ...toBook(book), available: _count.loans === 0 };
}

function bookNotFound(id: string) {
  return new NotFoundException(
    apiError(404, 'BOOK_NOT_FOUND', `Livre introuvable (id : ${id})`),
  );
}

function mapPrismaError(e: unknown, id: string) {
  if (isPrismaError(e, PrismaErrorCode.NotFound)) return bookNotFound(id);
  if (isPrismaError(e, PrismaErrorCode.UniqueConstraint)) {
    return new ConflictException(
      apiError(
        409,
        'ISBN_ALREADY_EXISTS',
        'Un livre avec cet ISBN existe déjà.',
      ),
    );
  }
  return e;
}
