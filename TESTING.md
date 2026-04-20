# 🧪 Guia de Testes e Validação

Procedimento completo para testar a aplicação de Carteira Digital.

---

## ✅ Checklist Pré-Deployment

### Verificações Técnicas
- [ ] Código compila sem erros: `npm run build`
- [ ] Testes unitários passam: `npm run test`
- [ ] Testes E2E passam: `npm run test:e2e`
- [ ] Sem warnings linter: `npm run lint`
- [ ] Docker build bem-sucedido: `docker build apps/api`
- [ ] Docker Compose sobe sem erros: `docker-compose up -d`

### Verificações de Segurança
- [ ] JWT_SECRET alterado em produção
- [ ] bcrypt salt rounds ≥ 10
- [ ] Senhas nunca em logs
- [ ] CORS configurado corretamente
- [ ] Rate limiting ativo
- [ ] Validação de entrada em todos DTOs

### Verificações de Banco de Dados
- [ ] Migrações executadas: `prisma migrate deploy`
- [ ] Schema atualizado: `prisma generate`
- [ ] Backup criado antes de produção
- [ ] Índices no lugar: `id`, `email`, `userId`

---

## 🚀 Testes Manuais

### 1️⃣ Fluxo de Autenticação

```bash
# Terminal 1: Postgres
docker run -d \
  -e POSTGRES_USER=grp_adcb \
  -e POSTGRES_PASSWORD=grp_adcb \
  -e POSTGRES_DB=postgres \
  -p 5432:5432 \
  postgres:16-alpine

# Terminal 2: API
cd apps/api
npm install
npm run prisma:migrate
npm run start:dev

# Terminal 3: Web
cd apps/web
npm install
npm run dev
```

\> Abrir `http://localhost:3000`

#### Teste: Registrar
```
1. Clique em "Registrar"
2. Preencha: Nome="João", CPF="529.982.247-25", Telefone="(11) 99999-1234", Email="joao@test.com", Senha="Senha@123"
3. Clique "Registrar"
✅ Esperado: Redirecionar para Dashboard com saldo R$0,00
```

#### Teste: Login (novo usuário)
```
1. Logout ou abrir incognito
2. Vá para http://localhost:3000/login
3. Preencha: Email="joao@test.com", Senha="Senha@123"
4. Clique "Entrar"
✅ Esperado: Ir para Dashboard
```

#### Teste: Refresh Token
```
1. Obter refresh token do response de login (no DevTools → Network)
2. Aguarde 15 minutos (expiração do access token)
3. Tente fazer uma ação (depositar, transferir)
✅ Esperado: Renovar token automaticamente, operação sucede
```

#### Teste: Logout
```
1. No Dashboard, clique "Logout"
2. Tente acessar /dashboard
✅ Esperado: Redirecionar para /login
```

---

### 2️⃣ Fluxo de Depósito

#### Teste: Depósito Simples
```
1. Dashboard → Sacar? Não, Depositar
2. Preencha R$ 100
3. Clique "Depositar"
✅ Esperado: 
   - Saldo atualiza para R$ 100
   - Transação aparece no histórico (DEPOSIT)
```

#### Teste: Depósito com Saldo Negativo
```
1. Transferir R$ 150 para novo usuário (criar antes)
   Saldo ficará: -R$ 50
2. Depositar R$ 200
✅ Esperado:
   - Abate dívida: -50 + 200 = R$ 150
   - Histórico mostra: DEPOSIT R$ 200
   - Transação anterior mostra status COMPLETED
```

#### Teste: Depósito Inválido
```
1. Tente depositar R$ -10 (negativo)
2. Tente depositar R$ 0
✅ Esperado: Formulário rejeita (validação client-side)
```

---

### 3️⃣ Fluxo de Transferência e PIX

#### Teste: Transferência por Conta (TED)
```
1. Dashboard → Transferir
2. Escolha "Transferência" (se perguntado entre TED/PIX)
3. Preencha os dados da conta (Banco, Agência, Conta) e Valor
4. Clique "Transferir"
✅ Esperado:
   - Seu saldo reduz o valor transferido
   - Histórico mostra: TRANSFER
   - Destinatário recebe o valor
```

