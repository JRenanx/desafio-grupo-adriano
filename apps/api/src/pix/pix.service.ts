import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PixKeyType, Prisma, TransactionStatus, TransactionType } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { PixRepository } from './pix.repository';
import { UsersRepository } from '../users/users.repository';
import { AccountRepository } from '../account/account.repository';
import { WalletRepository } from '../wallet/wallet.repository';
import { TransactionsRepository } from '../transactions/transactions.repository';
import { TransactionFactory } from '../transactions/transaction.factory';

@Injectable()
export class PixService {
  private readonly logger = new Logger(PixService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly pixRepository: PixRepository,
    private readonly usersRepository: UsersRepository,
    private readonly accountRepository: AccountRepository,
    private readonly walletRepository: WalletRepository,
    private readonly transactionsRepository: TransactionsRepository,
    private readonly transactionFactory: TransactionFactory,
  ) {}

  async listKeys(userId: string) {
    const keys = await this.pixRepository.findByUserId(userId);
    return keys.map((k) => ({
      id: k.id,
      type: k.type,
      value: k.value,
      createdAt: k.createdAt,
    }));
  }

  async createKey(userId: string, type: PixKeyType) {
    const existingKey = await this.pixRepository.findByUserIdAndType(userId, type);
    if (existingKey) {
      throw new ConflictException(`Você já possui uma chave PIX do tipo ${type}`);
    }

    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundException('Usuário não encontrado');

    const account = await this.accountRepository.findByUserId(userId);
    if (!account) throw new NotFoundException('Conta não encontrada');

    let value: string;

    switch (type) {
      case PixKeyType.CPF:
        value = user.cpf;
        break;
      case PixKeyType.PHONE:
        value = user.phone;
        break;
      case PixKeyType.EMAIL:
        value = user.email;
        break;
      case PixKeyType.RANDOM:
        value = this.generateRandomKey();
        break;
      default:
        throw new BadRequestException('Tipo de chave PIX inválido');
    }

    const existingValue = await this.pixRepository.existsByValue(value);
    if (existingValue) {
      throw new ConflictException('Esta chave PIX já está vinculada a outra conta');
    }

    const key = await this.pixRepository.create({
      type,
      value,
      userId,
      accountId: account.id,
    });

    this.logger.log(`Chave PIX criada: ${type} para usuário ${userId}`);

    return {
      id: key.id,
      type: key.type,
      value: key.value,
      createdAt: key.createdAt,
    };
  }

  async deleteKey(userId: string, keyId: string) {
    const key = await this.pixRepository.findById(keyId);
    if (!key) {
      throw new NotFoundException('Chave PIX não encontrada');
    }

    if (key.userId !== userId) {
      throw new ForbiddenException('Você não tem permissão para excluir esta chave');
    }

    await this.pixRepository.delete(keyId);
    this.logger.log(`Chave PIX excluída: ${key.type} (${key.value}) do usuário ${userId}`);

    return { message: 'Chave PIX excluída com sucesso' };
  }

  async lookupByPixKey(pixKeyValue: string) {
    const pixKey = await this.pixRepository.findByValue(pixKeyValue);
    if (!pixKey) {
      throw new NotFoundException('Chave PIX não encontrada');
    }

    return {
      userName: pixKey.user.name,
      bankCode: pixKey.account.bankCode,
      branch: pixKey.account.branch,
      accountNumber: pixKey.account.accountNumber,
    };
  }

  async transfer(senderId: string, pixKeyValue: string, amount: number) {
    const pixKey = await this.pixRepository.findByValue(pixKeyValue);
    if (!pixKey) {
      throw new NotFoundException('Chave PIX não encontrada');
    }

    const receiverUser = pixKey.user;

    if (senderId === receiverUser.id) {
      throw new BadRequestException('Não é possível transferir para sua própria chave PIX');
    }

    const senderWallet = await this.walletRepository.findByUserId(senderId);
    if (!senderWallet) {
      throw new NotFoundException('Carteira do remetente não encontrada');
    }

    const receiverWallet = receiverUser.wallet;
    if (!receiverWallet) {
      throw new NotFoundException('Carteira do destinatário não encontrada');
    }

    const senderBalance = new Prisma.Decimal(senderWallet.balance.toString());
    const transferAmount = new Prisma.Decimal(amount);

    if (senderBalance.lessThan(transferAmount)) {
      throw new BadRequestException('Saldo insuficiente');
    }

    const newSenderBalance = senderBalance.sub(transferAmount);
    const receiverBalance = new Prisma.Decimal(receiverWallet.balance.toString());
    const newReceiverBalance = receiverBalance.add(transferAmount);

    const txData = this.transactionFactory.createPixTransfer(
      amount,
      senderWallet.id,
      receiverWallet.id,
    );

    const result = await this.prisma.$transaction(async (tx) => {
      const transaction = await this.transactionsRepository.create(txData, tx);

      await tx.wallet.update({
        where: { id: senderWallet.id },
        data: { balance: newSenderBalance },
      });

      await tx.wallet.update({
        where: { id: receiverWallet.id },
        data: { balance: newReceiverBalance },
      });

      return transaction;
    });

    this.logger.log(
      `Transferência PIX: R$ ${amount} de ${senderWallet.id} para ${receiverWallet.id} (chave: ${pixKeyValue})`,
    );

    return {
      transaction: result,
      senderBalance: Number(newSenderBalance),
      receiverName: receiverUser.name,
    };
  }

  generateRandomKey(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let key = '';
    for (let i = 0; i < 32; i++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
  }
}
