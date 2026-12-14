import { Router } from 'express';
import { listProducts } from '../services/productService';

export const productsRouter = Router();

productsRouter.get('/', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const products = await listProducts(search);
  res.json(products);
});
