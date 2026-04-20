FROM node:20-slim AS base

RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Instala dependências
COPY package.json package-lock.json* ./
COPY prisma ./prisma/
RUN npm install
RUN npx prisma generate

# Copia código e faz o build (O .dockerignore garante que dist e node_modules locais não venham)
COPY . .
RUN npm run build

# Produção
FROM node:20-slim AS production

RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copia apenas o necessário do estágio base
COPY --from=base /app/package.json ./
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/dist ./dist
COPY --from=base /app/prisma ./prisma

EXPOSE 3001

# Comando robusto: tenta rodar dist/main.js ou dist/src/main.js
CMD ["sh", "-c", "npx prisma migrate deploy && (node dist/main.js || node dist/src/main.js || echo 'ERRO: main.js nao encontrado')"]
