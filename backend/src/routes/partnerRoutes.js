const express = require('express');
const router  = express.Router();

const { submitPartnerForm } = require('../controllers/partnerController');

// POST /api/partners  — public: submit a café / brand partnership application
router.post('/', submitPartnerForm);

module.exports = router;
