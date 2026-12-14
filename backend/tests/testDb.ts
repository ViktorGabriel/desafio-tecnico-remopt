/**
 * Nome do banco usado nos testes. Os testes NUNCA rodam no banco principal:
 * usamos sempre um banco separado com sufixo "_test", criado automaticamente.
 */
export const resolveTestDbName = (): string => {
  const name = process.env.DB_NAME_TEST ?? `${process.env.DB_NAME ?? 'mercado'}_test`;
  if (!name.endsWith('_test')) {
    throw new Error(`Por segurança, o banco de testes deve terminar com "_test" (recebido: ${name}).`);
  }
  return name;
};
