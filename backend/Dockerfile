
FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
RUN npm ci

COPY tsconfig.base.json ./tsconfig.base.json
COPY backend ./backend

RUN npm run prisma:generate -w backend \
  && npm run build -w backend


FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/backend ./backend

WORKDIR /app/backend
EXPOSE 4000


CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
