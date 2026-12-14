'use client';

import SearchIcon from '@mui/icons-material/Search';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Fragment, useMemo, useState } from 'react';
import { ProductRow } from './ProductRow';
import type { Product } from '@/types';

interface Props {
  products: Product[];
  loading: boolean;
  error: string | null;
  quantityInCart: (productId: number) => number;
  onAdd: (productId: number, quantity: number) => void;
  onRetry: () => void;
}

/** Normaliza para busca sem acentos e sem diferenciar maiúsculas. */
const normalize = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function ProductCatalog({ products, loading, error, quantityInCart, onAdd, onRetry }: Props) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = normalize(search);
    const visible = term ? products.filter((p) => normalize(p.name).includes(term)) : products;
    return [...visible].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [products, search]);

  return (
    <Box component="section" aria-labelledby="catalog-title">
      <Typography id="catalog-title" variant="h1" component="h1" sx={{ mb: 2 }}>
        Produtos
      </Typography>

      <TextField
        fullWidth
        type="search"
        placeholder="Buscar pelo nome, ex.: arroz"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        slotProps={{
          htmlInput: { 'aria-label': 'Buscar produtos pelo nome' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          },
        }}
        sx={{ mb: 2, '& .MuiOutlinedInput-root': { bgcolor: '#fff' } }}
      />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={onRetry}>
              Tentar novamente
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {!(error && products.length === 0) && (
        <Paper>
          {loading && products.length === 0 ? (
            <Box sx={{ p: 2.5 }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton key={i} height={56} />
              ))}
            </Box>
          ) : filtered.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography>
                {search ? `Nenhum produto encontrado para "${search}".` : 'Nenhum produto cadastrado.'}
              </Typography>
              {search && (
                <Button sx={{ mt: 1 }} onClick={() => setSearch('')}>
                  Limpar busca
                </Button>
              )}
            </Box>
          ) : (
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {filtered.map((product, index) => (
                <Fragment key={product.id}>
                  {index > 0 && <Divider component="li" aria-hidden />}
                  <ProductRow product={product} inCart={quantityInCart(product.id)} onAdd={onAdd} />
                </Fragment>
              ))}
            </Box>
          )}
        </Paper>
      )}
    </Box>
  );
}
