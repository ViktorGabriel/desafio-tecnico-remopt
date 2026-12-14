FROM node:22-alpine

WORKDIR /app

# Instala TODAS as dependências (inclusive dev) para permitir rodar
# os testes dentro do container: `docker compose exec backend npm test`
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json jest.config.js ./
COPY src ./src
COPY tests ./tests

RUN npm run build

ENV PORT=3001
EXPOSE 3001

CMD ["node", "dist/server.js"]
