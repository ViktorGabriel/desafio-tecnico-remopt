import { Product } from '../models';

export interface SeedProduct {
  sku: string;
  name: string;
  priceCents: number;
  stock: number;
}

export const seedProducts: SeedProduct[] = [
  { sku: 'ARROZ-5KG', name: 'Arroz Branco Tipo 1 5kg', priceCents: 2790, stock: 25 },
  { sku: 'FEIJAO-1KG', name: 'Feijão Carioca 1kg', priceCents: 899, stock: 40 },
  { sku: 'CAFE-500G', name: 'Café Torrado e Moído 500g', priceCents: 1890, stock: 15 },
  { sku: 'LEITE-1L', name: 'Leite Integral 1L', priceCents: 549, stock: 60 },
  { sku: 'ACUCAR-1KG', name: 'Açúcar Refinado 1kg', priceCents: 479, stock: 30 },
  { sku: 'OLEO-900ML', name: 'Óleo de Soja 900ml', priceCents: 799, stock: 8 },
  { sku: 'MACARRAO-500G', name: 'Macarrão Espaguete 500g', priceCents: 459, stock: 50 },
  { sku: 'AZEITE-500ML', name: 'Azeite de Oliva Extra Virgem 500ml', priceCents: 3990, stock: 3 },
  { sku: 'CHOCOLATE-90G', name: 'Chocolate ao Leite 90g', priceCents: 699, stock: 0 },
  { sku: 'SABAO-1KG', name: 'Sabão em Pó 1kg', priceCents: 1549, stock: 12 },
  { sku: 'BALA-UN', name: 'Bala de Hortelã (unidade)', priceCents: 10, stock: 500 },
  { sku: 'CHICLETE-UN', name: 'Chiclete de Menta (unidade)', priceCents: 20, stock: 300 },
];

/**
 * Seed idempotente: usa INSERT ... ON CONFLICT (sku) DO NOTHING.
 * Reiniciar a aplicação não duplica produtos nem sobrescreve o estoque
 * que já foi alterado por compras.
 */
export const runSeed = async (): Promise<number> => {
  const before = await Product.count();
  await Product.bulkCreate(seedProducts, { ignoreDuplicates: true });
  const after = await Product.count();
  return after - before;
};
