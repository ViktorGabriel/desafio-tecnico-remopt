import { Op, WhereOptions } from 'sequelize';
import { Product } from '../models';
import { centsToDecimalString } from '../utils/money';

export interface ProductDTO {
  id: number;
  sku: string;
  name: string;
  priceCents: number;
  price: string;
  stock: number;
  available: boolean;
}

export const toProductDTO = (product: Product): ProductDTO => ({
  id: product.id,
  sku: product.sku,
  name: product.name,
  priceCents: product.priceCents,
  price: centsToDecimalString(product.priceCents),
  stock: product.stock,
  available: product.stock > 0,
});

export const listProducts = async (search?: string): Promise<ProductDTO[]> => {
  const term = search?.trim();
  const where: WhereOptions<Product> = term ? { name: { [Op.iLike]: `%${term}%` } } : {};
  const products = await Product.findAll({ where, order: [['name', 'ASC']] });
  return products.map(toProductDTO);
};
