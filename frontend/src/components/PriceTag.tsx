import Box from '@mui/material/Box';
import { formatBRL } from '@/lib/money';
import { palette } from '@/theme';

/** Etiqueta de preço no estilo de gôndola de supermercado. */
export function PriceTag({ cents, muted = false }: { cents: number; muted?: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        px: 1.25,
        py: 0.5,
        bgcolor: muted ? '#ECEEE8' : palette.tag,
        color: muted ? palette.muted : palette.tagInk,
        fontWeight: 800,
        fontSize: '1.125rem',
        fontVariantNumeric: 'tabular-nums',
        lineHeight: 1.2,
        borderRadius: '4px 4px 4px 12px',
        borderBottom: `3px solid ${muted ? '#D6DAD0' : '#D9A920'}`,
        whiteSpace: 'nowrap',
      }}
    >
      {formatBRL(cents)}
    </Box>
  );
}
