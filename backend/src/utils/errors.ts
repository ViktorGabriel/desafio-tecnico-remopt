export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export class ValidationError extends HttpError {
  constructor(message: string, details?: unknown) {
    super(400, message, details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends HttpError {
  constructor(message: string, details?: unknown) {
    super(404, message, details);
    this.name = 'NotFoundError';
  }
}

export class InsufficientStockError extends HttpError {
  constructor(message: string, details?: unknown) {
    super(409, message, details);
    this.name = 'InsufficientStockError';
  }
}
