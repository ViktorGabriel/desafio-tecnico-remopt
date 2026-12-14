'use client';

import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { formatBRL } from '@/lib/money';
import type { Order } from '@/types';

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' });

interface Props {
  orders: Order[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onGoToCatalog: () => void;
}

const numericCell = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } as const;

export function OrderHistory({ orders, loading, error, onRetry, onGoToCatalog }: Props) {
  if (loading && orders.length === 0) {
    return (
      <Stack spacing={2}>
        {[0, 1].map((i) => (
          <Skeleton key={i} variant="rounded" height={160} />
        ))}
      </Stack>
    );
  }

  if (error) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={onRetry}>
            Tentar novamente
          </Button>
        }
      >
        {error}
      </Alert>
    );
  }

  if (orders.length === 0) {
    return (
      <Paper sx={{ p: 5, textAlign: 'center' }}>
        <ReceiptLongOutlinedIcon sx={{ fontSize: 44, color: 'text.secondary' }} />
        <Typography variant="h2" component="p" sx={{ mt: 1 }}>
          Você ainda não fez nenhuma compra
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2.5 }}>
          As compras finalizadas aparecem aqui, com data, itens e valor pago.
        </Typography>
        <Button variant="contained" onClick={onGoToCatalog}>
          Ver produtos
        </Button>
      </Paper>
    );
  }

  return (
    <Stack component="ol" spacing={2} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {orders.map((order) => (
        <Paper component="li" key={order.id} sx={{ overflow: 'hidden' }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={0.5}
            sx={{
              alignItems: { xs: 'flex-start', sm: 'baseline' },
              justifyContent: 'space-between',
              px: 2.5,
              pt: 2,
              pb: 1.5,
            }}
          >
            <Box>
              <Typography variant="h3" component="h3">
                Pedido #{order.id}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <time dateTime={order.createdAt}>{dateTime.format(new Date(order.createdAt))}</time>
              </Typography>
            </Box>
            <Typography sx={{ fontSize: '1.25rem', fontWeight: 800, ...numericCell }}>
              {formatBRL(order.totalCents)}
            </Typography>
          </Stack>
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" aria-label={`Itens do pedido ${order.id}`}>
              <TableHead>
                <TableRow>
                  <TableCell>Produto</TableCell>
                  <TableCell align="right">Qtd.</TableCell>
                  <TableCell align="right">Preço unitário</TableCell>
                  <TableCell align="right">Subtotal</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.id} sx={{ '&:last-child td': { borderBottom: 0 } }}>
                    <TableCell>{item.productName}</TableCell>
                    <TableCell align="right" sx={numericCell}>
                      {item.quantity}
                    </TableCell>
                    <TableCell align="right" sx={numericCell}>
                      {formatBRL(item.unitPriceCents)}
                    </TableCell>
                    <TableCell align="right" sx={numericCell}>
                      {formatBRL(item.subtotalCents)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </Paper>
      ))}
    </Stack>
  );
}
