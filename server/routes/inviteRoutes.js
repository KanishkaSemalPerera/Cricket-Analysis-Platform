const express = require('express');
const router = express.Router();
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const ctrl = require('../controllers/inviteController');

router.use(authGuard, roleGuard('superadmin'));

router.post('/', ctrl.createInvite);
router.get('/', ctrl.listInvites);

module.exports = router;
