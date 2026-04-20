'use client';

import { useFormStatus } from 'react-dom';
import { useState } from 'react';
import { registerAction } from '@/lib/actions';
import Link from 'next/link';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary btn-full" disabled={pending}>
      {pending ? <span className="spinner" /> : null}
      {pending ? 'Criando conta...' : 'Criar conta'}
    </button>
  );
}

function formatCpf(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const hasMinLength = password.length >= 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$&*]/.test(password);
  const isStrong = hasMinLength && hasUpperCase && hasNumber && hasSpecialChar;

  async function handleSubmit(formData: FormData) {
    setError(null);
    if (!isStrong) {
      setError('A senha informada não atende aos requisitos mínimos de segurança.');
      return;
    }
    const result = await registerAction(formData);
    if (result?.error) {
      setError(result.error);
    }
  }

  return (
    <div className="auth-page">
      <div className="card auth-card fade-in">
        <h1 className="auth-title">Criar conta</h1>
        <p className="auth-subtitle">Comece a usar sua carteira digital</p>

        {error && <div className="alert alert-error">⚠️ {error}</div>}

        <form action={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name" className="form-label">Nome completo</label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="Digite seu nome"
              className="form-input"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="cpf" className="form-label">CPF</label>
            <input
              id="cpf"
              name="cpf"
              type="text"
              placeholder="000.000.000-00"
              className="form-input"
              required
              value={cpf}
              onChange={(e) => setCpf(formatCpf(e.target.value))}
              maxLength={14}
            />
          </div>

          <div className="form-group">
            <label htmlFor="phone" className="form-label">Telefone</label>
            <input
              id="phone"
              name="phone"
              type="text"
              placeholder="(11) 99999-1234"
              className="form-input"
              required
              value={phone}
              onChange={(e) => setPhone(formatPhone(e.target.value))}
              maxLength={15}
            />
          </div>

          <div className="form-group">
            <label htmlFor="email" className="form-label">E-mail</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="Digite seu e-mail"
              className="form-input"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label">Senha</label>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Digite sua senha"
                className="form-input"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                style={{ paddingRight: '40px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0
                }}
                title={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                )}
              </button>
            </div>
            
            {password.length > 0 && (
              <div style={{ marginTop: '12px', fontSize: '12px', background: 'var(--accent-glow)', border: '1px solid rgba(15, 76, 165, 0.2)', padding: '12px', borderRadius: '8px' }}>
                <div style={{ marginBottom: '8px', fontWeight: 600 }}>Força da Senha:</div>
                <div style={{ color: hasMinLength ? 'var(--accent-success)' : 'var(--text-muted)' }}>
                  {hasMinLength ? '✓' : '○'} Mínimo de 8 dígitos
                </div>
                <div style={{ color: hasUpperCase ? 'var(--accent-success)' : 'var(--text-muted)' }}>
                  {hasUpperCase ? '✓' : '○'} Pelo menos 1 letra maiúscula
                </div>
                <div style={{ color: hasNumber ? 'var(--accent-success)' : 'var(--text-muted)' }}>
                  {hasNumber ? '✓' : '○'} Pelo menos 1 número
                </div>
                <div style={{ color: hasSpecialChar ? 'var(--accent-success)' : 'var(--text-muted)' }}>
                  {hasSpecialChar ? '✓' : '○'} Pelo menos 1 caractere especial (!@#$&*)
                </div>
              </div>
            )}
          </div>

          <SubmitButton />
        </form>

        <p className="auth-footer">
          Já tem conta? <Link href="/login">Entrar</Link>
        </p>
      </div>
    </div>
  );
}
