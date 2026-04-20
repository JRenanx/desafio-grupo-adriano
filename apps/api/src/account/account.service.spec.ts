import { AccountService } from './account.service';
import { AccountRepository } from './account.repository';

describe('AccountService', () => {
  let service: AccountService;
  let repository: jest.Mocked<AccountRepository>;

  beforeEach(() => {
    repository = {
      existsByAccountNumber: jest.fn(),
      create: jest.fn(),
      findByUserId: jest.fn(),
      findByAccountNumber: jest.fn(),
      findByAccountNumberAndBank: jest.fn(),
    } as any;

    service = new AccountService(repository);
  });

  describe('generateAccountNumber', () => {
    it('deve gerar número no formato XXXXXXXX-D', () => {
      const accountNumber = service.generateAccountNumber();
      expect(accountNumber).toMatch(/^\d{8}-\d$/);
    });

    it('deve gerar números diferentes em chamadas consecutivas', () => {
      const numbers = new Set<string>();
      for (let i = 0; i < 100; i++) {
        numbers.add(service.generateAccountNumber());
      }
      // A maioria deve ser diferente (probabilidade de colisão é extremamente baixa)
      expect(numbers.size).toBeGreaterThan(90);
    });
  });

  describe('calculateCheckDigit', () => {
    it('deve calcular dígito verificador usando módulo 11', () => {
      const digit = service.calculateCheckDigit([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(digit).toBeGreaterThanOrEqual(0);
      expect(digit).toBeLessThanOrEqual(9);
    });

    it('deve retornar 0 quando resto é 0 ou 1', () => {
      // Testar que valores específicos produzem dígito 0
      // quando sum % 11 resulta em 0 ou 1
      const digits = [0, 0, 0, 0, 0, 0, 0, 0];
      const digit = service.calculateCheckDigit(digits);
      expect(digit).toBe(0); // sum = 0, 0 % 11 = 0, resultado = 0
    });
  });

  describe('generateUniqueAccountNumber', () => {
    it('deve gerar conta única na primeira tentativa quando não há colisão', async () => {
      repository.existsByAccountNumber.mockResolvedValue(false);

      const result = await service.generateUniqueAccountNumber();
      expect(result).toMatch(/^\d{8}-\d$/);
      expect(repository.existsByAccountNumber).toHaveBeenCalledTimes(1);
    });

    it('deve fazer retry em caso de colisão', async () => {
      repository.existsByAccountNumber
        .mockResolvedValueOnce(true)    // 1ª tentativa: colisão
        .mockResolvedValueOnce(true)    // 2ª tentativa: colisão
        .mockResolvedValueOnce(false);  // 3ª tentativa: sucesso

      const result = await service.generateUniqueAccountNumber();
      expect(result).toMatch(/^\d{8}-\d$/);
      expect(repository.existsByAccountNumber).toHaveBeenCalledTimes(3);
    });

    it('deve falhar após 5 tentativas de colisão', async () => {
      repository.existsByAccountNumber.mockResolvedValue(true);

      await expect(service.generateUniqueAccountNumber()).rejects.toThrow(
        'Não foi possível gerar um número de conta único',
      );
      expect(repository.existsByAccountNumber).toHaveBeenCalledTimes(5);
    });
  });
});
