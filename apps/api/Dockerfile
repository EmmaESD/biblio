# Contexte de build : racine du monorepo (voir docker-compose.yml)

# ─── Étape 1 : build ──────────────────────────────────────────
FROM node:22-slim AS build
WORKDIR /app

# On copie d'abord les package.json pour profiter du cache Docker
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN npm ci

COPY packages/shared packages/shared
COPY apps/api apps/api
# "build" = prisma generate + nest build
RUN npm run build -w @projet/api

# ─── Étape 2 : image finale (dépendances de prod uniquement) ──
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN npm ci --omit=dev -w @projet/api && npm cache clean --force

# Fichiers Prisma nécessaires pour appliquer les migrations au démarrage
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/
COPY --from=build /app/apps/api/dist apps/api/dist

WORKDIR /app/apps/api
EXPOSE 3000
USER node
# Applique les migrations en attente, puis lance l'API
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
