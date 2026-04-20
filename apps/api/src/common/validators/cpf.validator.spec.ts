import { validateCPF } from './cpf.validator';

describe('validateCPF', () => {
  it('deve validar CPFs corretos', () => {
    // CPFs válidos conhecidos
    expect(validateCPF('529.982.247-25')).toBe(true);
    expect(validateCPF('52998224725')).toBe(true);
    expect(validateCPF('111.444.777-35')).toBe(true);
    expect(validateCPF('11144477735')).toBe(true);
  });

  it('deve rejeitar CPFs com todos dígitos iguais', () => {
    expect(validateCPF('111.111.111-11')).toBe(false);
    expect(validateCPF('222.222.222-22')).toBe(false);
    expect(validateCPF('000.000.000-00')).toBe(false);
    expect(validateCPF('99999999999')).toBe(false);
  });

  it('deve rejeitar CPFs com comprimento errado', () => {
    expect(validateCPF('123')).toBe(false);
    expect(validateCPF('123456789012')).toBe(false);
    expect(validateCPF('')).toBe(false);
  });

  it('deve rejeitar CPFs com dígitos verificadores incorretos', () => {
    expect(validateCPF('529.982.247-26')).toBe(false); // último dígito errado
    expect(validateCPF('529.982.247-15')).toBe(false); // penúltimo errado
    expect(validateCPF('12345678901')).toBe(false);
  });

  it('deve aceitar CPFs com e sem formatação', () => {
    expect(validateCPF('529.982.247-25')).toBe(true);
    expect(validateCPF('52998224725')).toBe(true);
  });
});