#### Teste: Transferência via PIX
```
1. Dashboard → Transferir
2. Escolha "PIX"
3. Use alguma chave email cadastrada (ex: maria@test.com)
4. Confirmar valor
✅ Esperado:
   - Transação de PIX realizada com sucesso
   - Histórico mostra o ícone de PIX diferenciado
```

#### Teste: Saldo Insuficiente
```
1. Saldo atual: R$ 30
2. Tentar transferir R$ 50 (TED ou PIX)
✅ Esperado: 
   - Erro de saldo
   - Nenhuma transação criada
   - Saldo continua R$ 30
```

---

### 4️⃣ Fluxo de Reversão

#### Teste: Reverter Depósito
```
1. Fazer depósito R$ 100
2. No histórico, clique no ícone de reversão (↶)
3. Confirme reversão
✅ Esperado:
   - Saldo reduz R$ 100 (volta ao anterior)
   - Histórico mostra: REVERSAL (vinculado ao depósito original)
   - Transação original marca como REVERSED
```

#### Teste: Reverter Transferência/PIX (como remetente)
```
1. Transferir R$ 50
2. No histórico, clique reversão na transferência
✅ Esperado:
   - Seu saldo restaura: +R$ 50
   - Destinatário perde: -R$ 50
```

---

### 5️⃣ Histórico de Transações e Filtros

#### Teste: Filtros Rápidos de Data
```
1. Fazer algumas transações hoje
2. Ir para Dashboard → Extrato
3. Clicar em "7 dias" ou "15 dias"
✅ Esperado:
   - Lista exibe as transações corretamente
   - Resumo do filtro ("📅 10/01/2026 — 17/01/2026") é exibido
```

#### Teste: Calendário Personalizado
```
1. Ver histórico
2. Clicar em "📅 Personalizado"
3. O calendário abre. Clicar no dia inicial, depois final, e em "Aplicar"
✅ Esperado:
   - Calendário fecha
   - Resultados listados exatamente naquele intervalo de dias
   - Botão "✕ Limpar" fica visível para resetar o filtro
```

#### Teste: Dados Exibidos
```
1. Na transação, verificar:
   - ✅ Tipo (Depósito/Transferência/Estorno)
   - ✅ Valor (+ ou - de acordo)
   - ✅ Data/hora formatada (pt-BR)
   - ✅ Nome do outro envolvido (se houver)
   - ✅ Ícone de reversão se aplicável
```

---

## 🔌 Testes de API (cURL)

### Registrar
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João",
    "cpf": "529.982.247-25",
    "phone": "(11) 99999-1234",
    "email": "joao@test.com",
    "password": "Senha@123"
  }'

# Response:
{
  "user": { "id": "uuid...", "name": "João", "email": "joao@test.com" },
  "accessToken": "eyJhbGc...",
  "refreshToken": "uuid..."
}
```

### Login
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "joao@test.com",
    "password": "Senha@123"
  }'
```

### Depositar
```bash
TOKEN="eyJhbGc..." # do login

curl -X POST http://localhost:3001/api/transactions/deposit \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "amount": 100 }'

# Response:
{
  "id": "tx-uuid...",
  "type": "DEPOSIT",
  "status": "COMPLETED",
  "amount": 100.00,
  "balance": 100.00,
  "createdAt": "2024-01-20T16:00:00Z"
}
```

### Transferir
```bash
curl -X POST http://localhost:3001/api/transactions/transfer \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "accountNumber": "12345678-9",
    "bankCode": "425",
    "amount": 50
  }'
```

### Reverter
```bash
TXID="tx-uuid-da-transferencia"

curl -X POST http://localhost:3001/api/transactions/$TXID/reverse \
  -H "Authorization: Bearer $TOKEN"
```

### Histórico
```bash
curl -X GET "http://localhost:3001/api/transactions?page=1&limit=20" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🟢 Teste de Stress

### Simular Alta Concorrência
```bash
# Instalar Apache Bench
apt-get install apache2-utils  # Linux
brew install httpd             # macOS

# Fazer 1000 requisições com 10 concorrentes
ab -n 1000 -c 10 \
  -H "Authorization: Bearer $TOKEN" \
  http://localhost:3001/api/wallet
