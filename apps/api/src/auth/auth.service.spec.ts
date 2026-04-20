import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersRepository } from '../users/users.repository';
import { AccountService } from '../account/account.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let usersRepository: jest.Mocked<UsersRepository>;
  let jwtService: jest.Mocked<JwtService>;
  let prisma: any;

  const mockUser = {
    id: 'user-1',
    name: 'João',
    email: 'joao@email.com',
    cpf: '52998224725',
    phone: '11999991234',
    password: '$2b$10$hashedpassword',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      $transaction: jest.fn((cb) =>
        cb({
          user: {
            create: jest.fn().mockResolvedValue(mockUser),
          },
          wallet: {
            create: jest.fn().mockResolvedValue({ id: 'wallet-1' }),
          },
        }),
      ),
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: 'rt-1' }),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersRepository,
          useValue: {
            findByEmail: jest.fn(),
            findByCpf: jest.fn(),
            findByPhone: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: AccountService,
          useValue: {
            createAccountInTransaction: jest.fn().mockResolvedValue({
              id: 'acc-1',
              accountNumber: '12345678-9',
            }),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('jwt-token'),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(7),
          },
        },
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersRepository = module.get(UsersRepository);
    jwtService = module.get(JwtService);
  });

  describe('register', () => {
    it('deve registrar usuário com sucesso', async () => {
      usersRepository.findByEmail.mockResolvedValue(null);
      usersRepository.findByCpf.mockResolvedValue(null);
      usersRepository.findByPhone.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashed');

      const result = await service.register({
        name: 'João',
        cpf: '529.982.247-25',
        phone: '(11) 99999-1234',
        email: 'joao@email.com',
        password: 'Senha@123',
      });

      expect(result.user.email).toBe('joao@email.com');
      expect(result.accessToken).toBe('jwt-token');
      expect(result.refreshToken).toBeDefined();
    });

    it('deve rejeitar e-mail duplicado', async () => {
      usersRepository.findByEmail.mockResolvedValue(mockUser);

      await expect(
        service.register({
          name: 'João',
          cpf: '529.982.247-25',
          phone: '(11) 99999-1234',
          email: 'joao@email.com',
          password: 'Senha@123',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve rejeitar CPF duplicado', async () => {
      usersRepository.findByEmail.mockResolvedValue(null);
      usersRepository.findByCpf.mockResolvedValue(mockUser);

      await expect(
        service.register({
          name: 'João',
          cpf: '529.982.247-25',
          phone: '(21) 98888-5678',
          email: 'outro@email.com',
          password: 'Senha@123',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve rejeitar telefone duplicado', async () => {
      usersRepository.findByEmail.mockResolvedValue(null);
      usersRepository.findByCpf.mockResolvedValue(null);
      usersRepository.findByPhone.mockResolvedValue(mockUser);

      await expect(
        service.register({
          name: 'João',
          cpf: '111.444.777-35',
          phone: '(11) 99999-1234',
          email: 'novo@email.com',
          password: 'Senha@123',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('deve fazer login com sucesso', async () => {
      usersRepository.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login({
        email: 'joao@email.com',
        password: 'Senha@123',
      });

      expect(result.user.email).toBe('joao@email.com');
      expect(result.accessToken).toBe('jwt-token');
    });

    it('deve rejeitar e-mail inexistente', async () => {
      usersRepository.findByEmail.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nope@email.com', password: 'Senha@123' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('deve rejeitar senha incorreta', async () => {
      usersRepository.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ email: 'joao@email.com', password: 'errada' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('deve renovar access token com refresh token válido', async () => {
      const validRefreshToken = {
        id: 'rt-1',
        token: 'refresh-token-123',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        revoked: false,
        user: mockUser,
      };

      prisma.refreshToken.findUnique.mockResolvedValue(validRefreshToken);
      prisma.refreshToken.update.mockResolvedValue({ ...validRefreshToken, revoked: true });

      const result = await service.refresh('refresh-token-123');

      expect(result.accessToken).toBe('jwt-token');
      expect(result.refreshToken).toBeDefined();
      expect(prisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 'rt-1' },
        data: { revoked: true },
      });
    });

    it('deve rejeitar refresh token revogado', async () => {
      const revokedToken = {
        id: 'rt-1',
        token: 'refresh-token-123',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        revoked: true,
        user: mockUser,
      };

      prisma.refreshToken.findUnique.mockResolvedValue(revokedToken);

      await expect(service.refresh('refresh-token-123')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('deve rejeitar refresh token expirado', async () => {
      const expiredToken = {
        id: 'rt-1',
        token: 'refresh-token-123',
        expiresAt: new Date(Date.now() - 1000), // expirado
        revoked: false,
        user: mockUser,
      };

      prisma.refreshToken.findUnique.mockResolvedValue(expiredToken);

      await expect(service.refresh('refresh-token-123')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('deve rejeitar refresh token não encontrado', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue(null);

      await expect(service.refresh('invalid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('logout', () => {
    it('deve revogar refresh token', async () => {
      await service.logout('refresh-token-123');

      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { token: 'refresh-token-123' },
        data: { revoked: true },
      });
    });
  });
});
