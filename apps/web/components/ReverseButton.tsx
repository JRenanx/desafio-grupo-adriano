'use client';

import { useState } from 'react';
import { reverseAction } from '@/lib/actions';
import { useRouter } from 'next/navigation';

interface Props {
  transactionId: string;
}

export function ReverseButton({ transactionId }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleReverse() {
    if (!confirm('Tem certeza que deseja estornar esta transação?')) return;

    setLoading(true);
    setError(null);

    const result = await reverseAction(transactionId);

    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else {
      router.refresh();
    }
  }

  return (
    <div>
      <button
        onClick={handleReverse}
        disabled={loading}
        className="btn btn-danger btn-sm"
        title="Estornar transação"
      >
        {loading ? <span className="spinner" /> : '↩ Estornar'}
      </button>
      {error && (
        <p style={{ fontSize: '11px', color: 'var(--danger)', marginTop: '4px' }}>{error}</p>
      )}
    </div>
  );
}
