const express = require('express');
const router = express.Router();
const n8nController = require('../controllers/n8nController');

router.post('/sync-phrases', n8nController.syncPhrases.bind(n8nController));

module.exports = router;
