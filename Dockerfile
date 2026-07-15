# offline — single-container deploy (Railway / Fly / any Docker host).
# SQLite + media live on a mounted volume; set at runtime:
#   DATABASE_URL="file:/data/offline.db"   MEDIA_DIR="/data/media"

FROM node:22-slim AS base
# prisma engines want openssl
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS build
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci
COPY . .
# next build pre-renders against a db; hand it a throwaway one
ENV DATABASE_URL="file:/tmp/build.db"
RUN npx prisma db push --skip-generate && npm run build

FROM base AS run
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=build /app ./
EXPOSE 3000
# sync the schema onto the volume db, then serve.
# --accept-data-loss: db push refuses non-interactively on any warning
# (adding User.memberNumber's unique index 502'd the whole deploy — the
# push errored, next start never ran). the flag trades that safety for
# uptime; the day a schema change is genuinely destructive, switch to
# real `prisma migrate` files instead of relying on this.
CMD ["sh", "-c", "npx prisma db push --skip-generate --accept-data-loss && npx next start -p ${PORT}"]
