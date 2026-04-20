import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Prisma, Transaction, TransactionType, TransactionStatus } from '@prisma/client';

@Injectable()
export class TransactionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    data: {
      type: TransactionType;
      amount: number;
      senderWalletId?: string | null;
      receiverWalletId: string;
      relatedTransactionId?: string | null;
      status?: TransactionStatus;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<Transaction> {
    const client = tx || this.prisma;
    return client.transaction.create({
      data: {
        type: data.type,
        amount: data.amount,
        senderWalletId: data.senderWalletId || null,
        receiverWalletId: data.receiverWalletId,
        relatedTransactionId: data.relatedTransactionId || null,
        status: data.status || TransactionStatus.COMPLETED,
      },
    });
  }

  async findById(id: string): Promise<Transaction | null> {
    return this.prisma.transaction.findUnique({
      where: { id },
      include: {
        senderWallet: true,
        receiverWallet: true,
      },
    });
  }

  async findByRelatedId(relatedTransactionId: string): Promise<Transaction | null> {
    return this.prisma.transaction.findUnique({
      where: { relatedTransactionId },
    });
  }

  async updateStatus(
    id: string,
    status: TransactionStatus,
    tx?: Prisma.TransactionClient,
  ): Promise<Transaction> {
    const client = tx || this.prisma;
    return client.transaction.update({
      where: { id },
      data: { status },
    });
  }

  async findByWalletId(
    walletId: string, 
    page = 1, 
    limit = 20, 
    options?: { startDate?: string; endDate?: string; search?: string }
  ) {
    const skip = (page - 1) * limit;

    const where: Prisma.TransactionWhereInput = {
      OR: [
        { senderWalletId: walletId },
        { receiverWalletId: walletId },
      ],
    };

    if (options?.startDate) {
      where.createdAt = { ...where.createdAt as Prisma.DateTimeFilter, gte: new Date(`${options.startDate}T00:00:00.000Z`) };
      
      if (!options?.endDate) {
        const endOfStart = new Date(`${options.startDate}T23:59:59.999Z`);
        where.createdAt = { ...(where.createdAt as Prisma.DateTimeFilter), lte: endOfStart };
      }
    }
    if (options?.endDate) {
      const end = new Date(`${options.endDate}T23:59:59.999Z`);
      if (where.createdAt) {
        where.createdAt = { ...(where.createdAt as Prisma.DateTimeFilter), lte: end };
      } else {
        where.createdAt = { lte: end };
      }
    }
    
    if (options?.search) {
      const s = options.search.toLowerCase();
      const typesResult: TransactionType[] = [];
      if ('deposito'.includes(s) || 'depósito'.includes(s)) typesResult.push(TransactionType.DEPOSIT);
      if ('transferencia'.includes(s) || 'transferência'.includes(s)) typesResult.push(TransactionType.TRANSFER);
      if ('pix'.includes(s)) typesResult.push(TransactionType.PIX);
      if ('estorno'.includes(s)) typesResult.push(TransactionType.REVERSAL);

      const statusResult: TransactionStatus[] = [];
      if ('concluida'.includes(s) || 'concluída'.includes(s)) statusResult.push(TransactionStatus.COMPLETED);
      if ('estornada'.includes(s)) statusResult.push(TransactionStatus.REVERSED);
      if ('pendente'.includes(s)) statusResult.push(TransactionStatus.PENDING);
      if ('falhou'.includes(s)) statusResult.push(TransactionStatus.FAILED);

      const cleanSearch = options.search.replace(/[^\d.,]/g, '').replace(',', '.');
      const amountNumber = cleanSearch && !isNaN(Number(cleanSearch)) ? Number(cleanSearch) : undefined;

      const orClause: Prisma.TransactionWhereInput[] = [
        { senderWallet: { user: { name: { contains: options.search, mode: 'insensitive' } } } },
        { receiverWallet: { user: { name: { contains: options.search, mode: 'insensitive' } } } },
      ];

      if (typesResult.length > 0) orClause.push({ type: { in: typesResult } });
      if (statusResult.length > 0) orClause.push({ status: { in: statusResult } });
      if (amountNumber !== undefined) orClause.push({ amount: { equals: amountNumber } });

      where.AND = [{ OR: orClause }];
    }

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          senderWallet: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
          receiverWallet: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
          reversalTransaction: {
            select: { id: true, status: true },
          },
        },
      }),
      this.prisma.transaction.count({
        where,
      }),
    ]);

    return { transactions, total, page, limit };
  }
}
