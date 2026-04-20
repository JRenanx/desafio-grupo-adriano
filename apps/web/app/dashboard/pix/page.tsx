import Link from 'next/link';
import { api } from '@/lib/api';
import { PixKeyInfo } from '@/types';

export default async function PixPage() {
  let keys: PixKeyInfo[] = [];

  try {
    keys = await api<PixKeyInfo[]>('/pix/keys');
  } catch {
    // ignore
  }

  const typeLabels: Record<string, string> = {
    CPF: 'CPF',
    PHONE: 'Telefone',
    EMAIL: 'E-mail',
    RANDOM: 'Chave aleatória',
  };

  return (
    <div className="fade-in">
      {/* Quick Actions */}
      <div className="actions-grid" style={{ marginBottom: '32px' }}>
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

      {/* Current Keys */}
      <div>
        <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>
          Chaves cadastradas ({keys.length})
        </h2>

        {keys.length > 0 ? (
          <div className="tx-list">
            {keys.map((key) => (
              <div key={key.id} className="tx-item">
                <div className="tx-left">
                  <div className="tx-icon pix">🔑</div>
                  <div className="tx-info">
                    <h4>{typeLabels[key.type] || key.type}</h4>
                    <p style={{ fontFamily: key.type === 'RANDOM' ? 'monospace' : 'inherit', fontSize: '12px' }}>
                      {key.value}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state card">
            <p>Nenhuma chave PIX cadastrada. <Link href="/dashboard/pix/keys" style={{ color: 'var(--accent-primary)' }}>Cadastrar agora →</Link></p>
          </div>
        )}
      </div>
    </div>
  );
}
