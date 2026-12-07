FROM node:24.13.0-bookworm-slim

ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY --chown=node:node backend/ ./backend/
COPY --chown=node:node frontend/ ./frontend/
COPY --chown=node:node shared/ ./shared/
USER node
EXPOSE 8080
CMD ["node", "backend/server.mjs"]
