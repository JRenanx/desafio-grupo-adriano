'use client';

import { useFormStatus } from 'react-dom';
import { useState } from 'react';
import Link from 'next/link';
import { transferAction, lookupAccountAction } from '@/lib/actions';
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

export default function TransferPage() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [method, setMethod] = useState<'TED' | 'PIX'>('TED');
  const [confirmData, setConfirmData] = useState<{
    userName: string;
    bankCode: string;
    branch: string;
    accountNumber: string;
    amount: string;
  } | null>(null);

  async function handleLookup(formData: FormData) {
    setError(null);
    const accountNumber = formData.get('accountNumber') as string;
    const bankCode = formData.get('bankCode') as string;
    const branch = formData.get('branch') as string;
    const amount = formData.get('amount') as string;

    if (!accountNumber || !bankCode || !branch || !amount) {
      setError('Preencha todos os campos');
      return;
    }

    const result = await lookupAccountAction(accountNumber, bankCode);
    if (result.error) {
      setError(result.error);
      return;
    }

    if (result.data) {
      if (result.data.branch !== branch) {
        setError('Agência incorreta ou não encontrada');
        return;
      }

      setConfirmData({
        userName: result.data.userName,
        bankCode: result.data.bankCode,
        branch: result.data.branch,
        accountNumber: result.data.accountNumber,
        amount,
      });
      setStep('confirm');
    }
  }

  async function handleConfirm() {
    if (!confirmData) return;
    setError(null);

    const formData = new FormData();
    formData.set('accountNumber', confirmData.accountNumber);
    formData.set('bankCode', confirmData.bankCode);
    formData.set('amount', confirmData.amount);

    const result = await transferAction(formData);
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
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            Transferência realizada!
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            R$ {parseFloat(confirmData!.amount).toFixed(2)} enviado para {confirmData!.userName}
          </p>
          <button
            className="btn btn-secondary"
            style={{ marginTop: '24px' }}
            onClick={() => { setSuccess(false); setStep('form'); setConfirmData(null); }}
          >
            Nova transferência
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
              <span className="confirm-label">Banco</span>
              <span className="confirm-value">{confirmData.bankCode}</span>
            </div>
            <div className="confirm-row">
              <span className="confirm-label">Agência</span>
              <span className="confirm-value">{confirmData.branch}</span>
            </div>
            <div className="confirm-row">
              <span className="confirm-label">Conta</span>
              <span className="confirm-value" style={{ fontFamily: 'monospace' }}>{confirmData.accountNumber}</span>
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
              Confirmar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', maxWidth: '480px' }}>
        <button 
           className={`btn ${method === 'TED' ? 'btn-primary' : 'btn-secondary'}`} 
           style={{ flex: 1 }} 
           onClick={() => setMethod('TED')}
        >
          Transferência (TED)
        </button>
        <button 
           className={`btn ${method === 'PIX' ? 'btn-primary' : 'btn-secondary'}`} 
           style={{ flex: 1 }} 
           onClick={() => setMethod('PIX')}
        >
          PIX
        </button>
      </div>

      {method === 'TED' && (
        <div className="card" style={{ maxWidth: '480px' }}>
          {error && <div className="alert alert-error">⚠️ {error}</div>}

          <form action={handleLookup}>
            <div className="form-group">
              <label htmlFor="bankCode" className="form-label">Banco</label>
              <input
                id="bankCode"
                name="bankCode"
                type="text"
                placeholder="425"
                className="form-input"
                required
                defaultValue="425"
              />
            </div>

            <div className="form-group">
              <label htmlFor="branch" className="form-label">Agência</label>
              <input
                id="branch"
                name="branch"
                type="text"
                placeholder="0001"
                className="form-input"
                required
                defaultValue="0001"
              />
            </div>

            <div className="form-group">
              <label htmlFor="accountNumber" className="form-label">Conta destino</label>
              <input
                id="accountNumber"
                name="accountNumber"
                type="text"
                placeholder="XXXXXXXX-D"
                className="form-input"
                required
                maxLength={10}
              />
              <span className="form-hint">Formato: 8 dígitos + dígito verificador (ex: 12345678-9)</span>
            </div>

            <div className="form-group">
              <label htmlFor="amount" className="form-label">Valor (R$)</label>
              <CurrencyInput name="amount" />
            </div>

            <SubmitButton label="Continuar" loadingLabel="Buscando conta..." />
          </form>
        </div>
      )}

      {method === 'PIX' && (
        <div className="actions-grid" style={{ maxWidth: '480px' }}>
          <Link href="/dashboard/pix/keys" className="card action-card" style={{ textDecoration: 'none', cursor: 'pointer' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="tx-icon pix">🔑</div>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Minhas chaves</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Cadastrar e gerenciar</p>
              </div>
            </div>
          </Link>

          <Link href="/dashboard/pix/transfer" className="card action-card" style={{ textDecoration: 'none', cursor: 'pointer' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="tx-icon pix">⚡</div>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Transferir via PIX</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Enviar por chave PIX</p>
              </div>
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}
