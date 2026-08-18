const express = require('express');
const router = express.Router();
const authGuard = require('../middleware/authGuard');
const ctrl = require('../controllers/reportController');

router.use(authGuard);

router.get('/player/:playerId/batting', ctrl.battingReport);
router.get('/player/:playerId/bowling', ctrl.bowlingReport);
router.get('/player/:playerId/career', ctrl.playerCareer);
router.get('/match/:matchId/summary', ctrl.matchSummary);
router.get('/team/:teamId/history', ctrl.teamHistory);
router.get('/team/:teamId/roster', ctrl.teamRoster);

module.exports = router;
