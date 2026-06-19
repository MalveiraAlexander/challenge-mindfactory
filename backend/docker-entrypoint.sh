#!/bin/sh
set -e

echo "⏳ Aplicando migraciones Prisma..."
npx prisma migrate deploy

if [ "${RUN_SEED:-false}" = "true" ]; then
  echo "🌱 Ejecutando seed..."
  # Idempotente: el seed limpia y recarga datos de demo.
  # --transpile-only: sin type-check (no requiere @types en runtime).
  # --skip-project + --compiler-options: opciones explícitas y consistentes,
  # independientes de la versión de TypeScript instalada en runtime.
  npx ts-node --transpile-only --skip-project \
    --compiler-options '{"module":"commonjs","moduleResolution":"node","target":"ES2021","esModuleInterop":true,"skipLibCheck":true,"resolveJsonModule":true,"ignoreDeprecations":"6.0"}' \
    prisma/seed.ts || echo "⚠️  Seed falló o ya estaba aplicado; continúo."
fi

echo "🚀 Iniciando API..."
exec node dist/main.js
