'use client';

import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { PriceTag } from './PriceTag';
import { QuantityStepper } from './QuantityStepper';
import type { Product } from '@/types';

interface Props {
  product: Product;
  inCart: number;
  onAdd: (productId: number, quantity: number) => void;
}

export function ProductRow({ product, inCart, onAdd }: Props) {
  const soldOut = product.stock === 0;
  const remaining = Math.max(0, product.stock - inCart);
  const [quantity, setQuantity] = useState(1);

  // Mantém a quantidade escolhida dentro do que ainda pode ser adicionado.
  useEffect(() => {
    setQuantity((q) => Math.max(1, Math.min(q, remaining || 1)));
  }, [remaining]);

  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr auto', sm: '1fr auto auto' },
        gridTemplateAreas: {
          xs: '"info price" "actions actions"',
          sm: '"info price actions"',
        },
        alignItems: 'center',
        columnGap: 3,
        rowGap: 1.5,
        px: { xs: 2, sm: 2.5 },
        py: 2,
        opacity: soldOut ? 0.72 : 1,
      }}
    >
      <Box sx={{ gridArea: 'info', minWidth: 0 }}>
        <Typography variant="h3" component="h3">
          {product.name}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.5 }}>
          {soldOut ? (
            <Chip label="Esgotado" color="error" size="small" sx={{ fontWeight: 700 }} />
          ) : (
            <Typography variant="body2" color="text.secondary">
              {product.stock} {product.stock === 1 ? 'disponível' : 'disponíveis'}
              {inCart > 0 && `, ${inCart} no seu carrinho`}
            </Typography>
          )}
        </Stack>
      </Box>

      <Box sx={{ gridArea: 'price', justifySelf: 'end' }}>
        <PriceTag cents={product.priceCents} muted={soldOut} />
      </Box>

      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: 'center', gridArea: 'actions', justifySelf: { xs: 'stretch', sm: 'end' } }}
      >
        <QuantityStepper
          value={quantity}
          max={Math.max(1, remaining)}
          onChange={setQuantity}
          label={product.name}
          disabled={soldOut || remaining === 0}
        />
        <Button
          variant="contained"
          startIcon={<AddShoppingCartIcon />}
          disabled={soldOut || remaining === 0}
          onClick={() => {
            onAdd(product.id, quantity);
            setQuantity(1);
          }}
          sx={{ flexGrow: { xs: 1, sm: 0 }, minWidth: 132 }}
        >
          {soldOut ? 'Esgotado' : remaining === 0 ? 'Limite atingido' : 'Adicionar'}
        </Button>
      </Stack>
    </Box>
  );
}
