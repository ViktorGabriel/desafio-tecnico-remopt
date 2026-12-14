'use client';

import { useCallback, useMemo, useState } from 'react';
import type { CartLine, Product } from '@/types';

export interface CartItemView {
  product: Product;
  quantity: number;
  subtotalCents: number;
}

/**
 * Estado do carrinho (somente no frontend). Guarda apenas productId e quantidade;
 * nome, preço e estoque vêm sempre da lista de produtos mais recente.
 * Toda soma é feita em centavos inteiros.
 */
export function useCart(products: Product[]) {
  const [lines, setLines] = useState<CartLine[]>([]);

  const productsById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const quantityOf = useCallback(
    (productId: number) => lines.find((l) => l.productId === productId)?.quantity ?? 0,
    [lines],
  );

  /** Adiciona respeitando o estoque. Retorna quantas unidades foram de fato adicionadas. */
  const add = useCallback(
    (productId: number, quantity: number): number => {
      const product = productsById.get(productId);
      if (!product || quantity <= 0) return 0;
      const current = lines.find((l) => l.productId === productId)?.quantity ?? 0;
      const allowed = Math.max(0, Math.min(quantity, product.stock - current));
      if (allowed === 0) return 0;
      setLines((prev) =>
        prev.some((l) => l.productId === productId)
          ? prev.map((l) => (l.productId === productId ? { ...l, quantity: l.quantity + allowed } : l))
          : [...prev, { productId, quantity: allowed }],
      );
      return allowed;
    },
    [lines, productsById],
  );

  /** Altera a quantidade, limitada entre 1 e o estoque disponível. */
  const setQuantity = useCallback(
    (productId: number, quantity: number) => {
      const product = productsById.get(productId);
      if (!product) return;
      const clamped = Math.max(1, Math.min(Math.trunc(quantity), product.stock));
      setLines((prev) => prev.map((l) => (l.productId === productId ? { ...l, quantity: clamped } : l)));
    },
    [productsById],
  );

  const remove = useCallback((productId: number) => {
    setLines((prev) => prev.filter((l) => l.productId !== productId));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const items: CartItemView[] = useMemo(
    () =>
      lines.flatMap((line) => {
        const product = productsById.get(line.productId);
        if (!product) return [];
        return [{ product, quantity: line.quantity, subtotalCents: product.priceCents * line.quantity }];
      }),
    [lines, productsById],
  );

  const totalCents = items.reduce((sum, item) => sum + item.subtotalCents, 0);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);

  return { lines, items, totalCents, totalUnits, quantityOf, add, setQuantity, remove, clear };
}
