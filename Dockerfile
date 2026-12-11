# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
# Toolchain pour better-sqlite3 si aucun binaire précompilé musl n'est disponible.
RUN apk add --no-cache python3 make g++ libc6-compat
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS runner
RUN apk add --no-cache su-exec libc6-compat
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_PATH=/app/data/zombie.db \
    UPLOADS_DIR=/app/data/uploads

RUN addgroup -S nodejs && adduser -S nextjs -G nodejs && mkdir -p /app/data

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
# Migrations Drizzle, appliquées au démarrage (instrumentation.ts)
COPY --from=builder /app/drizzle ./drizzle
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh && chown -R nextjs:nodejs /app

EXPOSE 3000
VOLUME ["/app/data"]
# Démarre en root uniquement pour corriger les droits du volume, puis bascule sur `nextjs`.
ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "server.js"]
