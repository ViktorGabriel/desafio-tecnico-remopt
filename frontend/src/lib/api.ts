import type { CartLine, Order, Product } from '@/types';

/**
 * URL da API vista pelo navegador.
 * - NEXT_PUBLIC_API_URL definida (padrão: http://localhost:3001): chamada direta.
 * - Vazia: usa o proxy /api deste próprio frontend, que repassa para o backend
 *   pela rede interna do Docker. Funciona atrás de portas encaminhadas
 *   (Codespaces, túneis, etc.) sem precisar expor a porta 3001.
 */
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '') || '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('Não foi possível conectar à API. Verifique se o backend está rodando.', 0);
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      body && typeof body.error === 'string' ? body.error : `Erro inesperado da API (HTTP ${res.status}).`;
    throw new ApiError(message, res.status);
  }
  return body as T;
}

export const api = {
  getProducts: () => request<Product[]>('/products'),
  getOrders: () => request<Order[]>('/orders'),
  /** Envia somente productId e quantity: o preço é sempre calculado no backend. */
  createOrder: (items: CartLine[]) =>
    request<Order>('/orders', { method: 'POST', body: JSON.stringify({ items }) }),
};
