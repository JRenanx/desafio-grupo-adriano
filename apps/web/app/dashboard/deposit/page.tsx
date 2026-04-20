'use client';

import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import { depositAction } from '@/lib/actions';
import { useRouter } from 'next/navigation';
import CurrencyInput from '@/components/CurrencyInput';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary btn-full" disabled={pending}>
      {pending ? <span className="spinner" /> : null}
      {pending ? 'Depositando...' : 'Depositar'}
    </button>
  );
}

export default function DepositPage() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ balance: number } | null>(null);
  const [formKey, setFormKey] = useState(0);
  const router = useRouter();

  async function handleSubmit(formData: FormData) {
    setError(null);
    setSuccess(null);
    const result = await depositAction(formData);
    if (result.error) {
      setError(result.error);
    } else if (result.success) {
      setSuccess({ balance: result.balance! });
      setFormKey(prev => prev + 1);
      setTimeout(() => router.refresh(), 1500);
    }
  }

  return (
    <div className="fade-in">
      <div className="card form-card">
        {error && <div className="alert alert-error">⚠️ {error}</div>}
        {success && (
          <div className="alert alert-success">
            ✅ Depósito realizado! Novo saldo: R$ {success.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        )}

        <form key={formKey} action={handleSubmit}>
          <div className="form-group">
            <label htmlFor="amount" className="form-label">Valor (R$)</label>
            <CurrencyInput
              name="amount"
              style={{ fontSize: '24px', fontWeight: 700, textAlign: 'center' }}
            />
          </div>

          <SubmitButton />
        </form>
      </div>
    </div>
  );
}
