'use client';

import { useState, useEffect } from 'react';
import { useFormStatus } from 'react-dom';
import { createPixKeyAction, deletePixKeyAction } from '@/lib/actions';
import { PixKeyInfo } from '@/types';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary btn-full" disabled={pending}>
      {pending ? <span className="spinner" /> : null}
      {pending ? 'Cadastrando...' : 'Cadastrar chave'}
    </button>
  );
}

export default function PixKeysPage() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [keys, setKeys] = useState<PixKeyInfo[]>([]);
  const [loading, setLoading] = useState(true);

  const typeLabels: Record<string, string> = {
    CPF: 'CPF',
    PHONE: 'Telefone',
    EMAIL: 'E-mail',
    RANDOM: 'Chave aleatória',
  };

  async function fetchKeys() {
    try {
      const res = await fetch('/api/pix-keys');
      if (res.ok) {
        const data = await res.json();
        setKeys(data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchKeys();
  }, []);

  async function handleCreate(formData: FormData) {
    setError(null);
    setSuccess(null);
    const result = await createPixKeyAction(formData);
    if (result?.error) {
      setError(result.error);
      return;
    }
    if (result?.data) {
      setSuccess(`Chave PIX do tipo ${typeLabels[result.data.type]} cadastrada com sucesso!`);
      setKeys((prev) => [result.data!, ...prev]);
    }
  }

  async function handleDelete(keyId: string) {
    setError(null);
    setSuccess(null);
    const result = await deletePixKeyAction(keyId);
    if (result?.error) {
      setError(result.error);
      return;
    }
    setSuccess('Chave excluída com sucesso');
    setKeys((prev) => prev.filter((k) => k.id !== keyId));
  }

  const existingTypes = keys.map((k) => k.type);
  const availableTypes = (['CPF', 'PHONE', 'EMAIL', 'RANDOM'] as const).filter(
    (t) => !existingTypes.includes(t),
  );

  return (
    <div className="fade-in">
      {error && <div className="alert alert-error">⚠️ {error}</div>}
      {success && <div className="alert alert-success">✅ {success}</div>}

      {/* Create Key */}
      {availableTypes.length > 0 && (
        <div className="card" style={{ maxWidth: '480px', marginBottom: '32px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>
            Cadastrar nova chave
          </h3>
          <form action={handleCreate}>
            <div className="form-group">
              <label htmlFor="type" className="form-label">Tipo da chave</label>
              <select id="type" name="type" className="form-input" required>
                {availableTypes.map((t) => (
                  <option key={t} value={t}>{typeLabels[t]}</option>
                ))}
              </select>
              <span className="form-hint">
                CPF, telefone e e-mail usam os dados do seu cadastro. Chave aleatória é gerada automaticamente.
              </span>
            </div>
            <SubmitButton />
          </form>
        </div>
      )}

      {availableTypes.length === 0 && (
        <div className="card" style={{ maxWidth: '480px', marginBottom: '32px', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            Você já possui todos os tipos de chave PIX cadastrados.
          </p>
        </div>
      )}

      {/* Key List */}
      <div>
        <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>
          Chaves cadastradas ({keys.length})
        </h2>

        {keys.length > 0 ? (
          <div className="tx-list">
            {keys.map((key) => (
              <div key={key.id} className="tx-item" style={{ alignItems: 'center' }}>
                <div className="tx-left">
                  <div className="tx-icon pix">🔑</div>
                  <div className="tx-info">
                    <h4>{typeLabels[key.type] || key.type}</h4>
                    <p style={{
                      fontFamily: key.type === 'RANDOM' ? 'monospace' : 'inherit',
                      fontSize: '12px',
                      wordBreak: 'break-all',
                    }}>
                      {key.value}
                    </p>
                  </div>
                </div>
                <div>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(key.id)}
                  >
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state card">
            <p>Nenhuma chave PIX cadastrada ainda.</p>
          </div>
        )}
      </div>
    </div>
  );
}
