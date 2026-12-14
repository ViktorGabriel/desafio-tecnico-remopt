import { resolveTestDbName } from './testDb';

// Executado antes de cada arquivo de teste (antes dos imports da aplicação),
// garantindo que o Sequelize conecte no banco de testes.
process.env.NODE_ENV = 'test';
process.env.DB_NAME = resolveTestDbName();
