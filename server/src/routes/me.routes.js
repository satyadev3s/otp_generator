const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getMe, getLoginHistory, getSessions } = require('../controllers/me.controller');

const router = express.Router();

router.use(requireAuth);
router.get('/', getMe);
router.get('/login-history', getLoginHistory);
router.get('/sessions', getSessions);

module.exports = router;
