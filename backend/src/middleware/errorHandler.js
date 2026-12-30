const { Prisma } = require('@prisma/client');
const { ZodError } = require('zod');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Please check the submitted information and fix any validation errors.',
      errors: err.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      })),
    });
  }

  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      code: 'FILE_TOO_LARGE',
      message: 'Uploaded image exceeds the maximum allowed file size (5 MB).',
    });
  }

  if (err instanceof Prisma.PrismaClientInitializationError || err?.name === 'PrismaClientInitializationError') {
    return res.status(503).json({
      success: false,
      code: 'DATABASE_UNAVAILABLE',
      message: 'Database server is not running or unreachable. Please start MySQL and try again.',
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_RECORD',
        message: 'A record with this unique value already exists.',
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'Requested record was not found.',
      });
    }
    if (err.code === 'P1001' || err.code === 'P1002' || err.code === 'P2021') {
      return res.status(503).json({
        success: false,
        code: 'DATABASE_NOT_READY',
        message: 'Database tables are not ready yet. Please run database migrations and seed.',
      });
    }
  }

  if (err && err.isOperational) {
    return res.status(err.statusCode || 500).json({
      success: false,
      code: err.code || 'APP_ERROR',
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  console.error('[PARIS HOLIDAYS ERROR]', err);
  return res.status(500).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected server error occurred. Please check server logs and try again.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
