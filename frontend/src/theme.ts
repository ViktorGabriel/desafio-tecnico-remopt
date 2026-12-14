'use client';

import { createTheme } from '@mui/material/styles';

/**
 * Paleta de "mercadinho de bairro":
 * - leaf: verde de folha, cor principal (ações, marca)
 * - ink: texto verde-escuro quase preto
 * - paper: fundo off-white levemente esverdeado
 * - tag: amarelo de etiqueta de preço de gôndola (elemento de destaque)
 */
export const palette = {
  leaf: '#2E6B3F',
  leafDark: '#1F4D2C',
  ink: '#1C2A21',
  muted: '#5B6B60',
  paper: '#F6F7F2',
  line: '#DDE3D8',
  tag: '#F5C842',
  tagInk: '#3A2E00',
  sold: '#A4281F',
};

const fontFamily = '"Figtree Variable", "Figtree", system-ui, -apple-system, "Segoe UI", sans-serif';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: palette.leaf, dark: palette.leafDark, contrastText: '#FFFFFF' },
    secondary: { main: palette.tag, contrastText: palette.tagInk },
    error: { main: palette.sold },
    info: { main: palette.ink },
    success: { main: palette.leaf },
    text: { primary: palette.ink, secondary: palette.muted },
    background: { default: palette.paper, paper: '#FFFFFF' },
    divider: palette.line,
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily,
    h1: { fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em' },
    h2: { fontSize: '1.375rem', fontWeight: 750, letterSpacing: '-0.01em' },
    h3: { fontSize: '1.0625rem', fontWeight: 700 },
    body1: { fontSize: '1rem', lineHeight: 1.5 },
    body2: { fontSize: '0.875rem', lineHeight: 1.45 },
    button: { textTransform: 'none', fontWeight: 650 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { border: `1px solid ${palette.line}` } },
    },
    MuiAppBar: {
      styleOverrides: { root: { border: 'none' } },
    },
    MuiTab: {
      styleOverrides: { root: { textTransform: 'none', fontWeight: 650, fontSize: '0.95rem' } },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': { outline: `3px solid ${palette.tag}`, outlineOffset: 2 },
        },
      },
    },
  },
});
