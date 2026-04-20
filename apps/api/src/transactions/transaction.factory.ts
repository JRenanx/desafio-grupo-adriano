import { Injectable } from '@nestjs/common';
import { TransactionType } from '@prisma/client';

export interface TransactionData {
  type: TransactionType;
  amount: number;
  senderWalletId?: string | null;
  receiverWalletId: string;
  relatedTransactionId?: string | null;
}

@Injectable()
export class TransactionFactory {
  createDeposit(amount: number, receiverWalletId: string): TransactionData {
    return {
      type: TransactionType.DEPOSIT,
      amount,
      senderWalletId: null,
      receiverWalletId,
    };
  }

  createTransfer(
    amount: number,
    senderWalletId: string,
    receiverWalletId: string,
  ): TransactionData {
    return {
      type: TransactionType.TRANSFER,
      amount,
      senderWalletId,
      receiverWalletId,
    };
  }

  createPixTransfer(
    amount: number,
    senderWalletId: string,
    receiverWalletId: string,
  ): TransactionData {
    return {
      type: TransactionType.PIX,
      amount,
      senderWalletId,
      receiverWalletId,
    };
  }

  createReversal(
    amount: number,
    senderWalletId: string | null,
    receiverWalletId: string,
    relatedTransactionId: string,
  ): TransactionData {
    return {
      type: TransactionType.REVERSAL,
      amount,
      senderWalletId,
      receiverWalletId,
      relatedTransactionId,
    };
  }
}
