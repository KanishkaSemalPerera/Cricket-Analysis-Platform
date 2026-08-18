const express = require('express');
const router = express.Router();
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const ctrl = require('../controllers/venueController');

router.use(authGuard);

router.post('/', roleGuard('superadmin'), ctrl.createVenue);
router.get('/', ctrl.listVenues);
router.delete('/:id', roleGuard('superadmin'), ctrl.deleteVenue);

module.exports = router;
