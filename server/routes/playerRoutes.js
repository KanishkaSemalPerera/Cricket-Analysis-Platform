const express = require('express');
const router = express.Router();
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/playerController');

router.use(authGuard);

router.post('/:id/players', roleGuard('superadmin'), upload.single('photo'), ctrl.addPlayer);
router.get('/:id/players', ctrl.listPlayers);
router.patch('/players/:playerId', roleGuard('superadmin'), upload.single('photo'), ctrl.updatePlayer);
router.delete('/players/:playerId', roleGuard('superadmin'), ctrl.deletePlayer);

module.exports = router;
