/**
 * Converte centavos (inteiro) para a representação decimal em string,
 * sem usar aritmética de ponto flutuante. Ex.: 1999 -> "19.99", 30 -> "0.30".
 */
export const centsToDecimalString = (cents: number): string => {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const reais = Math.trunc(abs / 100);
  const centavos = abs % 100;
  return `${sign}${reais}.${centavos.toString().padStart(2, '0')}`;
};
