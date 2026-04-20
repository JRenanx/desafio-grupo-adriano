import { Test, TestingModule } from '@nestjs/testing';
import { TransactionsService } from './transactions.service';
import { TransactionsRepository } from './transactions.repository';
import { WalletRepository } from '../wallet/wallet.repository';
import { AccountRepository } from '../account/account.repository';
import { TransactionFactory } from './transaction.factory';
import { PrismaService } from '../common/prisma/prisma.service';
import { BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { Prisma, TransactionStatus, TransactionType } from '@prisma/client';

describe('TransactionsService', () => {
  let service: TransactionsService;
  let walletRepository: jest.Mocked<WalletRepository>;
  let accountRepository: jest.Mocked<AccountRepository>;
  let transactionsRepository: jest.Mocked<TransactionsRepository>;
  let prisma: any;

  beforeEach(async () => {
    walletRepository = {
      findByUserId: jest.fn(),
      findById: jest.fn(),
      updateBalance: jest.fn(),
    } as any;

    accountRepository = {
      findByAccountNumberAndBank: jest.fn(),
    } as any;

    transactionsRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByRelatedId: jest.fn(),
      updateStatus: jest.fn(),
      findByWalletId: jest.fn(),
    } as any;

    prisma = {
      $transaction: jest.fn((fn: any) => fn({
        wallet: {
          update: jest.fn(),
        },
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        { provide: PrismaService, useValue: prisma },
        { provide: TransactionsRepository, useValue: transactionsRepository },
        { provide: WalletRepository, useValue: walletRepository },
        { provide: AccountRepository, useValue: accountRepository },
        TransactionFactory,
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
  });

  describe('deposit', () => {
    it('deve depositar com sucesso em saldo positivo', async () => {
      walletRepository.findByUserId.mockResolvedValue({
        id: 'w1',
        balance: new Prisma.Decimal(100),
        userId: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
        user: { id: 'u1', name: 'Test', email: 'test@test.com', cpf: '12345678901', phone: '11999991234', password: 'hash', createdAt: new Date(), updatedAt: new Date() },
      } as any);

      transactionsRepository.create.mockResolvedValue({
        id: 'tx1',
        type: TransactionType.DEPOSIT,
        status: TransactionStatus.COMPLETED,
        amount: new Prisma.Decimal(50),
      } as any);

      const result = await service.deposit('u1', 50);
      expect(result.balance).toBe(150);
    });

    it('deve depositar com saldo negativo — abater dívida primeiro', async () => {
      walletRepository.findByUserId.mockResolvedValue({
        id: 'w1',
        balance: new Prisma.Decimal(-50),
        userId: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
        user: { id: 'u1', name: 'Test', email: 'test@test.com', cpf: '12345678901', phone: '11999991234', password: 'hash', createdAt: new Date(), updatedAt: new Date() },
      } as any);

      transactionsRepository.create.mockResolvedValue({
        id: 'tx2',
        type: TransactionType.DEPOSIT,
        status: TransactionStatus.COMPLETED,
        amount: new Prisma.Decimal(200),
      } as any);

      const result = await service.deposit('u1', 200);
      // -50 + 200 = 150
      expect(result.balance).toBe(150);
    });

    it('deve depositar com saldo negativo parcial', async () => {
      walletRepository.findByUserId.mockResolvedValue({
        id: 'w1',
        balance: new Prisma.Decimal(-100),
        userId: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
        user: { id: 'u1', name: 'Test', email: 'test@test.com', cpf: '12345678901', phone: '11999991234', password: 'hash', createdAt: new Date(), updatedAt: new Date() },
      } as any);

      transactionsRepository.create.mockResolvedValue({
        id: 'tx3',
        type: TransactionType.DEPOSIT,
        status: TransactionStatus.COMPLETED,
        amount: new Prisma.Decimal(50),
      } as any);

      const result = await service.deposit('u1', 50);
      // -100 + 50 = -50 (dívida reduzida)
      expect(result.balance).toBe(-50);
    });
  });

  describe('transfer', () => {
    it('deve rejeitar transferência sem saldo suficiente', async () => {
      accountRepository.findByAccountNumberAndBank.mockResolvedValue({
        id: 'acc-2',
        bankCode: '425',
        branch: '0001',
        accountNumber: '12345678-9',
        userId: 'u2',
        createdAt: new Date(),
        user: {
          id: 'u2',
          name: 'Receiver',
          email: 'r@test.com',
          wallet: { id: 'w2', balance: new Prisma.Decimal(0) },
        },
      } as any);

      walletRepository.findByUserId.mockResolvedValue({
        id: 'w1',
        balance: new Prisma.Decimal(30),
        userId: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
        user: { id: 'u1', name: 'Sender', email: 's@test.com', cpf: '12345678901', phone: '11999991234', password: 'hash', createdAt: new Date(), updatedAt: new Date() },
      } as any);

      await expect(
        service.transfer('u1', '12345678-9', '425', 100),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve bloquear transferência para si mesmo', async () => {
      accountRepository.findByAccountNumberAndBank.mockResolvedValue({
        id: 'acc-1',
        bankCode: '425',
        branch: '0001',
        accountNumber: '12345678-9',
        userId: 'u1', // mesmo que o sender
        createdAt: new Date(),
        user: {
          id: 'u1',
          name: 'Self',
          email: 's@test.com',
          wallet: { id: 'w1', balance: new Prisma.Decimal(100) },
        },
      } as any);

      await expect(
        service.transfer('u1', '12345678-9', '425', 50),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve rejeitar transferência para conta inexistente', async () => {
      accountRepository.findByAccountNumberAndBank.mockResolvedValue(null);

      await expect(
        service.transfer('u1', '99999999-9', '425', 50),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('reverse', () => {
    it('deve bloquear reversão de transação já estornada', async () => {
      transactionsRepository.findById.mockResolvedValue({
        id: 'tx1',
        type: TransactionType.TRANSFER,
        status: TransactionStatus.REVERSED,
        amount: new Prisma.Decimal(100),
      } as any);

      await expect(
        service.reverse('tx1', 'u1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve bloquear reversão dupla (via relatedId)', async () => {
      transactionsRepository.findById.mockResolvedValue({
        id: 'tx1',
        type: TransactionType.TRANSFER,
        status: TransactionStatus.COMPLETED,
        amount: new Prisma.Decimal(100),
        senderWalletId: 'w1',
        receiverWalletId: 'w2',
      } as any);

      transactionsRepository.findByRelatedId.mockResolvedValue({
        id: 'reversal-1',
      } as any);

      await expect(
        service.reverse('tx1', 'u1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve permitir APENAS o remetente reverter transferências', async () => {
      transactionsRepository.findById.mockResolvedValue({
        id: 'tx1',
        type: TransactionType.TRANSFER,
        status: TransactionStatus.COMPLETED,
        amount: new Prisma.Decimal(100),
        senderWalletId: 'w1',
        receiverWalletId: 'w2',
      } as any);

      transactionsRepository.findByRelatedId.mockResolvedValue(null);

      // Usuário tentando reverter não é o remetente
      walletRepository.findByUserId.mockResolvedValue({
        id: 'w2', // é o receiver, não o sender
        userId: 'u2',
        balance: new Prisma.Decimal(100),
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      await expect(
        service.reverse('tx1', 'u2'),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
