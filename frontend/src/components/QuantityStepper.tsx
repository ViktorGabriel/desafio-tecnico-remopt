'use client';

import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import Stack from '@mui/material/Stack';
import { palette } from '@/theme';

interface Props {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  disabled?: boolean;
}

export function QuantityStepper({ value, min = 1, max, onChange, label, disabled = false }: Props) {
  const clamp = (n: number) => Math.max(min, Math.min(max, n));

  return (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        border: `1px solid ${palette.line}`,
        borderRadius: 2,
        bgcolor: '#fff',
        width: 'fit-content',
      }}
    >
      <IconButton
        size="small"
        aria-label={`Diminuir quantidade de ${label}`}
        onClick={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= min}
      >
        <RemoveIcon fontSize="small" />
      </IconButton>
      <InputBase
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const parsed = Number.parseInt(e.target.value.replace(/\D/g, ''), 10);
          if (!Number.isNaN(parsed)) onChange(clamp(parsed));
        }}
        inputProps={{
          inputMode: 'numeric',
          'aria-label': `Quantidade de ${label}`,
          style: {
            textAlign: 'center',
            width: '2.5rem',
            fontVariantNumeric: 'tabular-nums',
            fontWeight: 650,
          },
        }}
      />
      <IconButton
        size="small"
        aria-label={`Aumentar quantidade de ${label}`}
        onClick={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= max}
      >
        <AddIcon fontSize="small" />
      </IconButton>
    </Stack>
  );
}
