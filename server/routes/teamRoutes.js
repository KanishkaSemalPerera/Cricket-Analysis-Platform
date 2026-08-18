const express = require('express');
const router = express.Router();
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const ctrl = require('../controllers/teamController');

router.use(authGuard);

router.post('/', roleGuard('superadmin'), ctrl.createTeam);
router.get('/', ctrl.listTeams);
router.get('/:id', ctrl.getTeam);
router.patch('/:id', roleGuard('superadmin'), ctrl.updateTeam);
router.delete('/:id', roleGuard('superadmin'), ctrl.deleteTeam);

module.exports = router;
