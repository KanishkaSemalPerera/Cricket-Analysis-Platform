const express = require('express');
const router = express.Router();
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const uploadRecording = require('../middleware/uploadRecording');
const ctrl = require('../controllers/matchController');

router.use(authGuard);

router.post('/', roleGuard('superadmin'), ctrl.createMatch);
router.get('/', ctrl.listMatches);
router.get('/:id', ctrl.getMatch);

router.patch('/:id/playing11', ctrl.setPlaying11);
router.patch('/:id/toss', ctrl.setToss);
router.post('/:id/start', ctrl.startMatch);
router.patch('/:id/video-feed', ctrl.setVideoFeed);
router.post('/:id/recording', uploadRecording.single('recording'), ctrl.uploadRecording);

router.post('/:id/balls', ctrl.submitBall);
router.get('/:id/balls', ctrl.getBalls);
router.get('/:id/innings', ctrl.getInnings);
router.get('/:id/scorecard', ctrl.getScorecard);

module.exports = router;
