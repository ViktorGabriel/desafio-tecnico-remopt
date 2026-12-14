import { runMigrations } from '../src/database/migrator';
import { Order, OrderItem, Product, sequelize } from '../src/models';

export const setupDatabase = async (): Promise<void> => {
  await runMigrations(sequelize);
};

export const resetDatabase = async (): Promise<void> => {
  await sequelize.query('TRUNCATE TABLE order_items, orders, products RESTART IDENTITY CASCADE');
};

export interface Fixtures {
  arroz: Product;
  feijao: Product;
  esgotado: Product;
  bala: Product;
  chiclete: Product;
}

export const createFixtures = async (): Promise<Fixtures> => {
  const [arroz, feijao, esgotado, bala, chiclete] = await Product.bulkCreate(
    [
      { sku: 'T-ARROZ', name: 'Arroz 5kg', priceCents: 2790, stock: 10 },
      { sku: 'T-FEIJAO', name: 'Feijão 1kg', priceCents: 899, stock: 2 },
      { sku: 'T-ESGOTADO', name: 'Chocolate', priceCents: 699, stock: 0 },
      { sku: 'T-BALA', name: 'Bala', priceCents: 10, stock: 100 },
      { sku: 'T-CHICLETE', name: 'Chiclete', priceCents: 20, stock: 100 },
    ],
    { returning: true },
  );
  return { arroz, feijao, esgotado, bala, chiclete };
};

export const stockOf = async (id: number): Promise<number> => {
  const product = await Product.findByPk(id);
  return product!.stock;
};

export const countOrders = () => Order.count();
export const countOrderItems = () => OrderItem.count();

export const closeDatabase = () => sequelize.close();
