const mongoose = require('mongoose');
const Intervention = require('../models/Intervention');
const Site = require('../models/Site');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { STATUS, ROLES, MAX_RESULTS } = require('../utils/constants');
const { checkRadius } = require('../utils/geo');
const { checkText, checkId, isValidId } = require('../utils/validators');
const rules = require('../rules/interventionRules');

// Champs à remplacer par les vrais documents quand on affiche le détail
const DETAIL_POPULATE = [
  { path: 'site', select: 'name address' },
  { path: 'sector', select: 'code label active' },
  { path: 'client', select: 'name' },
  { path: 'technician', select: 'name' },
  { path: 'history.actor', select: 'name role' },
  { path: 'notes.author', select: 'name role' },
];

// Cherche une intervention par id : 404 si l'id est invalide ou si elle n'existe pas.
// (utilisée par toutes les fonctions qui travaillent sur UNE intervention)
async function findInterventionOrFail(id) {
  checkId(id, 'Intervention');
  const intervention = await Intervention.findById(id);
  if (!intervention) {
    throw ApiError.notFound('Intervention introuvable');
  }
  return intervention;
}

// ---------------------------------------------------------------
// Créer une intervention (client)
// ---------------------------------------------------------------
async function create(client, body) {
  const title = checkText(body.title, 'Titre', 1, 120);
  const description = checkText(body.description, 'Description', 1, 2000);
  checkId(body.site, 'Site');

  // Le site doit appartenir au client connecté
  const site = await Site.findOne({ _id: body.site, client: client._id }).populate('sector');
  if (!site) {
    throw ApiError.notFound('Site introuvable');
  }
  if (!site.sector.active) {
    throw ApiError.badRequest('Le secteur du site est inactif');
  }

  const now = new Date();
  return Intervention.create({
    title: title,
    description: description,
    client: client._id,
    site: site._id,
    sector: site.sector._id,
    location: site.location, // copie de la position du site (utile pour $geoNear)
    status: STATUS.OPEN,
    createdAt: now,
    history: [{ status: STATUS.OPEN, actor: client._id, date: now }],
  });
}

// ---------------------------------------------------------------
// Lister : le client voit ses interventions, le technicien ses missions
// ---------------------------------------------------------------
function list(user, query) {
  const filter = {};
  if (user.role === ROLES.CLIENT) {
    filter.client = user._id;
  } else {
    filter.technician = user._id;
  }

  if (query.status) {
    if (!Object.values(STATUS).includes(query.status)) {
      throw ApiError.badRequest('Statut invalide');
    }
    filter.status = query.status;
  }
  if (query.sector) {
    if (!isValidId(query.sector)) {
      throw ApiError.badRequest('Secteur invalide');
    }
    filter.sector = query.sector;
  }

  return Intervention.find(filter)
    .select('-history -notes')
    .populate('site', 'name address')
    .populate('sector', 'code label')
    .sort({ createdAt: -1 });
}

// ---------------------------------------------------------------
// Détail : seulement le client auteur ou le technicien affecté
// ---------------------------------------------------------------
async function getById(user, id) {
  const intervention = await findInterventionOrFail(id);
  rules.assertParticipant(user, intervention);

  return Intervention.findById(id).populate(DETAIL_POPULATE);
}

module.exports = { create, list, getById };
