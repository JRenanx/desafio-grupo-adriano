import { Module } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { TransactionsRepository } from './transactions.repository';
import { TransactionFactory } from './transaction.factory';
import { WalletModule } from '../wallet/wallet.module';
import { AccountModule } from '../account/account.module';

@Module({
  imports: [WalletModule, AccountModule],
  controllers: [TransactionsController],
  providers: [TransactionsService, TransactionsRepository, TransactionFactory],
  exports: [TransactionsService, TransactionsRepository, TransactionFactory],
})
export class TransactionsModule {}
