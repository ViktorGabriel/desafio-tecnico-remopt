import { createApp } from './app';
import { env } from './config/env';
import { bootstrapDatabase } from './database/bootstrap';
import { sequelize } from './models';

const main = async () => {
  await bootstrapDatabase();

  const app = createApp();
  // Sem host explícito: o Node escuta em "::" (IPv4 + IPv6) quando o IPv6 está
  // disponível e cai para 0.0.0.0 quando não está.
  const server = app.listen(env.port, () => {
    console.log(`[api] servidor rodando em http://localhost:${env.port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[api] recebido ${signal}, encerrando...`);
    server.close();
    await sequelize.close();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
};

main().catch((error) => {
  console.error('[api] falha ao iniciar a aplicação:', error);
  process.exit(1);
});
