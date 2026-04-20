import { Module } from '@nestjs/common';
import { PixController } from './pix.controller';
import { PixService } from './pix.service';
import { PixRepository } from './pix.repository';
import { UsersModule } from '../users/users.module';
import { AccountModule } from '../account/account.module';
import { WalletModule } from '../wallet/wallet.module';
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [UsersModule, AccountModule, WalletModule, TransactionsModule],
  controllers: [PixController],
  providers: [PixService, PixRepository],
  exports: [PixService, PixRepository],
})
export class PixModule {}
