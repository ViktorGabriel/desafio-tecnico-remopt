import type { CartLine, Order, Product } from '@/types';

const PROXY_PATH = '/api';
const CONFIGURED_API_URL = (process.env.NEXT_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');

const isLoopback = (hostname: string) =>
  hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '[::1]';

/**
 * URL da API vista pelo navegador.
 * - NEXT_PUBLIC_API_URL vazia: usa o proxy /api deste próprio frontend, que repassa
 *   para o backend pela rede interna do Docker.
 * - NEXT_PUBLIC_API_URL aponta para localhost (padrão: http://localhost:3001), mas a
 *   página NÃO foi aberta em localhost (Codespaces, túneis, IP da rede...): o
 *   "localhost" do navegador não é o servidor, então também usamos o proxy /api.
 * - Caso contrário: chamada direta para NEXT_PUBLIC_API_URL.
 */
export const resolveApiUrl = (): string => {
  if (!CONFIGURED_API_URL) return PROXY_PATH;
  if (typeof window !== 'undefined') {
    try {
      const target = new URL(CONFIGURED_API_URL);
      if (isLoopback(target.hostname) && !isLoopback(window.location.hostname)) return PROXY_PATH;
    } catch {
      return PROXY_PATH;
    }
  }
  return CONFIGURED_API_URL;
};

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
    res = await fetch(`${resolveApiUrl()}${path}`, {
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
