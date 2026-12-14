import { Sequelize } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';
import * as createTables from './migrations/001-create-tables';

/**
 * As migrations são registradas explicitamente (em vez de glob) para que
 * funcionem igual tanto com ts-node/ts-jest quanto com o código compilado em dist/.
 */
export const createMigrator = (sequelize: Sequelize) =>
  new Umzug({
    migrations: [{ name: '001-create-tables', ...createTables }],
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize, tableName: 'sequelize_meta' }),
    logger: undefined,
  });

export const runMigrations = async (sequelize: Sequelize): Promise<string[]> => {
  const executed = await createMigrator(sequelize).up();
  return executed.map((m) => m.name);
};
