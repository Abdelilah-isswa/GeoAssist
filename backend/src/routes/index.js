const router = require('express').Router();
const { authenticate, requireRole } = require('../middlewares/auth');
const { ROLES } = require('../utils/constants');

const authController = require('../controllers/authController');
const sectorController = require('../controllers/sectorController');
const siteController = require('../controllers/siteController');
const interventionController = require('../controllers/interventionController');
const technicianController = require('../controllers/technicianController');
const statsController = require('../controllers/statsController');

const onlyClient = requireRole(ROLES.CLIENT);
const onlyTechnician = requireRole(ROLES.TECHNICIAN);

// Authentification
router.post('/auth/login', authController.login);
router.get('/auth/me', authenticate, authController.me);

// Secteurs
router.get('/secteurs', authenticate, onlyClient, sectorController.list);

// Sites
router.get('/sites', authenticate, onlyClient, siteController.list);
router.post('/sites', authenticate, onlyClient, siteController.create);
router.patch('/sites/:id', authenticate, onlyClient, siteController.update);

// Interventions
router.get('/interventions', authenticate, interventionController.list);
router.post('/interventions', authenticate, onlyClient, interventionController.create);
// /proches doit être déclarée AVANT /:id, sinon "proches" serait pris pour un id
router.get('/interventions/proches', authenticate, onlyTechnician, interventionController.nearby);
router.get('/interventions/:id', authenticate, interventionController.getOne);
router.patch('/interventions/:id/prise-en-charge', authenticate, onlyTechnician, interventionController.takeCharge);
router.patch('/interventions/:id/statut', authenticate, onlyTechnician, interventionController.changeStatus);
router.post('/interventions/:id/notes', authenticate, interventionController.addNote);

// Technicien
router.patch('/techniciens/me/position', authenticate, onlyTechnician, technicianController.updatePosition);
router.patch('/techniciens/me/disponibilite', authenticate, onlyTechnician, technicianController.updateAvailability);

// Statistiques
router.get('/statistiques/secteurs', authenticate, onlyClient, statsController.bySector);

module.exports = router;
