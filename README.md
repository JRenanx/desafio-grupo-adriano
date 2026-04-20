# 💳 Carteira Digital

Aplicação completa de carteira financeira digital com depósito, transferência por conta, transferência PIX, estorno e gerenciamento de chaves PIX.

## 🛠️ Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | Next.js 14 (App Router) + React 18 + TypeScript |
| Backend | NestJS 10 + TypeScript |
| Banco de dados | PostgreSQL 16 |
| ORM | Prisma 5 |
| Autenticação | JWT + Refresh Token com rotação |
| Container | Docker + Docker Compose |
| Testes | Jest + Supertest |

## 📋 Pré-requisitos

- Docker e Docker Compose **OU**
- Node.js 18+ e PostgreSQL 16

## 🚀 Como rodar

### Com Docker (recomendado)

```bash
docker compose up --build
```

Isso sobe 3 serviços:
- **postgres** → `localhost:5432`
- **api** → `http://localhost:3001`
- **web** → `http://localhost:3000`

### Sem Docker

```bash
# 1. Configurar banco de dados
# Criar banco PostgreSQL e configurar DATABASE_URL no .env

# 2. API
cd apps/api
cp .env.local .env
npm install
npx prisma migrate dev
npm run start:dev

# 3. Web
cd apps/web
cp .env.local .env
npm install
npm run dev
```

## 🔑 Variáveis de ambiente

| Variável | Descrição | Default |
|----------|-----------|---------|
| `DATABASE_URL` | URL do PostgreSQL | `postgresql://grp_adcb:grp_adcb@postgres:5432/postgres` |
| `JWT_SECRET` | Segredo para assinar JWT | (obrigatório em prod) |
| `JWT_EXPIRATION` | TTL do access token | `15m` |
| `REFRESH_TOKEN_EXPIRATION_DAYS` | Dias até expirar refresh | `7` |
| `API_PORT` | Porta da API | `3001` |
| `NEXT_PUBLIC_API_URL` | URL da API (browser) | `http://localhost:3001` |
| `API_URL` | URL da API (server) | `http://api:3001` |

## 📊 Modelo de Dados

```
User (1) ── (1) Account  (banco 425, agência 0001, conta XXXXXXXX-D)
  │
  ├── (1) Wallet          (saldo decimal 18,2)
  │     └── (N) Transaction (deposit/transfer/pix/reversal)
  │
  ├── (N) PixKey          (CPF/PHONE/EMAIL/RANDOM)
  │
  └── (N) RefreshToken    (rotação após uso)
```

## 🏗️ Decisões Arquiteturais

### Por que número de conta XXXXXXXX-D?
- Formato bancário brasileiro padrão
- Dígito verificador calculado com módulo 11 (mesmo algoritmo usado por bancos)
- Unicidade garantida pelo banco + retry em caso de colisão
- Impossível enumerar por força bruta (10^8 combinações)

### Por que Repository Pattern?
- Desacopla lógica de negócio da persistência
- Facilita testes unitários com mocks
- Centraliza queries em um lugar

### Por que transações atômicas?
- Todas operações financeiras usam `prisma.$transaction()`
- Se qualquer etapa falhar, NADA é persistido
- Previne estados inconsistentes (ex: débito sem crédito)

### Por que Refresh Token com rotação?
- Access token expira em 15 min (curta duração)
- Refresh token é UUID armazenado no banco
- Após uso, token antigo é revogado e novo é gerado
- Se token vazado for usado, a cadeia é interrompida

### Por que status PENDING na reversão?
- Se destinatário não tem saldo para devolver, reversão não falha silenciosamente
- Cria registro PENDING — operação fica documentada
- Evita situação onde remetente perde dinheiro sem perceber

### Por que validação real de CPF?
- Algoritmo dos dois dígitos verificadores (módulo 11)
- Rejeita CPFs com todos dígitos iguais
- Aceita com ou sem formatação (normalizado para dígitos)

## 📚 API Endpoints

### Autenticação
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/register` | Registrar (nome, CPF, telefone, email, senha) |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Renovar token |
| POST | `/api/auth/logout` | Revogar refresh token |

### Conta
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/account` | Dados da conta |
| GET | `/api/account/lookup?accountNumber=X&bankCode=X` | Buscar conta (confirmação) |

### Carteira
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/wallet` | Consultar saldo |

### Transações
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/transactions/deposit` | Depósito |
| POST | `/api/transactions/transfer` | Transferência por conta |
| POST | `/api/transactions/:id/reverse` | Estornar transação |
| GET | `/api/transactions` | Histórico (paginado) |

### PIX
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/pix/keys` | Listar chaves PIX |
| POST | `/api/pix/keys` | Cadastrar chave |
| DELETE | `/api/pix/keys/:id` | Excluir chave |
| GET | `/api/pix/lookup?key=X` | Buscar conta por chave |
| POST | `/api/pix/transfer` | Transferência via PIX |

### Swagger
Documentação interativa em: `http://localhost:3001/api/docs`

## 🧪 Testes

```bash
# Unitários
cd apps/api
npm run test

# E2E (requer Postgres)
npm run test:e2e

# Com coverage
npm run test:cov
```

### Cobertura dos testes:
- ✅ Validação CPF (algoritmo real)
- ✅ Geração de conta única (formato XXXXXXXX-D, retry em colisão)
- ✅ Geração de chave PIX aleatória (32 chars alfanuméricos)
- ✅ Depósito com saldo negativo (abatimento de dívida)
- ✅ Transferência sem saldo (rejeição)
- ✅ Bloqueio de chave PIX duplicada
- ✅ Transferência normal E2E
- ✅ Transferência PIX E2E
- ✅ Reversão dupla (bloqueio)
- ✅ Transferência para si mesmo (bloqueio)
- ✅ Reversão: apenas remetente

## 🔒 Segurança

- CPF validado com algoritmo real (módulo 11)
- Senha com bcrypt (salt ≥ 10)
- Rate limiting (ThrottlerModule - 10 req/min por IP)
- Sanitização via class-validator + whitelist
- Nenhum dado sensível nas respostas (senha nunca exposta)
- Tokens de refresh invalidados após uso
- Contas e chaves PIX impossíveis de enumerar
