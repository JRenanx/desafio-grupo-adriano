import { api } from '@/lib/api';
import { updateUserAction } from '@/lib/actions';

interface UserProfile {
  name: string;
  cpf: string;
  email: string;
  phone: string;
}

export default async function SettingsPage() {
  let profile: UserProfile | null = null;
  
  try {
    profile = await api<UserProfile>('/users/me');
  } catch (error) {
    console.error('Failed to load profile:', error);
  }

  if (!profile) {
    return (
      <div className="fade-in">
        <div className="card">
          <p>Erro ao carregar dados do usuário.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '24px', color: 'var(--text-primary)' }}>Configurações de Conta</h2>
        
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Dados Pessoais (Protegidos)</h3>
          <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Nome Completo</p>
              <p style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)' }}>{profile.name}</p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>CPF</p>
              <p style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)' }}>{profile.cpf}</p>
            </div>
          </div>
        </div>

        <div>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Dados de Contato</h3>
          <form action={updateUserAction as any}>
            <div className="form-group">
              <label htmlFor="email" style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>E-mail</label>
              <input 
                id="email" 
                name="email" 
                type="email" 
                defaultValue={profile.email} 
                className="form-input" 
                required 
              />
            </div>
            
            <div className="form-group" style={{ marginBottom: '24px' }}>
              <label htmlFor="phone" style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>Telefone</label>
              <input 
                id="phone" 
                name="phone" 
                type="text" 
                defaultValue={profile.phone} 
                placeholder="(00) 00000-0000" 
                className="form-input" 
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ minWidth: '150px' }}>
              Salvar Alterações
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
