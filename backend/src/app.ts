import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { ordersRouter } from './routes/orders';
import { productsRouter } from './routes/products';

export const createApp = () => {
  const app = express();

  app.use(cors({ origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',') }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/products', productsRouter);
  app.use('/orders', ordersRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
