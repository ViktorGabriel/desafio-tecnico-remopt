'use client';

import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import StorefrontIcon from '@mui/icons-material/Storefront';
import Alert, { AlertColor } from '@mui/material/Alert';
import AppBar from '@mui/material/AppBar';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CartPanel } from '@/components/CartPanel';
import { OrderHistory } from '@/components/OrderHistory';
import { ProductCatalog } from '@/components/ProductCatalog';
import { useCart } from '@/hooks/useCart';
import { api, ApiError } from '@/lib/api';
import { formatBRL } from '@/lib/money';
import { palette } from '@/theme';
import type { Order, Product } from '@/types';

type View = 'catalog' | 'orders';
interface Notice {
  severity: AlertColor;
  message: string;
}

const errorMessage = (error: unknown) =>
  error instanceof ApiError || error instanceof Error ? error.message : 'Erro inesperado.';

export default function StorePage() {
  const [view, setView] = useState<View>('catalog');

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const cartRef = useRef<HTMLDivElement>(null);

  const cart = useCart(products);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      setProducts(await api.getProducts());
      setProductsError(null);
    } catch (error) {
      setProductsError(errorMessage(error));
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      setOrders(await api.getOrders());
      setOrdersError(null);
    } catch (error) {
      setOrdersError(errorMessage(error));
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
    void loadOrders();
  }, [loadProducts, loadOrders]);

  const handleAdd = (productId: number, quantity: number) => {
    const product = products.find((p) => p.id === productId);
    const added = cart.add(productId, quantity);
    if (!product) return;
    if (added === 0) {
      setNotice({ severity: 'warning', message: `Não há mais estoque disponível de ${product.name}.` });
    } else if (added < quantity) {
      setNotice({
        severity: 'warning',
        message: `Só havia mais ${added} unidade(s) de ${product.name} em estoque. Adicionamos ${added}.`,
      });
    } else {
      setNotice({ severity: 'info', message: `${quantity}× ${product.name} adicionado ao carrinho.` });
    }
  };

  const handleCheckout = async () => {
    if (cart.lines.length === 0) return;
    setSubmitting(true);
    try {
      const order = await api.createOrder(cart.lines);
      cart.clear();
      setNotice({
        severity: 'success',
        message: `Compra finalizada! Pedido #${order.id} no valor de ${formatBRL(order.totalCents)}.`,
      });
      await Promise.all([loadProducts(), loadOrders()]);
    } catch (error) {
      setNotice({
        severity: 'error',
        message: `Não foi possível finalizar a compra: ${errorMessage(error)}`,
      });
      // O estoque pode ter mudado (ex.: outra compra simultânea): recarrega para exibir o valor atual.
      await loadProducts();
    } finally {
      setSubmitting(false);
    }
  };

  const showCart = () => {
    setView('catalog');
    requestAnimationFrame(() => cartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AppBar position="sticky" color="primary">
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: 2 }}>
            <StorefrontIcon sx={{ color: palette.tag }} />
            <Typography variant="h6" component="p" sx={{ fontWeight: 800, flexGrow: 1 }}>
              Mercadinho
            </Typography>
            <IconButton
              color="inherit"
              aria-label={`Abrir carrinho com ${cart.totalUnits} itens`}
              onClick={showCart}
            >
              <Badge badgeContent={cart.totalUnits} color="secondary" max={99}>
                <ShoppingCartOutlinedIcon />
              </Badge>
            </IconButton>
          </Toolbar>
          <Tabs
            value={view}
            onChange={(_e, value: View) => setView(value)}
            textColor="inherit"
            slotProps={{ indicator: { sx: { bgcolor: palette.tag, height: 3 } } }}
            aria-label="Seções da loja"
          >
            <Tab value="catalog" label="Catálogo" />
            <Tab value="orders" label={`Minhas compras${orders.length ? ` (${orders.length})` : ''}`} />
          </Tabs>
        </Container>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 } }}>
        {view === 'catalog' ? (
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ alignItems: 'flex-start' }}>
            <Box sx={{ flex: 1, minWidth: 0, width: '100%' }}>
              <ProductCatalog
                products={products}
                loading={productsLoading}
                error={productsError}
                quantityInCart={cart.quantityOf}
                onAdd={handleAdd}
                onRetry={loadProducts}
              />
            </Box>
            <Box
              ref={cartRef}
              sx={{
                width: { xs: '100%', md: 360 },
                flexShrink: 0,
                position: { md: 'sticky' },
                top: { md: 128 },
                scrollMarginTop: 128,
              }}
            >
              <CartPanel
                items={cart.items}
                totalCents={cart.totalCents}
                totalUnits={cart.totalUnits}
                submitting={submitting}
                onChangeQuantity={cart.setQuantity}
                onRemove={cart.remove}
                onCheckout={handleCheckout}
              />
            </Box>
          </Stack>
        ) : (
          <Box component="section" aria-labelledby="orders-title" sx={{ maxWidth: 820 }}>
            <Typography id="orders-title" variant="h1" component="h1" sx={{ mb: 2 }}>
              Minhas compras
            </Typography>
            <OrderHistory
              orders={orders}
              loading={ordersLoading}
              error={ordersError}
              onRetry={loadOrders}
              onGoToCatalog={() => setView('catalog')}
            />
          </Box>
        )}
      </Container>

      <Snackbar
        open={notice !== null}
        autoHideDuration={notice?.severity === 'error' ? 8000 : 4000}
        onClose={(_e, reason) => reason !== 'clickaway' && setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {notice ? (
          <Alert
            severity={notice.severity}
            variant="filled"
            onClose={() => setNotice(null)}
            sx={{ width: '100%' }}
          >
            {notice.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
}
