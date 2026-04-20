import { api } from '@/lib/api';
import { Wallet, Account, TransactionHistoryResponse } from '@/types';
import Link from 'next/link';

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

export default async function DashboardPage() {
  let wallet: Wallet | null = null;
  let account: Account | null = null;
  let recentTxs: TransactionHistoryResponse | null = null;

  try {
    wallet = await api<Wallet>('/wallet');
    account = await api<Account>('/account');
    recentTxs = await api<TransactionHistoryResponse>('/transactions?limit=5');
  } catch {
    // Se falhar, mostrar vazio
  }

  const balance = wallet?.balance ?? 0;

  return (
    <div className="fade-in">
      {/* Balance Card */}
      <div className="balance-card" style={{ marginBottom: '32px' }}>
        <p className="balance-label">Saldo disponível</p>
        <p className="balance-value">
          <span className="balance-currency">R$</span>
          {balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </p>
      </div>



      {/* Quick Actions */}
      <div className="actions-grid">
        <Link href="/dashboard/deposit" className="card action-card" style={{ textDecoration: 'none', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="tx-icon deposit">↓</div>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Depositar</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Adicionar saldo</p>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/transfer" className="card action-card" style={{ textDecoration: 'none', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="tx-icon transfer">⇄</div>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Transferir</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Enviar por conta</p>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/pix" className="card action-card" style={{ textDecoration: 'none', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="tx-icon pix">⚡</div>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 600 }}>PIX</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Chaves e transferência</p>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/history" className="card action-card" style={{ textDecoration: 'none', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="tx-icon reversal">🕐</div>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Extrato</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Todas as transações</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Recent Transactions */}
      <div style={{ marginTop: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Transações recentes</h2>
          <Link href="/dashboard/history" style={{ fontSize: '13px', color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 500 }}>
            Ver todas →
          </Link>
        </div>

        {recentTxs && recentTxs.transactions.length > 0 ? (
          <div className="tx-list">
            {recentTxs.transactions.map((tx) => (
              <div key={tx.id} className="tx-item">
                <div className="tx-left">
                  <div className={`tx-icon ${tx.type.toLowerCase()}`}>
                    {getTypeIcon(tx.type)}
                  </div>
                  <div className="tx-info">
                    <h4>{getTypeLabel(tx.type)}</h4>
                    <p>{formatDate(tx.createdAt)}</p>
                  </div>
                </div>
                <div className="tx-right">
                  <div>
                    <p className={`tx-amount ${tx.type === 'DEPOSIT' ? 'positive' : 'negative'}`}>
                      {tx.type === 'DEPOSIT' ? '+' : '-'} {formatBRL(parseFloat(tx.amount))}
                    </p>
                    <span className={`badge badge-${tx.status.toLowerCase()}`}>{getStatusLabel(tx.status)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state card">
            <p>Nenhuma transação ainda. Faça seu primeiro depósito!</p>
          </div>
        )}
      </div>
    </div>
  );
}
