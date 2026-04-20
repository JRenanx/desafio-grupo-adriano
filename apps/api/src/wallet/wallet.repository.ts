import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Prisma, Wallet } from '@prisma/client';

@Injectable()
export class WalletRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.WalletUncheckedCreateInput): Promise<Wallet> {
    return this.prisma.wallet.create({ data });
  }

  async findByUserId(userId: string) {
    return this.prisma.wallet.findUnique({
      where: { userId },
      include: { user: true },
    });
  }

  async findById(id: string): Promise<Wallet | null> {
    return this.prisma.wallet.findUnique({ where: { id } });
  }

  async updateBalance(
    walletId: string,
    newBalance: Prisma.Decimal,
    tx?: Prisma.TransactionClient,
  ): Promise<Wallet> {
    const client = tx || this.prisma;
    return client.wallet.update({
      where: { id: walletId },
      data: { balance: newBalance },
    });
  }
}
