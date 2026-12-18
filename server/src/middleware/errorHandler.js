import multer from 'multer';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message
      }))
    });
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: `File size exceeds maximum limit (${process.env.MAX_FILE_SIZE_MB || 10} MB)` });
    }
    return res.status(400).json({ error: err.message });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {})
    });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'A record with this unique value already exists' });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Requested record was not found' });
  }

  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
}
