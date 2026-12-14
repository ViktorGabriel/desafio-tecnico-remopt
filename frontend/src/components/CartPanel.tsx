'use client';

import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import ShoppingBasketOutlinedIcon from '@mui/icons-material/ShoppingBasketOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { QuantityStepper } from './QuantityStepper';
import type { CartItemView } from '@/hooks/useCart';
import { formatBRL } from '@/lib/money';

interface Props {
  items: CartItemView[];
  totalCents: number;
  totalUnits: number;
  submitting: boolean;
  onChangeQuantity: (productId: number, quantity: number) => void;
  onRemove: (productId: number) => void;
  onCheckout: () => void;
}

export function CartPanel({
  items,
  totalCents,
  totalUnits,
  submitting,
  onChangeQuantity,
  onRemove,
  onCheckout,
}: Props) {
  return (
    <Paper component="section" aria-labelledby="cart-title" sx={{ overflow: 'hidden' }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'baseline', justifyContent: 'space-between', px: 2.5, pt: 2.5, pb: 1.5 }}
      >
        <Typography id="cart-title" variant="h2" component="h2">
          Seu carrinho
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {totalUnits} {totalUnits === 1 ? 'item' : 'itens'}
        </Typography>
      </Stack>
      <Divider />

      {items.length === 0 ? (
        <Stack spacing={1} sx={{ alignItems: 'center', px: 3, py: 5, textAlign: 'center' }}>
          <ShoppingBasketOutlinedIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
          <Typography variant="body1">Seu carrinho está vazio.</Typography>
          <Typography variant="body2" color="text.secondary">
            Escolha a quantidade de um produto e toque em Adicionar.
          </Typography>
        </Stack>
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {items.map(({ product, quantity, subtotalCents }, index) => (
            <Box component="li" key={product.id}>
              {index > 0 && <Divider />}
              <Box sx={{ px: 2.5, py: 2 }}>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body1" sx={{ fontWeight: 650 }}>
                      {product.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {formatBRL(product.priceCents)} cada
                    </Typography>
                  </Box>
                  <Tooltip title="Remover do carrinho">
                    <IconButton
                      size="small"
                      aria-label={`Remover ${product.name} do carrinho`}
                      onClick={() => onRemove(product.id)}
                      disabled={submitting}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>
                <Stack
                  direction="row"
                  sx={{ alignItems: 'center', justifyContent: 'space-between', mt: 1.25 }}
                >
                  <Box>
                    <QuantityStepper
                      value={quantity}
                      max={product.stock}
                      onChange={(q) => onChangeQuantity(product.id, q)}
                      label={product.name}
                      disabled={submitting}
                    />
                    {quantity >= product.stock && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                        Máximo em estoque: {product.stock}
                      </Typography>
                    )}
                  </Box>
                  <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {formatBRL(subtotalCents)}
                  </Typography>
                </Stack>
              </Box>
            </Box>
          ))}
        </Box>
      )}

      <Divider />
      <Box sx={{ px: 2.5, py: 2.5, bgcolor: 'background.default' }}>
        <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h3" component="p">
            Total
          </Typography>
          <Typography
            component="p"
            sx={{ fontSize: '1.5rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}
            aria-live="polite"
          >
            {formatBRL(totalCents)}
          </Typography>
        </Stack>
        <Button
          fullWidth
          size="large"
          variant="contained"
          onClick={onCheckout}
          disabled={items.length === 0 || submitting}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
        >
          {submitting ? 'Finalizando compra...' : 'Finalizar compra'}
        </Button>
      </Box>
    </Paper>
  );
}
