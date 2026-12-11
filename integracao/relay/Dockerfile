# Build from integracao/:  docker build -f relay/Dockerfile -t leite-contado-relay .
FROM node:24-alpine
WORKDIR /app
COPY protocol/message.ts protocol/
COPY relay/server.ts relay/
ENV NODE_ENV=production PORT=8787
USER node
EXPOSE 8787
HEALTHCHECK --interval=15s --timeout=3s --retries=3 CMD wget -q --spider http://127.0.0.1:8787/healthz || exit 1
CMD ["node", "relay/server.ts"]
