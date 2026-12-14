const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * Formata centavos (inteiro) em BRL. A divisão por 100 acontece apenas
 * na exibição; todas as somas são feitas em centavos inteiros.
 */
export const formatBRL = (cents: number): string => brl.format(cents / 100);
