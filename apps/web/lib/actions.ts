'use server';

import { redirect } from 'next/navigation';
import { api } from './api';
import { setTokens, clearTokens, setUserCookie } from './auth';
import { AuthResponse, AccountLookup, PixLookup, PixKeyInfo, Account } from '@/types';

export async function getAccountAction() {
  try {
    const account = await api<Account>('/account');
    return { success: true, account };
  } catch (error: any) {
    const message = error?.message || 'Erro ao buscar dados da conta';
    return { error: Array.isArray(message) ? message[0] : message };
  }
}

export async function updateUserAction(formData: FormData) {
  const email = formData.get('email') as string;
  const phone = formData.get('phone') as string;

  try {
    const result = await api<any>('/users/me', {
      method: 'PUT',
      body: JSON.stringify({ email, phone }),
    });

    const { getUserFromCookie, setUserCookie } = await import('./auth');
    const user = await getUserFromCookie();
    if (user) {
      await setUserCookie({ ...user, email: email || user.email });
    }

    const { revalidatePath } = await import('next/cache');
    revalidatePath('/dashboard/settings');

    return { success: true, data: result };
  } catch (error: any) {
    const message = error?.message || 'Erro ao atualizar dados';
    return { error: Array.isArray(message) ? message[0] : message };
  }
}

export async function loginAction(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  try {
    const data = await api<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    });

    await setTokens(data.accessToken, data.refreshToken);
    await setUserCookie(data.user);
  } catch (error: any) {
    const message = error?.message || 'Erro ao fazer login';
    return { error: Array.isArray(message) ? message[0] : message };
  }

  redirect('/dashboard');
}

export async function registerAction(formData: FormData) {
  const name = formData.get('name') as string;
  const cpf = formData.get('cpf') as string;
  const phone = formData.get('phone') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  try {
    const data = await api<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, cpf, phone, email, password }),
      skipAuth: true,
    });

    await setTokens(data.accessToken, data.refreshToken);
    await setUserCookie(data.user);
  } catch (error: any) {
    const message = error?.message || 'Erro ao criar conta';
    return { error: Array.isArray(message) ? message[0] : message };
  }

  redirect('/dashboard');
}

export async function logoutAction() {
  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refreshToken')?.value;
    if (refreshToken) {
      await api('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
    }
  } catch {
    // Ignorar erros de logout — mesmo se falhar, limpar cookies
  }

  await clearTokens();
  const { cookies } = await import('next/headers');
  const cookieStore = await cookies();
  cookieStore.delete('user');

  redirect('/login');
}

export async function depositAction(formData: FormData) {
  const amount = parseFloat(formData.get('amount') as string);

  if (!amount || amount <= 0) {
    return { error: 'Valor deve ser maior que zero' };
  }

  try {
    const result = await api<{ balance: number }>('/transactions/deposit', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });

    return { success: true, balance: result.balance };
  } catch (error: any) {
    const message = error?.message || 'Erro ao depositar';
    return { error: Array.isArray(message) ? message[0] : message };
  }
}

export async function transferAction(formData: FormData) {
  const accountNumber = formData.get('accountNumber') as string;
  const bankCode = formData.get('bankCode') as string;
  const amount = parseFloat(formData.get('amount') as string);

  if (!accountNumber) {
    return { error: 'Número da conta é obrigatório' };
  }
  if (!bankCode) {
    return { error: 'Código do banco é obrigatório' };
  }
  if (!amount || amount <= 0) {
    return { error: 'Valor deve ser maior que zero' };
  }

  try {
    const result = await api<{ senderBalance: number }>('/transactions/transfer', {
      method: 'POST',
      body: JSON.stringify({ accountNumber, bankCode, amount }),
    });

    return { success: true, balance: result.senderBalance };
  } catch (error: any) {
    const message = error?.message || 'Erro ao transferir';
    return { error: Array.isArray(message) ? message[0] : message };
  }
}

export async function pixTransferAction(formData: FormData) {
  const pixKey = formData.get('pixKey') as string;
  const amount = parseFloat(formData.get('amount') as string);

  if (!pixKey) {
    return { error: 'Chave PIX é obrigatória' };
  }
  if (!amount || amount <= 0) {
    return { error: 'Valor deve ser maior que zero' };
  }

  try {
    const result = await api<{ senderBalance: number }>('/pix/transfer', {
      method: 'POST',
      body: JSON.stringify({ pixKey, amount }),
    });

    return { success: true, balance: result.senderBalance };
  } catch (error: any) {
    const message = error?.message || 'Erro ao transferir via PIX';
    return { error: Array.isArray(message) ? message[0] : message };
  }
}

export async function lookupAccountAction(accountNumber: string, bankCode: string) {
  try {
    const result = await api<AccountLookup>(
      `/account/lookup?accountNumber=${encodeURIComponent(accountNumber)}&bankCode=${encodeURIComponent(bankCode)}`,
    );
    return { success: true, data: result };
  } catch (error: any) {
    const message = error?.message || 'Conta não encontrada';
    return { error: Array.isArray(message) ? message[0] : message };
  }
}

export async function lookupPixKeyAction(pixKey: string) {
  try {
    const result = await api<PixLookup>(
      `/pix/lookup?key=${encodeURIComponent(pixKey)}`,
    );
    return { success: true, data: result };
  } catch (error: any) {
    const message = error?.message || 'Chave PIX não encontrada';
    return { error: Array.isArray(message) ? message[0] : message };
  }
}

export async function createPixKeyAction(formData: FormData) {
  const type = formData.get('type') as string;

  try {
    const result = await api<PixKeyInfo>('/pix/keys', {
      method: 'POST',
      body: JSON.stringify({ type }),
    });
    return { success: true, data: result };
  } catch (error: any) {
    const message = error?.message || 'Erro ao criar chave PIX';
    return { error: Array.isArray(message) ? message[0] : message };
  }
}

export async function deletePixKeyAction(keyId: string) {
  try {
    await api(`/pix/keys/${keyId}`, { method: 'DELETE' });
    return { success: true };
  } catch (error: any) {
    const message = error?.message || 'Erro ao excluir chave PIX';
    return { error: Array.isArray(message) ? message[0] : message };
  }
}

export async function reverseAction(transactionId: string) {
  try {
    await api(`/transactions/${transactionId}/reverse`, {
      method: 'POST',
    });
    return { success: true };
  } catch (error: any) {
    const message = error?.message || 'Erro ao estornar';
    return { error: Array.isArray(message) ? message[0] : message };
  }
}
