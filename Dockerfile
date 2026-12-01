# syntax=docker/dockerfile:1
FROM node:26.14.0-alpine AS base

FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NOTION_DATA_SOURCE_ID
ARG NOTION_AUTHORS_DATA_SOURCE_ID
ARG NEXT_PUBLIC_GA_ID

ENV NOTION_DATA_SOURCE_ID=$NOTION_DATA_SOURCE_ID
ENV NOTION_AUTHORS_DATA_SOURCE_ID=$NOTION_AUTHORS_DATA_SOURCE_ID
ENV NEXT_PUBLIC_GA_ID=$NEXT_PUBLIC_GA_ID

RUN --mount=type=secret,id=NOTION_API_KEY,env=NOTION_API_KEY,required=true \
    --mount=type=secret,id=NOTION_IMAGE_SIGNING_SECRET,env=NOTION_IMAGE_SIGNING_SECRET \
    npm run build

FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
RUN mkdir -p .next/cache && chown -R nextjs:nodejs .next

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
