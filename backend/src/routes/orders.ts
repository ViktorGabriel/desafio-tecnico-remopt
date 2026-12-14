import { Router } from 'express';
import { createOrder, listOrders, parseCheckoutPayload } from '../services/orderService';

export const ordersRouter = Router();

ordersRouter.get('/', async (_req, res) => {
  const orders = await listOrders();
  res.json(orders);
});

ordersRouter.post('/', async (req, res) => {
  const items = parseCheckoutPayload(req.body);
  const order = await createOrder(items);
  res.status(201).json(order);
});
