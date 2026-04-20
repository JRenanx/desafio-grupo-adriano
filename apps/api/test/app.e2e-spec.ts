import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

process.env.JWT_SECRET = 'test_secret';
process.env.DATABASE_URL = 'postgresql://grp_adcb:grp_adcb@localhost:5432/postgres?schema=public';

describe('App E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);
  });

  afterAll(async () => {
    // Cleanup
    await prisma.pixKey.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.wallet.deleteMany();
    await prisma.account.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  let userAToken: string;
  let userBToken: string;
  let userAAccountNumber: string;
  let userBAccountNumber: string;

  describe('Registro e autenticação', () => {
    it('deve registrar usuário A com CPF e telefone', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          name: 'Usuário A',
          cpf: '529.982.247-25',
          phone: '(11) 99999-1234',
          email: 'a@test.com',
          password: 'Senha@123',
        })
        .expect(201);

      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
      userAToken = res.body.accessToken;
    });

    it('deve registrar usuário B', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          name: 'Usuário B',
          cpf: '111.444.777-35',
          phone: '(21) 98888-5678',
          email: 'b@test.com',
          password: 'Senha@123',
        })
        .expect(201);

      userBToken = res.body.accessToken;
    });

    it('deve rejeitar CPF duplicado', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          name: 'Duplicado',
          cpf: '529.982.247-25',
          phone: '(31) 97777-9999',
          email: 'dup@test.com',
          password: 'Senha@123',
        })
        .expect(409);
    });

    it('deve criar conta automaticamente no registro', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/account')
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);

      expect(res.body.bankCode).toBe('425');
      expect(res.body.branch).toBe('0001');
      expect(res.body.accountNumber).toMatch(/^\d{8}-\d$/);
      userAAccountNumber = res.body.accountNumber;

      const resB = await request(app.getHttpServer())
        .get('/api/account')
        .set('Authorization', `Bearer ${userBToken}`)
        .expect(200);

      userBAccountNumber = resB.body.accountNumber;

      // Contas devem ser diferentes
      expect(userAAccountNumber).not.toBe(userBAccountNumber);
    });
  });

  describe('Transferência normal', () => {
    it('deve depositar R$500 na conta A', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/transactions/deposit')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ amount: 500 })
        .expect(201);

      expect(res.body.balance).toBe(500);
    });

    it('deve transferir R$200 de A para B por conta', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/transactions/transfer')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          accountNumber: userBAccountNumber,
          bankCode: '425',
          amount: 200,
        })
        .expect(201);

      expect(res.body.senderBalance).toBe(300);
    });

    it('deve rejeitar transferência sem saldo', async () => {
      await request(app.getHttpServer())
        .post('/api/transactions/transfer')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          accountNumber: userBAccountNumber,
          bankCode: '425',
          amount: 10000,
        })
        .expect(400);
    });

    it('deve rejeitar transferência para si mesmo', async () => {
      await request(app.getHttpServer())
        .post('/api/transactions/transfer')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          accountNumber: userAAccountNumber,
          bankCode: '425',
          amount: 50,
        })
        .expect(400);
    });
  });

  describe('Transferência PIX', () => {
    it('deve cadastrar chave PIX para B (email)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/pix/keys')
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ type: 'EMAIL' })
        .expect(201);

      expect(res.body.type).toBe('EMAIL');
      expect(res.body.value).toBe('b@test.com');
    });

    it('deve transferir via PIX de A para B', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/pix/transfer')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          pixKey: 'b@test.com',
          amount: 100,
        })
        .expect(201);

      expect(res.body.senderBalance).toBe(200);
      expect(res.body.receiverName).toBe('Usuário B');
    });

    it('deve rejeitar PIX para chave própria', async () => {
      // A cadastra chave PIX
      await request(app.getHttpServer())
        .post('/api/pix/keys')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ type: 'EMAIL' })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/pix/transfer')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          pixKey: 'a@test.com',
          amount: 50,
        })
        .expect(400);
    });
  });

  describe('Reversão', () => {
    let transferId: string;

    it('deve criar transferência para teste de reversão', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/transactions/transfer')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          accountNumber: userBAccountNumber,
          bankCode: '425',
          amount: 50,
        })
        .expect(201);

      transferId = res.body.transaction.id;
    });

    it('deve reverter transferência pelo remetente', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/transactions/${transferId}/reverse`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(201);

      expect(res.body.transaction.type).toBe('REVERSAL');
    });

    it('deve bloquear reversão dupla', async () => {
      await request(app.getHttpServer())
        .post(`/api/transactions/${transferId}/reverse`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(400);
    });

    it('deve rejeitar reversão de transferência pelo destinatário', async () => {
      // Criar nova transferência A->B
      const res = await request(app.getHttpServer())
        .post('/api/transactions/transfer')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          accountNumber: userBAccountNumber,
          bankCode: '425',
          amount: 30,
        })
        .expect(201);

      // B tentar reverter (deve falhar — só A pode)
      await request(app.getHttpServer())
        .post(`/api/transactions/${res.body.transaction.id}/reverse`)
        .set('Authorization', `Bearer ${userBToken}`)
        .expect(403);
    });
  });

  describe('Histórico', () => {
    it('deve retornar histórico ordenado do mais recente', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/transactions')
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);

      expect(res.body.transactions).toBeDefined();
      expect(res.body.transactions.length).toBeGreaterThan(0);

      // Verificar que está ordenado (mais recente primeiro)
      const dates = res.body.transactions.map((tx: any) => new Date(tx.createdAt).getTime());
      for (let i = 1; i < dates.length; i++) {
        expect(dates[i - 1]).toBeGreaterThanOrEqual(dates[i]);
      }
    });
  });
});
