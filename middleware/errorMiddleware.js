const DB_CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'PROTOCOL_CONNECTION_LOST',
  'ETIMEDOUT',
]);

/**
 * Custom operational error with an HTTP status code.
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

/**
 * Handle unmatched API routes with a standardized 404 JSON payload.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Global Express error-handling middleware.
 * Ensures sensitive database details or credentials are never exposed to clients.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload in request body',
    });
  }

  // MySQL unique constraint violation (race condition fallback)
  if (err.code === 'ER_DUP_ENTRY') {
    const duplicateField = err.message && err.message.includes('email')
      ? 'Email address already exists'
      : 'Student ID or email already exists';

    return res.status(409).json({
      success: false,
      message: duplicateField,
    });
  }

  // MySQL connection or configuration errors
  if (DB_CONNECTION_ERROR_CODES.has(err.code)) {
    console.error(`[Database Error] Code: ${err.code}`);
    return res.status(500).json({
      success: false,
      message: 'Database service is currently unavailable',
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : 'Internal server error';

  if (statusCode >= 500) {
    console.error('[Server Error]', err.message);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
