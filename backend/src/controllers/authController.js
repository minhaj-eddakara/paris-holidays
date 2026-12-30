const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/errors');
const { loginSchema } = require('../validators/schemas');

const COOKIE_NAME = 'paris_admin_token';

function signToken(admin) {
  return jwt.sign(
    { sub: admin.id, role: admin.role, email: admin.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: env.isProduction ? 'strict' : 'lax',
    secure: env.isProduction,
    maxAge: 12 * 60 * 60 * 1000,
    path: '/',
  };
}

async function login(req, res, next) {
  try {
    const data = loginSchema.parse(req.body);
    const email = data.email.toLowerCase();

    const admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin || !admin.isActive) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const match = await bcrypt.compare(data.password, admin.passwordHash);
    if (!match) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    await prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signToken(admin);
    res.cookie(COOKIE_NAME, token, getCookieOptions());

    return res.json({
      success: true,
      message: 'Signed in successfully.',
      data: {
        token,
        admin: {
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          lastLoginAt: new Date(),
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
  return res.json({
    success: true,
    message: 'Signed out successfully.',
  });
}

async function getProfile(req, res, next) {
  try {
    const admin = await prisma.admin.findUnique({
      where: { id: req.admin.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    return res.json({
      success: true,
      data: { admin },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  login,
  logout,
  getProfile,
};
