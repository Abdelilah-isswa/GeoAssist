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

module.exports = { create };
