const express = require('express');
const { login, logout, getProfile } = require('../controllers/authController');
const { requireAdmin } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', requireAdmin, getProfile);

module.exports = router;
