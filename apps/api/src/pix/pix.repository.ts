import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { PixKey, PixKeyType, Prisma } from '@prisma/client';

@Injectable()
export class PixRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    data: Prisma.PixKeyUncheckedCreateInput,
    tx?: Prisma.TransactionClient,
  ): Promise<PixKey> {
    const client = tx || this.prisma;
    return client.pixKey.create({ data });
  }

  async findByUserId(userId: string): Promise<PixKey[]> {
    return this.prisma.pixKey.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string): Promise<PixKey | null> {
    return this.prisma.pixKey.findUnique({ where: { id } });
  }

  async findByValue(value: string) {
    return this.prisma.pixKey.findUnique({
      where: { value },
      include: {
        user: {
          select: { id: true, name: true, email: true, wallet: true },
        },
        account: true,
      },
    });
  }

  async findByUserIdAndType(
    userId: string,
    type: PixKeyType,
  ): Promise<PixKey | null> {
    return this.prisma.pixKey.findUnique({
      where: {
        userId_type: { userId, type },
      },
    });
  }

  async delete(id: string): Promise<PixKey> {
    return this.prisma.pixKey.delete({ where: { id } });
  }

  async existsByValue(value: string): Promise<boolean> {
    const count = await this.prisma.pixKey.count({
      where: { value },
    });
    return count > 0;
  }
}
