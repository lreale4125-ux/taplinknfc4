const express = require('express');
const router = express.Router();
const redirectController = require('../controllers/redirectController');

router.get('/r/:linkId', redirectController.handleLinkRedirect.bind(redirectController));
router.get('/k/:identifier', redirectController.handleKeychainRedirect.bind(redirectController));

module.exports = router;
