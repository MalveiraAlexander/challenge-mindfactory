# ───────────────────────── Stage 1: build ─────────────────────────
# node:20-slim (Debian/glibc): base estable para Prisma (evita los problemas
# de openssl/musl de Alpine con el query/schema engine).
FROM node:20-slim AS builder
WORKDIR /app

# Prisma necesita openssl + certificados.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && \
    rm -rf /var/lib/apt/lists/*

# Instala dependencias (incluye dev para compilar y generar Prisma Client).
COPY package*.json ./
RUN npm install --no-audit --no-fund

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build

# ──────────────────────── Stage 2: runtime ────────────────────────
FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && \
    rm -rf /var/lib/apt/lists/*

# Solo dependencias de producción.
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

# Artefactos de build + Prisma (schema, migraciones, cliente generado, seed).
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY prisma ./prisma
COPY tsconfig*.json ./
COPY docker-entrypoint.sh ./docker-entrypoint.sh

# ts-node + typescript para ejecutar el seed (TypeScript) en runtime.
RUN npm install --no-save ts-node typescript @types/node && \
    chmod +x docker-entrypoint.sh

EXPOSE 3001
ENTRYPOINT ["./docker-entrypoint.sh"]
