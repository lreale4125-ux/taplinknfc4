const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { adminLimiter } = require('../middleware/rateLimiter');
const {
  createUserSchema,
  createLinkSchema,
  createCompanySchema,
  createSelectorSchema,
  updateSelectorSchema,
  createKeychainQrSchema,
  adjustBalanceSchema,
  updateUserSchema,
  updateLinkSchema
} = require('../validators/adminValidators');

// Tutte le route admin richiedono autenticazione e ruolo admin
// Rate limiting specifico per admin
router.use(authenticateToken, requireAdmin, adminLimiter);

router.get('/stats', adminController.getStats.bind(adminController));
router.get('/users', adminController.getUsers.bind(adminController));
router.post('/users', validate(createUserSchema), adminController.createUser.bind(adminController));
router.delete('/users/:id', adminController.deleteUser.bind(adminController));

router.get('/companies', adminController.getCompanies.bind(adminController));
router.post('/companies', validate(createCompanySchema), adminController.createCompany.bind(adminController));

router.get('/links', adminController.getLinks.bind(adminController));
router.get('/links-with-qr', adminController.getLinksWithQr.bind(adminController));
router.post('/links', validate(createLinkSchema), adminController.createLink.bind(adminController));

router.get('/selectors', adminController.getSelectors.bind(adminController));
router.post('/selectors', validate(createSelectorSchema), adminController.createSelector.bind(adminController));
router.put('/selectors/:id', validate(updateSelectorSchema), adminController.updateSelector.bind(adminController));
router.delete('/selectors/:id', adminController.deleteSelector.bind(adminController));

router.post('/create-keychain-qr', validate(createKeychainQrSchema), adminController.createKeychainQr.bind(adminController));
router.post('/generate-qr/:keychainId', adminController.generateQrCode.bind(adminController));
router.post('/adjust-balance', validate(adjustBalanceSchema), adminController.adjustBalance.bind(adminController));

// Update routes
router.put('/users/:id', validate(updateUserSchema), adminController.updateUser.bind(adminController));
router.put('/links/:id', validate(updateLinkSchema), adminController.updateLink.bind(adminController));

// Analytics routes
router.get('/analytics/summary/:linkId', adminController.getAnalyticsSummary.bind(adminController));
router.get('/analytics/detail/:linkId', adminController.getAnalyticsDetail.bind(adminController));

// Reset test data
router.post('/reset-test-data', adminController.resetTestData.bind(adminController));

module.exports = router;
