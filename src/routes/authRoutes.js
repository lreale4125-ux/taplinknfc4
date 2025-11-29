const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authLimiter } = require('../middleware/rateLimiter');
const { validate } = require('../middleware/validation');
const { loginSchema, registerSchema } = require('../validators/authValidators');

router.post('/login', authLimiter, validate(loginSchema), authController.login.bind(authController));
router.post('/register', authLimiter, validate(registerSchema), authController.register.bind(authController));
router.get('/verify', authController.verifyToken.bind(authController));
router.get('/google', authController.googleAuth.bind(authController));
router.get('/google/callback', authController.googleAuthCallback.bind(authController));

module.exports = router;
