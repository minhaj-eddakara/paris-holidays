const jwt = require('jsonwebtoken');
const env = require('../config/env');
const prisma = require('../config/db');
const AppError = require('../utils/errors');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.paris_admin_token) {
    return req.cookies.paris_admin_token;
  }
  return null;
}

async function requireAdmin(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError('Authentication required. Please sign in as owner.', 401, 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new AppError('Invalid or expired session. Please sign in again.', 401, 'INVALID_TOKEN');
    }

    const admin = await prisma.admin.findUnique({
      where: { id: Number(decoded.sub) },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    if (!admin || !admin.isActive) {
      throw new AppError('Admin account is inactive or no longer exists.', 401, 'UNAUTHORIZED');
    }

    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  requireAdmin,
  extractToken,
};
