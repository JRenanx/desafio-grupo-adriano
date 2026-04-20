'use client';

import { useFormStatus } from 'react-dom';
import { useState } from 'react';
import { pixTransferAction, lookupPixKeyAction } from '@/lib/actions';
import CurrencyInput from '@/components/CurrencyInput';

function SubmitButton({ label, loadingLabel }: { label: string; loadingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary btn-full" disabled={pending}>
      {pending ? <span className="spinner" /> : null}
      {pending ? loadingLabel : label}
    </button>
  );
}

export default function PixTransferPage() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [confirmData, setConfirmData] = useState<{
    userName: string;
    bankCode: string;
    branch: string;
    accountNumber: string;
    pixKey: string;
    amount: string;
  } | null>(null);

  async function handleLookup(formData: FormData) {
    setError(null);
    const pixKey = formData.get('pixKey') as string;
    const amount = formData.get('amount') as string;

    if (!pixKey || !amount) {
      setError('Preencha todos os campos');
      return;
    }

    const result = await lookupPixKeyAction(pixKey);
    if (result.error) {
      setError(result.error);
      return;
    }

    if (result.data) {
      setConfirmData({
        userName: result.data.userName,
        bankCode: result.data.bankCode,
        branch: result.data.branch,
        accountNumber: result.data.accountNumber,
        pixKey,
        amount,
      });
      setStep('confirm');
    }
  }

  async function handleConfirm() {
    if (!confirmData) return;
    setError(null);

    const formData = new FormData();
    formData.set('pixKey', confirmData.pixKey);
    formData.set('amount', confirmData.amount);

    const result = await pixTransferAction(formData);
    if (result?.error) {
      setError(result.error);
      setStep('form');
      return;
    }
    setSuccess(true);
  }

  if (success) {
    return (
      <div className="fade-in">
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚡</div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            PIX enviado!
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            R$ {parseFloat(confirmData!.amount).toFixed(2)} enviado para {confirmData!.userName}
          </p>
          <button
            className="btn btn-secondary"
            style={{ marginTop: '24px' }}
            onClick={() => { setSuccess(false); setStep('form'); setConfirmData(null); }}
          >
            Novo PIX
          </button>
        </div>
      </div>
    );
  }

  if (step === 'confirm' && confirmData) {
    return (
      <div className="fade-in">
        <div className="card" style={{ maxWidth: '480px' }}>
          {error && <div className="alert alert-error">⚠️ {error}</div>}

          <div className="confirm-grid">
            <div className="confirm-row">
              <span className="confirm-label">Destinatário</span>
              <span className="confirm-value">{confirmData.userName}</span>
            </div>
            <div className="confirm-row">
              <span className="confirm-label">Chave PIX</span>
              <span className="confirm-value" style={{ fontFamily: 'monospace', fontSize: '12px', wordBreak: 'break-all' }}>
                {confirmData.pixKey}
              </span>
            </div>
            <div className="confirm-row">
              <span className="confirm-label">Banco</span>
              <span className="confirm-value">{confirmData.bankCode}</span>
            </div>
            <div className="confirm-row" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
              <span className="confirm-label" style={{ fontWeight: 700 }}>Valor</span>
              <span className="confirm-value" style={{ fontWeight: 700, color: 'var(--accent-primary)', fontSize: '18px' }}>
                R$ {parseFloat(confirmData.amount).toFixed(2)}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button
              className="btn btn-secondary"
              style={{ flex: 1 }}
              onClick={() => { setStep('form'); setError(null); }}
            >
              Voltar
            </button>
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={handleConfirm}
            >
              Confirmar PIX
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="card" style={{ maxWidth: '480px' }}>
        {error && <div className="alert alert-error">⚠️ {error}</div>}

        <form action={handleLookup}>
          <div className="form-group">
            <label htmlFor="pixKey" className="form-label">Chave PIX do destinatário</label>
            <input
              id="pixKey"
              name="pixKey"
              type="text"
              placeholder="CPF, telefone, e-mail ou chave aleatória"
              className="form-input"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="amount" className="form-label">Valor (R$)</label>
            <CurrencyInput name="amount" />
          </div>

          <SubmitButton label="Continuar" loadingLabel="Buscando chave..." />
        </form>
      </div>
    </div>
  );
}