```

**Esperado:**
- ✅ Sem erros 5xx
- ✅ Response time < 1s
- ✅ Rate limiting ativo (429 após 10 req/min)

---

## 🐛 Testes de Erro

### 401 Unauthorized
```bash
curl http://localhost:3001/api/wallet
# Response: 401 "Token não encontrado"
```

### 403 Forbidden
```bash
# Tentar acessar wallet de outro usuário via API
# (Implementação atual: user só vê sua wallet)
```

### 400 Bad Request
```bash
curl -X POST http://localhost:3001/api/transactions/deposit \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "amount": -100 }'
# Response: 400 "Valor deve ser positivo"
```

### 404 Not Found
```bash
curl -X POST http://localhost:3001/api/transactions/fake-id/reverse \
  -H "Authorization: Bearer $TOKEN"
# Response: 404 "Transação não encontrada"
```

### 409 Conflict
```bash
# Registrar com email já existente
curl -X POST http://localhost:3001/api/auth/register \
  -d '{ "email": "joao@test.com", ... }'
# Response: 409 "E-mail já cadastrado"
```

---

## 📊 Verificações de Integridade

### Banco de Dados
```bash
# Acessar Postgres
psql -U grp_adcb -d postgres -h localhost

# Verificar dados
SELECT * FROM users;
SELECT * FROM wallets;
SELECT * FROM transactions;
SELECT * FROM refresh_tokens;
```

### Logs da API
```bash
# Em tempo real
docker logs wallet-api -f

# Últimas 100 linhas
docker logs wallet-api --tail 100
```

### Integridade Transacional
```bash
-- Verificar que não há saldo 0 sem criação de wallet
SELECT COUNT(*) FROM users u 
WHERE NOT EXISTS (SELECT 1 FROM wallets w WHERE w.user_id = u.id);
-- Resultado: 0

-- Verificar que reversões têm relatedTransactionId
SELECT COUNT(*) FROM transactions 
WHERE type = 'REVERSAL' AND related_transaction_id IS NULL;
-- Resultado: 0
```

---

## ✨ Performance

### Medir Tempo de Resposta
```bash
time curl -X POST http://localhost:3001/api/transactions/deposit \
  -H "Authorization: Bearer $TOKEN" \
  -d '{ "amount": 100 }'

# Esperado: < 200ms
```

### Verificar Índices
```bash
# Postgres
\d users;
\d wallets;
\d transactions;

# Procurar índices (INDEX)
```

---

## 🚀 Próximos Passos (Pós-Deploy)

### Monitoramento
- [ ] Alertas de erros 5xx
- [ ] Alertas de taxa de erro > 1%
- [ ] Alertas de tempo médio > 500ms
- [ ] Logs centralizados (Datadog, ELK)

### Segurança
- [ ] Implementar 2FA
- [ ] Auditar logs de acesso
- [ ] Testar penetração
- [ ] Verificar OWASP Top 10

### Escalabilidade
- [ ] Implementar cache (Redis)
- [ ] Criar read replicas
- [ ] Load testing com k6 ou gatling

---

## 📝 Exemplo de Output Esperado

### Login Bem-Sucedido
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "João Silva",
    "email": "joao@example.com"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "f47ac10b-58cc-4372-a567-0e02b2c3d479"
}
```

### Depósito Bem-Sucedido
```json
{
  "id": "d1b2e3f4-5678-90ab-cdef-1234567890ab",
  "type": "DEPOSIT",
  "status": "COMPLETED",
  "amount": 250.50,
  "balance": 1500.50,
  "createdAt": "2024-01-20T16:30:45.123Z"
}
```

### Erro de Saldo Insuficiente
```json
{
  "statusCode": 400,
  "message": "Saldo insuficiente",
  "path": "/api/transactions/transfer",
  "timestamp": "2024-01-20T16:31:00.000Z"
}
```

---

## ✅ Checklist Final

- [ ] Todos os testes manuais passam
- [ ] Nenhum erro no console (browser)
- [ ] Nenhum erro nos logs da API
- [ ] Responsividade OK em mobile
- [ ] Sem memory leaks (DevTools)
- [ ] Performance aceitável (< 500ms)
- [ ] Segurança verificada (sem senhas em logs)
- [ ] Documentação atualizada
- [ ] README pronto
- [ ] Deploy checklist completo

---

Quando tudo passar: ✅ **PRONTO PARA PRODUÇÃO**

