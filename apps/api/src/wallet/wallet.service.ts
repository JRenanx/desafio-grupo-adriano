import { Injectable, NotFoundException } from '@nestjs/common';
import { WalletRepository } from './wallet.repository';

@Injectable()
export class WalletService {
  constructor(private readonly walletRepository: WalletRepository) {}

  async getWalletByUserId(userId: string) {
    const wallet = await this.walletRepository.findByUserId(userId);
    if (!wallet) {
      throw new NotFoundException('Carteira não encontrada');
    }
    return {
      id: wallet.id,
      balance: Number(wallet.balance),
      createdAt: wallet.createdAt,
      user: {
        id: wallet.user.id,
        email: wallet.user.email,
        name: wallet.user.name,
      },
    };
  }
}
