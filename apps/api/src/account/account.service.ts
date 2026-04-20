import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AccountRepository } from './account.repository';

@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name);

  constructor(private readonly accountRepository: AccountRepository) {}

  generateAccountNumber(): string {
    const digits = Array.from({ length: 8 }, () =>
      Math.floor(Math.random() * 10),
    );

    const checkDigit = this.calculateCheckDigit(digits);
    return `${digits.join('')}-${checkDigit}`;
  }

  calculateCheckDigit(digits: number[]): number {
    const weights = [2, 3, 4, 5, 6, 7, 8, 9];
    let sum = 0;

    for (let i = digits.length - 1, w = 0; i >= 0; i--, w++) {
      sum += digits[i] * weights[w % weights.length];
    }

    const remainder = sum % 11;
    if (remainder === 0 || remainder === 1) return 0;
    return 11 - remainder;
  }

  async generateUniqueAccountNumber(): Promise<string> {
    const MAX_RETRIES = 5;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      const accountNumber = this.generateAccountNumber();
      const exists = await this.accountRepository.existsByAccountNumber(accountNumber);

      if (!exists) {
        this.logger.log(`Conta gerada: ${accountNumber} (tentativa ${attempt + 1})`);
        return accountNumber;
      }

      this.logger.warn(`Colisão de conta na tentativa ${attempt + 1}, tentando novamente...`);
    }

    throw new Error('Não foi possível gerar um número de conta único após múltiplas tentativas');
  }

  async createAccountInTransaction(
    userId: string,
    tx: Prisma.TransactionClient,
  ) {
    const accountNumber = await this.generateUniqueAccountNumber();

    return this.accountRepository.create(
      {
        userId,
        bankCode: '425',
        branch: '0001',
        accountNumber,
      },
      tx,
    );
  }

  async getAccountByUserId(userId: string) {
    const account = await this.accountRepository.findByUserId(userId);
    if (!account) {
      throw new NotFoundException('Conta não encontrada');
    }
    return {
      id: account.id,
      bankCode: account.bankCode,
      branch: account.branch,
      accountNumber: account.accountNumber,
      createdAt: account.createdAt,
    };
  }

  async lookupAccount(accountNumber: string, bankCode: string) {
    const account = await this.accountRepository.findByAccountNumberAndBank(
      accountNumber,
      bankCode,
    );
    if (!account) {
      throw new NotFoundException('Conta não encontrada');
    }
    return {
      accountNumber: account.accountNumber,
      bankCode: account.bankCode,
      branch: account.branch,
      userName: account.user.name,
    };
  }
}
