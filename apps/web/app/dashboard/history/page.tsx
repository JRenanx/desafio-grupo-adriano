import { api } from '@/lib/api';
import { TransactionHistoryResponse } from '@/types';
import { ReverseButton } from '@/components/ReverseButton';
import { HistoryFilter } from '@/components/HistoryFilter';

function formatBRL(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function formatDate(dateStr: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateStr));
}

function getTypeLabel(type: string) {
  const map: Record<string, string> = {
    DEPOSIT: 'Depósito',
    TRANSFER: 'Transferência',
    PIX: 'PIX',
    REVERSAL: 'Estorno',
  };
  return map[type] || type;
}

function getTypeIcon(type: string) {
  const map: Record<string, string> = {
    DEPOSIT: '↓',
    TRANSFER: '⇄',
    PIX: '⚡',
    REVERSAL: '↩',
  };
  return map[type] || '?';
}

function getStatusLabel(status: string) {
  const map: Record<string, string> = {
    COMPLETED: 'Concluída',
    REVERSED: 'Estornada',
    PENDING: 'Pendente',
    FAILED: 'Falhou',
  };
  return map[status] || status;
}

function getParticipantName(tx: any, walletId?: string): string {
  if (tx.type === 'DEPOSIT') return 'Você';
  if (tx.type === 'REVERSAL') return 'Estorno';

  if (tx.senderWallet?.user && tx.receiverWallet?.user) {
    if (tx.senderWalletId === walletId) {
      return `→ ${tx.receiverWallet.user.name}`;
    }
    return `← ${tx.senderWallet.user.name}`;
  }

  return '---';
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: { startDate?: string; endDate?: string; [key: string]: string | undefined };
}) {
  let data: TransactionHistoryResponse | null = null;
  const params = await searchParams;

  const startDate = params?.startDate || '';
  const endDate = params?.endDate || '';

  try {
    const query = new URLSearchParams();
    query.set('limit', '50');
    if (startDate) query.set('startDate', startDate);
    if (endDate) query.set('endDate', endDate);

    data = await api<TransactionHistoryResponse>(`/transactions?${query.toString()}`);
  } catch (error) {
    console.error('Failed to load history:', error);
  }

  return (
    <div className="fade-in">
      <HistoryFilter />

      {data && data.transactions.length > 0 ? (
        <div className="tx-list">
          {data.transactions.map((tx) => {
            const hasReversal = !!tx.reversalTransaction;
            const canReverse =
              tx.status === 'COMPLETED' &&
              tx.type !== 'REVERSAL' &&
              !hasReversal;

            return (
              <div key={tx.id} className="tx-item">
                <div className="tx-left">
                  <div className={`tx-icon ${tx.type.toLowerCase()}`}>
                    {getTypeIcon(tx.type)}
                  </div>
                  <div className="tx-info">
                    <h4>
                      {getTypeLabel(tx.type)}
                      {hasReversal && (
                        <span style={{ fontSize: '10px', marginLeft: '8px', color: 'var(--text-muted)' }}>
                          (possui estorno)
                        </span>
                      )}
                    </h4>
                    <p>{formatDate(tx.createdAt)}</p>
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {getParticipantName(tx)}
                    </p>
                  </div>
                </div>
                <div className="tx-right">
                  <div style={{ textAlign: 'right' }}>
                    <p className={`tx-amount ${
                      tx.type === 'DEPOSIT' ? 'positive' :
                      tx.type === 'REVERSAL' ? 'neutral' : 'negative'
                    }`}>
                      {tx.type === 'DEPOSIT' ? '+' : tx.type === 'REVERSAL' ? '↩' : '-'}{' '}
                      {formatBRL(parseFloat(tx.amount))}
                    </p>
                    <span className={`badge badge-${tx.status.toLowerCase()}`}>
                      {getStatusLabel(tx.status)}
                    </span>
                    {canReverse && (
                      <div style={{ marginTop: '4px' }}>
                        <ReverseButton transactionId={tx.id} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state card">
          <p>Nenhuma transação encontrada.</p>
        </div>
      )}
    </div>
  );
}
