import { ErrorRequestHandler, RequestHandler } from 'express';
import { HttpError } from '../utils/errors';

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: `Rota ${req.method} ${req.path} não encontrada.` });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
    return;
  }

  // JSON malformado enviado pelo cliente (lançado pelo express.json()).
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'JSON inválido no corpo da requisição.' });
    return;
  }

  console.error('[erro não tratado]', err);
  res.status(500).json({ error: 'Erro interno do servidor.' });
};
