import { PixService } from './pix.service';
import { PixRepository } from './pix.repository';
import { UsersRepository } from '../users/users.repository';
import { AccountRepository } from '../account/account.repository';
import { WalletRepository } from '../wallet/wallet.repository';
import { TransactionsRepository } from '../transactions/transactions.repository';
import { TransactionFactory } from '../transactions/transaction.factory';
import { PrismaService } from '../common/prisma/prisma.service';
import { PixKeyType } from '@prisma/client';
import { ConflictException } from '@nestjs/common';

describe('PixService', () => {
  let service: PixService;
  let pixRepository: jest.Mocked<PixRepository>;
  let usersRepository: jest.Mocked<UsersRepository>;
  let accountRepository: jest.Mocked<AccountRepository>;

  beforeEach(() => {
    pixRepository = {
      findByUserId: jest.fn(),
      findById: jest.fn(),
      findByValue: jest.fn(),
      findByUserIdAndType: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      existsByValue: jest.fn(),
    } as any;

    usersRepository = {
      findById: jest.fn(),
    } as any;

    accountRepository = {
      findByUserId: jest.fn(),
    } as any;

    const walletRepository = {} as jest.Mocked<WalletRepository>;
    const transactionsRepository = {} as jest.Mocked<TransactionsRepository>;
    const transactionFactory = {} as jest.Mocked<TransactionFactory>;
    const prisma = {} as jest.Mocked<PrismaService>;

    service = new PixService(
      prisma,
      pixRepository,
      usersRepository,
      accountRepository,
      walletRepository,
      transactionsRepository,
      transactionFactory,
    );
  });

  describe('generateRandomKey', () => {
    it('deve gerar chave com exatamente 32 caracteres', () => {
      const key = service.generateRandomKey();
      expect(key).toHaveLength(32);
    });

    it('deve gerar chave alfanumérica (maiúsculas, minúsculas, números)', () => {
      const key = service.generateRandomKey();
      expect(key).toMatch(/^[A-Za-z0-9]{32}$/);
    });

    it('deve gerar chaves diferentes em chamadas consecutivas', () => {
      const keys = new Set<string>();
      for (let i = 0; i < 50; i++) {
        keys.add(service.generateRandomKey());
      }
      expect(keys.size).toBe(50);
    });
  });

  describe('createKey', () => {
    const mockUser = {
      id: 'user-1',
      name: 'João',
      email: 'joao@test.com',
      cpf: '12345678901',
      phone: '11999991234',
      password: 'hash',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockAccount = {
      id: 'acc-1',
      bankCode: '425',
      branch: '0001',
      accountNumber: '12345678-9',
      userId: 'user-1',
      createdAt: new Date(),
    };

    it('deve bloquear criação de chave duplicada por tipo', async () => {
      pixRepository.findByUserIdAndType.mockResolvedValue({
        id: 'key-1',
        type: PixKeyType.CPF,
        value: '12345678901',
        userId: 'user-1',
        accountId: 'acc-1',
        createdAt: new Date(),
      });

      await expect(
        service.createKey('user-1', PixKeyType.CPF),
      ).rejects.toThrow(ConflictException);
    });

    it('deve bloquear chave com valor já vinculado a outra conta', async () => {
      pixRepository.findByUserIdAndType.mockResolvedValue(null);
      usersRepository.findById.mockResolvedValue(mockUser);
      accountRepository.findByUserId.mockResolvedValue(mockAccount);
      pixRepository.existsByValue.mockResolvedValue(true); // já existe

      await expect(
        service.createKey('user-1', PixKeyType.CPF),
      ).rejects.toThrow(ConflictException);
    });

    it('deve criar chave CPF vinculando dado do cadastro', async () => {
      pixRepository.findByUserIdAndType.mockResolvedValue(null);
      usersRepository.findById.mockResolvedValue(mockUser);
      accountRepository.findByUserId.mockResolvedValue(mockAccount);
      pixRepository.existsByValue.mockResolvedValue(false);
      pixRepository.create.mockResolvedValue({
        id: 'key-new',
        type: PixKeyType.CPF,
        value: '12345678901',
        userId: 'user-1',
        accountId: 'acc-1',
        createdAt: new Date(),
      });

      const result = await service.createKey('user-1', PixKeyType.CPF);
      expect(result.type).toBe('CPF');
      expect(result.value).toBe('12345678901');
    });

    it('deve criar chave RANDOM com 32 caracteres', async () => {
      pixRepository.findByUserIdAndType.mockResolvedValue(null);
      usersRepository.findById.mockResolvedValue(mockUser);
      accountRepository.findByUserId.mockResolvedValue(mockAccount);
      pixRepository.existsByValue.mockResolvedValue(false);
      pixRepository.create.mockImplementation(async (data: any) => ({
        id: 'key-random',
        type: PixKeyType.RANDOM,
        value: data.value,
        userId: 'user-1',
        accountId: 'acc-1',
        createdAt: new Date(),
      }));

      const result = await service.createKey('user-1', PixKeyType.RANDOM);
      expect(result.type).toBe('RANDOM');
      expect(result.value).toHaveLength(32);
      expect(result.value).toMatch(/^[A-Za-z0-9]{32}$/);
    });
  });
});
