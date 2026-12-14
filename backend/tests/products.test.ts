import request from 'supertest';
import { createApp } from '../src/app';
import { runSeed, seedProducts } from '../src/database/seed';
import { Product } from '../src/models';
import { closeDatabase, createFixtures, resetDatabase, setupDatabase } from './helpers';

const app = createApp();

beforeAll(setupDatabase);
beforeEach(resetDatabase);
afterAll(closeDatabase);

describe('GET /products', () => {
  it('lista produtos com preço em centavos, preço decimal e estoque', async () => {
    await createFixtures();

    const res = await request(app).get('/products');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(5);
    const arroz = res.body.find((p: { sku: string }) => p.sku === 'T-ARROZ');
    expect(arroz).toMatchObject({
      name: 'Arroz 5kg',
      priceCents: 2790,
      price: '27.90',
      stock: 10,
      available: true,
    });
    const esgotado = res.body.find((p: { sku: string }) => p.sku === 'T-ESGOTADO');
    expect(esgotado).toMatchObject({ stock: 0, available: false });
  });

  it('filtra produtos pelo nome (case-insensitive)', async () => {
    await createFixtures();

    const res = await request(app).get('/products').query({ search: 'arr' });

    expect(res.status).toBe(200);
    expect(res.body.map((p: { name: string }) => p.name)).toEqual(['Arroz 5kg']);
  });
});

describe('seed', () => {
  it('é idempotente: rodar várias vezes não duplica produtos nem reseta estoque', async () => {
    const first = await runSeed();
    expect(first).toBe(seedProducts.length);
    expect(seedProducts.length).toBeGreaterThanOrEqual(10);
    expect(seedProducts.some((p) => p.stock === 0)).toBe(true);

    await Product.update({ stock: 1 }, { where: { sku: 'ARROZ-5KG' } });

    const second = await runSeed();
    expect(second).toBe(0);
    expect(await Product.count()).toBe(seedProducts.length);
    expect((await Product.findOne({ where: { sku: 'ARROZ-5KG' } }))!.stock).toBe(1);
  });
});
