import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Prisma, TransactionStatus, TransactionType } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { TransactionsRepository } from './transactions.repository';
import { WalletRepository } from '../wallet/wallet.repository';
import { AccountRepository } from '../account/account.repository';
import { TransactionFactory } from './transaction.factory';

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionsRepository: TransactionsRepository,
    private readonly walletRepository: WalletRepository,
    private readonly accountRepository: AccountRepository,
    private readonly transactionFactory: TransactionFactory,
  ) {}

  async deposit(userId: string, amount: number) {
    const wallet = await this.walletRepository.findByUserId(userId);
    if (!wallet) {
      throw new NotFoundException('Carteira não encontrada');
    }

    const currentBalance = new Prisma.Decimal(wallet.balance.toString());
    const depositAmount = new Prisma.Decimal(amount);
    const newBalance = currentBalance.add(depositAmount);

    const txData = this.transactionFactory.createDeposit(amount, wallet.id);

    const result = await this.prisma.$transaction(async (tx) => {
      const transaction = await this.transactionsRepository.create(txData, tx);

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: newBalance },
      });

      return transaction;
    });

    this.logger.log(
      `Depósito: R$ ${amount} na carteira ${wallet.id}. Saldo anterior: ${currentBalance}, novo: ${newBalance}`,
    );

    return {
      transaction: result,
      balance: Number(newBalance),
    };
  }

  async transfer(
    senderId: string,
    accountNumber: string,
    bankCode: string,
    amount: number,
  ) {
    const receiverAccount = await this.accountRepository.findByAccountNumberAndBank(
      accountNumber,
      bankCode,
    );

    if (!receiverAccount) {
      throw new NotFoundException('Conta de destino não encontrada');
    }

    const receiverUser = receiverAccount.user;

    if (senderId === receiverUser.id) {
      throw new BadRequestException('Não é possível transferir para sua própria conta');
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

    const txData = this.transactionFactory.createTransfer(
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
      `Transferência: R$ ${amount} de ${senderWallet.id} para conta ${accountNumber}`,
    );

    return {
      transaction: result,
      senderBalance: Number(newSenderBalance),
      receiverName: receiverUser.name,
    };
  }

  async reverse(transactionId: string, userId: string) {
    const original = await this.transactionsRepository.findById(transactionId);
    if (!original) {
      throw new NotFoundException('Transação não encontrada');
    }

    if (original.status === TransactionStatus.REVERSED) {
      throw new BadRequestException('Transação já foi estornada');
    }

    if (original.status === TransactionStatus.PENDING) {
      throw new BadRequestException('Transação está pendente e não pode ser estornada');
    }

    const existingReversal = await this.transactionsRepository.findByRelatedId(transactionId);
    if (existingReversal) {
      throw new BadRequestException('Já existe um estorno para esta transação');
    }

    const userWallet = await this.walletRepository.findByUserId(userId);
    if (!userWallet) {
      throw new NotFoundException('Carteira não encontrada');
    }

    const amount = new Prisma.Decimal(original.amount.toString());

    if (original.type === TransactionType.DEPOSIT) {
      return this.reverseDeposit(original, userWallet, amount);
    }

    if (
      original.type === TransactionType.TRANSFER ||
      original.type === TransactionType.PIX
    ) {
      return this.reverseTransfer(original, userWallet, amount, userId);
    }

    throw new BadRequestException('Tipo de transação não pode ser estornado');
  }

  private async reverseDeposit(original: any, userWallet: any, amount: Prisma.Decimal) {
    const receiverWallet = await this.walletRepository.findById(
      original.receiverWalletId,
    );
    if (!receiverWallet) {
      throw new NotFoundException('Carteira do recebedor não encontrada');
    }

    const receiverBalance = new Prisma.Decimal(receiverWallet.balance.toString());
    const newReceiverBalance = receiverBalance.sub(amount);

    const reversalData = this.transactionFactory.createReversal(
      Number(amount),
      null,
      receiverWallet.id,
      original.id,
    );

    const result = await this.prisma.$transaction(async (tx) => {
      const reversal = await this.transactionsRepository.create(reversalData, tx);
      await this.transactionsRepository.updateStatus(
        original.id,
        TransactionStatus.REVERSED,
        tx,
      );
      await tx.wallet.update({
        where: { id: receiverWallet.id },
        data: { balance: newReceiverBalance },
      });
      return reversal;
    });

    this.logger.log(`Estorno de depósito: transação ${original.id}`);
    return { transaction: result, balance: Number(newReceiverBalance) };
  }

  private async reverseTransfer(
    original: any,
    userWallet: any,
    amount: Prisma.Decimal,
    userId: string,
  ) {
    if (original.senderWalletId !== userWallet.id) {
      throw new ForbiddenException(
        'Apenas o remetente pode solicitar a reversão de uma transferência',
      );
    }

    const senderWallet = await this.walletRepository.findById(
      original.senderWalletId!,
    );
    const receiverWallet = await this.walletRepository.findById(
      original.receiverWalletId,
    );

    if (!senderWallet || !receiverWallet) {
      throw new NotFoundException('Carteira não encontrada');
    }

    const receiverBalance = new Prisma.Decimal(receiverWallet.balance.toString());

    if (receiverBalance.lessThan(amount)) {
      const reversalData = this.transactionFactory.createReversal(
        Number(amount),
        receiverWallet.id,
        senderWallet.id,
        original.id,
      );

      const result = await this.prisma.$transaction(async (tx) => {
        const reversal = await this.transactionsRepository.create(
          { ...reversalData, status: TransactionStatus.PENDING },
          tx,
        );
        return reversal;
      });

      this.logger.warn(
        `Estorno PENDENTE: transação ${original.id} — destinatário sem saldo suficiente`,
      );
      return {
        transaction: result,
        status: 'PENDING',
        message: 'Estorno registrado como pendente — destinatário não possui saldo suficiente',
      };
    }

    const senderBalance = new Prisma.Decimal(senderWallet.balance.toString());
    const newSenderBalance = senderBalance.add(amount);
    const newReceiverBalance = receiverBalance.sub(amount);

    const reversalData = this.transactionFactory.createReversal(
      Number(amount),
      receiverWallet.id,
      senderWallet.id,
      original.id,
    );

    const result = await this.prisma.$transaction(async (tx) => {
      const reversal = await this.transactionsRepository.create(reversalData, tx);
      await this.transactionsRepository.updateStatus(
        original.id,
        TransactionStatus.REVERSED,
        tx,
      );
      await tx.wallet.update({
        where: { id: senderWallet.id },
        data: { balance: newSenderBalance },
      });
      await tx.wallet.update({
        where: { id: receiverWallet.id },
        data: { balance: newReceiverBalance },
      });
      return reversal;
    });

    this.logger.log(`Estorno de transferência: transação ${original.id}`);
    return { transaction: result };
  }

  async getHistory(
    userId: string, 
    page = 1, 
    limit = 20,
    options?: { startDate?: string; endDate?: string; search?: string }
  ) {
    const wallet = await this.walletRepository.findByUserId(userId);
    if (!wallet) {
      throw new NotFoundException('Carteira não encontrada');
    }

    return this.transactionsRepository.findByWalletId(wallet.id, page, limit, options);
  }
}

