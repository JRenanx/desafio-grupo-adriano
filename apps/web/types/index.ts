export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Account {
  id: string;
  bankCode: string;
  branch: string;
  accountNumber: string;
  createdAt: string;
}

export interface AccountLookup {
  accountNumber: string;
  bankCode: string;
  branch: string;
  userName: string;
}

export interface PixKeyInfo {
  id: string;
  type: 'CPF' | 'PHONE' | 'EMAIL' | 'RANDOM';
  value: string;
  createdAt: string;
}

export interface PixLookup {
  userName: string;
  bankCode: string;
  branch: string;
  accountNumber: string;
}

export interface Wallet {
  id: string;
  balance: number;
  createdAt: string;
  user?: User;
}

export interface Transaction {
  id: string;
  type: 'DEPOSIT' | 'TRANSFER' | 'PIX' | 'REVERSAL';
  status: 'COMPLETED' | 'REVERSED' | 'PENDING' | 'FAILED';
  amount: string;
  createdAt: string;
  senderWalletId: string | null;
  receiverWalletId: string;
  relatedTransactionId: string | null;
  senderWallet?: {
    id: string;
    user: { id: string; name: string; email: string };
  } | null;
  receiverWallet?: {
    id: string;
    user: { id: string; name: string; email: string };
  };
  reversalTransaction?: {
    id: string;
    status: string;
  } | null;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface TransactionHistoryResponse {
  transactions: Transaction[];
  total: number;
  page: number;
  limit: number;
}

export interface ApiError {
  statusCode: number;
  error: string;
  message: string | string[];
}
