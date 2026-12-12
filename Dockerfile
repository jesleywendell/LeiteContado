FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM deps AS build
COPY . .
RUN npm run build && npm run build:server

# The sync server: one file, and the database in a volume.
FROM node:24-alpine AS api
WORKDIR /app
COPY --from=build /app/dist-server/main.mjs ./main.mjs
ENV NODE_ENV=production PORT=8787 DB_PATH=/data/leite-contado.db
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8787
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --start-interval=1s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8787/api/health || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "main.mjs"]

# The app, last: it is what `docker build .` makes.
FROM nginx:alpine AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --start-interval=1s --retries=3 \
  CMD wget -q --spider http://127.0.0.1/healthz || exit 1
