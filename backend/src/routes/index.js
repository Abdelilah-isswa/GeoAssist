const router = require('express').Router();
const { authenticate, requireRole } = require('../middlewares/auth');
const { ROLES } = require('../utils/constants');

const authController = require('../controllers/authController');

const onlyClient = requireRole(ROLES.CLIENT);
const onlyTechnician = requireRole(ROLES.TECHNICIAN);

// Authentification
router.post('/auth/login', authController.login);
router.get('/auth/me', authenticate, authController.me);






module.exports = router;
