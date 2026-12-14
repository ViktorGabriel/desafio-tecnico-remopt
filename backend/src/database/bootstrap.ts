import { sequelize } from '../models';
import { runMigrations } from './migrator';
import { runSeed } from './seed';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Aguarda o banco aceitar conexões (com retentativas), aplica as migrations
 * pendentes e executa o seed idempotente.
 */
export const bootstrapDatabase = async ({ retries = 10, delayMs = 2000 } = {}): Promise<void> => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await sequelize.authenticate();
      break;
    } catch (error) {
      if (attempt >= retries) throw error;
      console.warn(`[db] banco indisponível (tentativa ${attempt}/${retries}), tentando novamente...`);
      await sleep(delayMs);
    }
  }

  const executed = await runMigrations(sequelize);
  if (executed.length > 0) {
    console.log(`[db] migrations aplicadas: ${executed.join(', ')}`);
  }

  const inserted = await runSeed();
  console.log(`[db] seed concluído (${inserted} produto(s) novo(s) inserido(s)).`);
};
