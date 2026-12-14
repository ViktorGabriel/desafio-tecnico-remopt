import { Order, OrderItem, Product, sequelize } from '../models';
import { centsToDecimalString } from '../utils/money';
import { InsufficientStockError, NotFoundError, ValidationError } from '../utils/errors';

export interface CheckoutItemInput {
  productId: number;
  quantity: number;
}

export interface OrderItemDTO {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  unitPrice: string;
  subtotalCents: number;
  subtotal: string;
}

export interface OrderDTO {
  id: number;
  createdAt: string;
  totalCents: number;
  total: string;
  items: OrderItemDTO[];
}

const isPositiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0;

/**
 * Valida o payload { items: [{ productId, quantity }] }.
 * Qualquer outro campo (ex.: preço) é ignorado: o preço vem SEMPRE do banco.
 * Itens com o mesmo productId são agrupados somando as quantidades.
 */
export const parseCheckoutPayload = (body: unknown): CheckoutItemInput[] => {
  if (typeof body !== 'object' || body === null || !('items' in body)) {
    throw new ValidationError('O corpo da requisição deve conter o campo "items".');
  }

  const { items } = body as { items: unknown };

  if (!Array.isArray(items)) {
    throw new ValidationError('O campo "items" deve ser uma lista.');
  }
  if (items.length === 0) {
    throw new ValidationError('O carrinho está vazio. Adicione ao menos um produto.');
  }

  const grouped = new Map<number, number>();

  items.forEach((raw: unknown, index: number) => {
    if (typeof raw !== 'object' || raw === null) {
      throw new ValidationError(`Item na posição ${index} é inválido.`);
    }
    const { productId, quantity } = raw as { productId?: unknown; quantity?: unknown };

    if (!isPositiveInteger(productId)) {
      throw new ValidationError(`Item na posição ${index}: "productId" deve ser um número inteiro positivo.`);
    }
    if (typeof quantity !== 'number' || !Number.isInteger(quantity)) {
      throw new ValidationError(`Item na posição ${index}: "quantity" deve ser um número inteiro.`);
    }
    if (quantity <= 0) {
      throw new ValidationError(
        `Item na posição ${index}: a quantidade deve ser maior que zero (recebido: ${quantity}).`,
      );
    }

    grouped.set(productId, (grouped.get(productId) ?? 0) + quantity);
  });

  return [...grouped.entries()].map(([productId, quantity]) => ({ productId, quantity }));
};

const toOrderDTO = (order: Order): OrderDTO => ({
  id: order.id,
  createdAt: order.createdAt.toISOString(),
  totalCents: order.totalCents,
  total: centsToDecimalString(order.totalCents),
  items: (order.items ?? []).map((item) => {
    const subtotalCents = item.unitPriceCents * item.quantity;
    return {
      id: item.id,
      productId: item.productId,
      productName: item.product?.name ?? 'Produto removido',
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      unitPrice: centsToDecimalString(item.unitPriceCents),
      subtotalCents,
      subtotal: centsToDecimalString(subtotalCents),
    };
  }),
});

const orderInclude = [
  {
    model: OrderItem,
    as: 'items',
    include: [{ model: Product, as: 'product', attributes: ['id', 'name'] }],
  },
];

/**
 * Finaliza uma compra de forma atômica ("tudo ou nada").
 *
 * 1. Abre uma transação.
 * 2. Faz SELECT ... FOR UPDATE nos produtos envolvidos (ordenados por id para
 *    evitar deadlock entre compras concorrentes). Outras transações que tentem
 *    comprar os mesmos produtos ficam bloqueadas até este commit/rollback.
 * 3. Valida existência e estoque de TODOS os itens antes de gravar qualquer coisa.
 * 4. Calcula o total em centavos inteiros com o preço do banco.
 * 5. Cria o pedido, os itens e decrementa o estoque.
 * Qualquer erro lançado dentro do callback provoca rollback automático.
 */
export const createOrder = async (items: CheckoutItemInput[]): Promise<OrderDTO> => {
  const orderId = await sequelize.transaction(async (t) => {
    const productIds = items.map((i) => i.productId).sort((a, b) => a - b);

    const products = await Product.findAll({
      where: { id: productIds },
      order: [['id', 'ASC']],
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    const productsById = new Map(products.map((p) => [p.id, p]));

    const missing = productIds.filter((id) => !productsById.has(id));
    if (missing.length > 0) {
      throw new NotFoundError(
        missing.length === 1
          ? `Produto com id ${missing[0]} não encontrado.`
          : `Produtos não encontrados: ${missing.join(', ')}.`,
        { missingProductIds: missing },
      );
    }

    for (const item of items) {
      const product = productsById.get(item.productId)!;
      if (product.stock < item.quantity) {
        throw new InsufficientStockError(
          `Estoque insuficiente para o produto "${product.name}": solicitado ${item.quantity}, disponível ${product.stock}.`,
          {
            productId: product.id,
            productName: product.name,
            requested: item.quantity,
            available: product.stock,
          },
        );
      }
    }

    const totalCents = items.reduce((sum, item) => {
      const product = productsById.get(item.productId)!;
      return sum + product.priceCents * item.quantity;
    }, 0);

    const order = await Order.create({ totalCents }, { transaction: t });

    await OrderItem.bulkCreate(
      items.map((item) => ({
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPriceCents: productsById.get(item.productId)!.priceCents,
      })),
      { transaction: t },
    );

    for (const item of items) {
      await Product.decrement('stock', {
        by: item.quantity,
        where: { id: item.productId },
        transaction: t,
      });
    }

    return order.id;
  });

  const created = await Order.findByPk(orderId, { include: orderInclude });
  return toOrderDTO(created!);
};

export const listOrders = async (): Promise<OrderDTO[]> => {
  const orders = await Order.findAll({
    include: orderInclude,
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
      [{ model: OrderItem, as: 'items' }, 'id', 'ASC'],
    ],
  });
  return orders.map(toOrderDTO);
};
