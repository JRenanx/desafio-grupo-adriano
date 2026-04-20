import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Account, Prisma } from '@prisma/client';

@Injectable()
export class AccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    data: Prisma.AccountUncheckedCreateInput,
    tx?: Prisma.TransactionClient,
  ): Promise<Account> {
    const client = tx || this.prisma;
    return client.account.create({ data });
  }

  async findByUserId(userId: string): Promise<Account | null> {
    return this.prisma.account.findUnique({ where: { userId } });
  }

  async findByAccountNumber(accountNumber: string): Promise<Account | null> {
    return this.prisma.account.findUnique({
      where: { accountNumber },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });
  }

  async findByAccountNumberAndBank(
    accountNumber: string,
    bankCode: string,
  ) {
    return this.prisma.account.findFirst({
      where: { accountNumber, bankCode },
      include: {
        user: {
          select: { id: true, name: true, email: true, wallet: true },
        },
      },
    });
  }

  async existsByAccountNumber(accountNumber: string): Promise<boolean> {
    const count = await this.prisma.account.count({
      where: { accountNumber },
    });
    return count > 0;
  }
}
