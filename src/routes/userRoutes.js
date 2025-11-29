const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateToken, requireWallet, requireAnalytics, requirePos } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { paymentSchema } = require('../validators/userValidators');

router.use(authenticateToken);

router.get('/wallet', requireWallet, userController.getWallet.bind(userController));
router.get('/links', requireAnalytics, userController.getLinks.bind(userController));
router.get('/analytics/:linkId', requireAnalytics, userController.getAnalytics.bind(userController));
router.get('/heatmap/:linkId', requireAnalytics, userController.getHeatmap.bind(userController));
router.get('/geostats/:linkId', requireAnalytics, userController.getGeostats.bind(userController));
router.post('/transactions/payment', requirePos, validate(paymentSchema), userController.processPayment.bind(userController));

module.exports = router;
