import { ZodError } from 'zod';

/**
 * Central error handler — must be registered last with app.use().
 * Handles Zod validation errors, Prisma known errors, and generic errors.
 */
export function errorHandler(err, req, res, _next) {
  // Zod validation failure → 422 with field-level messages
  if (err instanceof ZodError) {
    return res.status(422).json({
      error: 'Validation failed',
      fields: err.flatten().fieldErrors,
    });
  }

  // Prisma unique-constraint violation → 409
  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'A record with this value already exists.' });
  }

  // Prisma record not found → 404
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Record not found.' });
  }

  const status = err.status ?? err.statusCode ?? 500;
  const message =
    process.env.NODE_ENV === 'production' && status === 500
      ? 'Internal server error'
      : (err.message ?? 'Internal server error');

  if (status === 500) {
    console.error('[error]', err);
  }

  res.status(status).json({ error: message });
}
