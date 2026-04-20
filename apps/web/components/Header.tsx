'use client';

import { usePathname } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { getAccountAction } from '@/lib/actions';
import { Account } from '@/types';

export function Header({ user }: { user?: { name: string; email: string } }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && !account) {
      getAccountAction().then((res) => {
        if (res.success && res.account) {
          setAccount(res.account);
        }
      });
    }
  }, [isOpen, account]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getPageTitle = () => {
    if (pathname === '/dashboard') return 'Dashboard';
    if (pathname === '/dashboard/deposit') return 'Depositar';
    if (pathname === '/dashboard/transfer') return 'Transferir';
    if (pathname === '/dashboard/pix') return 'PIX';
    if (pathname === '/dashboard/history') return 'Extrato';
    return 'Carteira Digital';
  };

  return (
    <header className="dashboard-header">
      <div className="header-content">
        <div>
          <h2 className="header-title">{getPageTitle()}</h2>
        </div>
        {user && (
          <div className="header-user" style={{ position: 'relative', display: 'flex', alignItems: 'center' }} ref={menuRef}>
            <button 
              className="user-button" 
              onClick={() => setIsOpen(!isOpen)}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: '8px' }}
            >
              <div className="user-avatar" style={{ margin: 0 }}>{user.name.charAt(0).toUpperCase()}</div>
            </button>

            {isOpen && (
              <div className="user-dropdown fade-in" style={{
                position: 'absolute',
                top: 'calc(100% + 4px)',
                right: 0,
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '20px',
                width: '320px',
                boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
                zIndex: 100
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Conta</h3>
                  <Link href="/dashboard/settings" onClick={() => setIsOpen(false)} style={{ color: 'var(--accent-primary)', fontSize: '13px', textDecoration: 'none', fontWeight: 600 }}>
                    Configurações
                  </Link>
                </div>
                
                <div style={{ marginBottom: '16px' }}>
                  <p style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>{user.name}</p>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', wordBreak: 'break-all' }}>{user.email}</p>
                </div>

                {account ? (
                  <div style={{ background: 'var(--bg-body)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Banco</span>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{account.bankCode}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Agência</span>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{account.branch}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Conta</span>
                      <span style={{ fontSize: '14px', fontWeight: 600, fontFamily: 'monospace', color: 'var(--text-primary)' }}>{account.accountNumber}</span>
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '16px' }}>
                    <span className="spinner" style={{ display: 'inline-block', width: '20px', height: '20px', borderWidth: '2px' }} />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
