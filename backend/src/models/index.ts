import { sequelize } from '../config/database';
import { Order } from './Order';
import { OrderItem } from './OrderItem';
import { Product } from './Product';

Order.hasMany(OrderItem, { as: 'items', foreignKey: 'orderId', onDelete: 'CASCADE' });
OrderItem.belongsTo(Order, { as: 'order', foreignKey: 'orderId' });

Product.hasMany(OrderItem, { as: 'orderItems', foreignKey: 'productId' });
OrderItem.belongsTo(Product, { as: 'product', foreignKey: 'productId' });

export { sequelize, Order, OrderItem, Product };
