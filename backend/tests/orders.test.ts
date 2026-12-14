import request from 'supertest';
import { createApp } from '../src/app';
import {
  closeDatabase,
  countOrderItems,
  countOrders,
  createFixtures,
  Fixtures,
  resetDatabase,
  setupDatabase,
  stockOf,
} from './helpers';

const app = createApp();
let f: Fixtures;

beforeAll(setupDatabase);
beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();
});
afterAll(closeDatabase);

describe('POST /orders - compra com sucesso', () => {
  it('registra o pedido, os itens e diminui o estoque no banco', async () => {
    const res = await request(app)
      .post('/orders')
      .send({
        items: [
          { productId: f.arroz.id, quantity: 3 },
          { productId: f.feijao.id, quantity: 2 },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(3 * 2790 + 2 * 899);
    expect(res.body.total).toBe('101.68');
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          productId: f.arroz.id,
          productName: 'Arroz 5kg',
          quantity: 3,
          unitPriceCents: 2790,
        }),
        expect.objectContaining({
          productId: f.feijao.id,
          productName: 'Feijão 1kg',
          quantity: 2,
          unitPriceCents: 899,
        }),
      ]),
    );

    expect(await stockOf(f.arroz.id)).toBe(7);
    expect(await stockOf(f.feijao.id)).toBe(0);
    expect(await countOrders()).toBe(1);
    expect(await countOrderItems()).toBe(2);
  });

  it('ignora qualquer preço enviado pelo frontend e usa o preço do banco', async () => {
    const res = await request(app)
      .post('/orders')
      .send({
        items: [{ productId: f.arroz.id, quantity: 1, price: 0.01, unitPriceCents: 1 }],
        totalCents: 1,
      });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(2790);
    expect(res.body.items[0].unitPriceCents).toBe(2790);
  });

  it('calcula em centavos inteiros: R$ 0,10 + R$ 0,20 = R$ 0,30 exatos', async () => {
    const res = await request(app)
      .post('/orders')
      .send({
        items: [
          { productId: f.bala.id, quantity: 1 },
          { productId: f.chiclete.id, quantity: 1 },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(30);
    expect(res.body.total).toBe('0.30');
  });

  it('agrupa itens repetidos do mesmo produto', async () => {
    const res = await request(app)
      .post('/orders')
      .send({
        items: [
          { productId: f.arroz.id, quantity: 1 },
          { productId: f.arroz.id, quantity: 2 },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(3);
    expect(await stockOf(f.arroz.id)).toBe(7);
  });

  it('aparece no histórico de compras (GET /orders)', async () => {
    await request(app)
      .post('/orders')
      .send({ items: [{ productId: f.bala.id, quantity: 5 }] });
    await request(app)
      .post('/orders')
      .send({ items: [{ productId: f.arroz.id, quantity: 1 }] });

    const res = await request(app).get('/orders');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    // Mais recente primeiro
    expect(res.body[0].items[0]).toMatchObject({
      productName: 'Arroz 5kg',
      quantity: 1,
      unitPriceCents: 2790,
    });
    expect(res.body[1]).toMatchObject({ totalCents: 50, total: '0.50' });
    expect(new Date(res.body[0].createdAt).toString()).not.toBe('Invalid Date');
  });
});

describe('POST /orders - estoque insuficiente (rollback total)', () => {
  it('recusa a compra, informa o produto e mantém banco e estoque intactos', async () => {
    const res = await request(app)
      .post('/orders')
      .send({
        items: [
          { productId: f.arroz.id, quantity: 5 }, // item válido
          { productId: f.feijao.id, quantity: 3 }, // só há 2 em estoque
        ],
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('Feijão 1kg');
    expect(res.body.details).toMatchObject({ productId: f.feijao.id, requested: 3, available: 2 });

    // Nada foi gravado e nenhum estoque foi alterado (nem do item válido).
    expect(await countOrders()).toBe(0);
    expect(await countOrderItems()).toBe(0);
    expect(await stockOf(f.arroz.id)).toBe(10);
    expect(await stockOf(f.feijao.id)).toBe(2);
  });

  it('recusa produto esgotado (estoque 0)', async () => {
    const res = await request(app)
      .post('/orders')
      .send({ items: [{ productId: f.esgotado.id, quantity: 1 }] });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('Chocolate');
    expect(await countOrders()).toBe(0);
    expect(await stockOf(f.esgotado.id)).toBe(0);
  });

  it('em compras concorrentes nunca deixa o estoque negativo (SELECT ... FOR UPDATE)', async () => {
    // Feijão tem 2 unidades; 6 clientes tentam comprar 1 unidade ao mesmo tempo.
    const responses = await Promise.all(
      Array.from({ length: 6 }, () =>
        request(app)
          .post('/orders')
          .send({ items: [{ productId: f.feijao.id, quantity: 1 }] }),
      ),
    );

    const statuses = responses.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(2);
    expect(statuses.filter((s) => s === 409)).toHaveLength(4);
    expect(await stockOf(f.feijao.id)).toBe(0);
    expect(await countOrders()).toBe(2);
  });
});

describe('POST /orders - dados inválidos', () => {
  const expectNothingChanged = async () => {
    expect(await countOrders()).toBe(0);
    expect(await countOrderItems()).toBe(0);
    expect(await stockOf(f.arroz.id)).toBe(10);
  };

  it('rejeita carrinho vazio com 400', async () => {
    const res = await request(app).post('/orders').send({ items: [] });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/carrinho está vazio/i);
    await expectNothingChanged();
  });

  it('rejeita corpo sem "items" com 400', async () => {
    const res = await request(app).post('/orders').send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/items/);
    await expectNothingChanged();
  });

  it('rejeita JSON malformado com 400', async () => {
    const res = await request(app)
      .post('/orders')
      .set('Content-Type', 'application/json')
      .send('{"items": [');

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/JSON inválido/);
  });

  it.each([
    ['zero', 0],
    ['negativa', -2],
  ])('rejeita quantidade %s com 400', async (_label, quantity) => {
    const res = await request(app)
      .post('/orders')
      .send({ items: [{ productId: f.arroz.id, quantity }] });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/quantidade deve ser maior que zero/i);
    await expectNothingChanged();
  });

  it.each([
    ['decimal', 1.5],
    ['string', '2'],
    ['ausente', undefined],
  ])('rejeita quantidade não inteira (%s) com 400', async (_label, quantity) => {
    const res = await request(app)
      .post('/orders')
      .send({ items: [{ productId: f.arroz.id, quantity }] });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/quantity/);
    await expectNothingChanged();
  });

  it('rejeita productId inválido com 400', async () => {
    const res = await request(app)
      .post('/orders')
      .send({ items: [{ productId: 'abc', quantity: 1 }] });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/productId/);
    await expectNothingChanged();
  });

  it('rejeita productId inexistente com 404 sem alterar nada', async () => {
    const res = await request(app)
      .post('/orders')
      .send({
        items: [
          { productId: f.arroz.id, quantity: 1 },
          { productId: 999999, quantity: 1 },
        ],
      });

    expect(res.status).toBe(404);
    expect(res.body.error).toContain('999999');
    expect(res.body.details).toEqual({ missingProductIds: [999999] });
    await expectNothingChanged();
  });
});
