import { DataTypes, QueryInterface } from 'sequelize';

type MigrationParams = { context: QueryInterface };

const timestamps = {
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
};

export const up = async ({ context: qi }: MigrationParams): Promise<void> => {
  await qi.createTable('products', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    sku: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    price_cents: { type: DataTypes.INTEGER, allowNull: false },
    stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    ...timestamps,
  });

  // Defesa em profundidade: o banco nunca aceita estoque negativo ou preço negativo.
  await qi.sequelize.query(
    'ALTER TABLE products ADD CONSTRAINT products_stock_non_negative CHECK (stock >= 0)',
  );
  await qi.sequelize.query(
    'ALTER TABLE products ADD CONSTRAINT products_price_non_negative CHECK (price_cents >= 0)',
  );

  await qi.createTable('orders', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    total_cents: { type: DataTypes.INTEGER, allowNull: false },
    ...timestamps,
  });

  await qi.createTable('order_items', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    order_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'orders', key: 'id' },
      onDelete: 'CASCADE',
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'products', key: 'id' },
      onDelete: 'RESTRICT',
    },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    unit_price_cents: { type: DataTypes.INTEGER, allowNull: false },
    ...timestamps,
  });

  await qi.sequelize.query(
    'ALTER TABLE order_items ADD CONSTRAINT order_items_quantity_positive CHECK (quantity > 0)',
  );

  await qi.addIndex('order_items', ['order_id']);
  await qi.addIndex('order_items', ['product_id']);
};

export const down = async ({ context: qi }: MigrationParams): Promise<void> => {
  await qi.dropTable('order_items');
  await qi.dropTable('orders');
  await qi.dropTable('products');
};
