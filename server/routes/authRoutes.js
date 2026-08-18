const express = require('express');
const router = express.Router();
const authGuard = require('../middleware/authGuard');
const ctrl = require('../controllers/authController');

router.post('/login', ctrl.login);
router.post('/register-via-invite', ctrl.registerViaInvite);
router.post('/refresh', ctrl.refresh);
router.post('/logout', ctrl.logout);
router.get('/verify-invite/:token', ctrl.verifyInvite);
router.get('/me', authGuard, ctrl.me);

module.exports = router;
