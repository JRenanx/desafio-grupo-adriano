FROM node:20-alpine AS base

RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

# Instala dependências
COPY package.json package-lock.json* ./
RUN npm install

# Copia código e faz o build
COPY . .
RUN npm run build

# Produção
FROM node:20-alpine AS production

WORKDIR /app

# No Next.js standalone, o server.js fica dentro de .next/standalone
COPY --from=base /app/.next/standalone ./
COPY --from=base /app/.next/static ./.next/static
COPY --from=base /app/public ./public

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# O Next.js standalone mapeia as pastas de forma específica
CMD ["node", "server.js"]
