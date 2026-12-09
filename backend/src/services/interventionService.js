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

// ---------------------------------------------------------------
// Agrégation 1 : recherche par proximité
// $geoNear doit TOUJOURS être la première étape du pipeline.
// ---------------------------------------------------------------
function nearbyPipeline(location, radiusKm, interventionId) {
  // On ne cherche que les interventions encore à prendre en charge
  // (les affectées, en cours et terminées sont donc exclues)
  const query = { status: STATUS.OPEN };
  if (interventionId) {
    query._id = new mongoose.Types.ObjectId(interventionId);
  }

  return [
    // 1. Interventions autour du technicien, triées de la plus proche à la plus loin
    {
      $geoNear: {
        near: location,
        key: 'location',
        distanceField: 'distanceMeters',
        maxDistance: radiusKm * 1000, // le rayon est en km, MongoDB attend des mètres
        spherical: true,
        query: query,
      },
    },
    // 2. Maximum 5 résultats
    { $limit: MAX_RESULTS },
    // 3. On récupère le site et le secteur
    { $lookup: { from: 'sites', localField: 'site', foreignField: '_id', as: 'siteDoc' } },
    { $lookup: { from: 'secteurs', localField: 'sector', foreignField: '_id', as: 'sectorDoc' } },
    { $unwind: '$siteDoc' },
    { $unwind: '$sectorDoc' },
    // 4. Seulement les informations utiles, avec la distance convertie en km.
    // "location" sert uniquement à placer le marqueur sur la carte (pas d'adresse ni de client).
    {
      $project: {
        _id: 0,
        id: '$_id',
        title: 1,
        location: 1,
        siteName: '$siteDoc.name',
        sector: { code: '$sectorDoc.code', label: '$sectorDoc.label' },
        distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 2] },
      },
    },
  ];
}

async function findNearby(technician, radiusParam) {
  const radiusKm = checkRadius(radiusParam);
  rules.assertTechnicianEligible(technician);

  return Intervention.aggregate(nearbyPipeline(technician.location, radiusKm));
}

// ---------------------------------------------------------------
// Prise en charge par un technicien
// ---------------------------------------------------------------
async function takeCharge(technician, id, radiusParam) {
  const radiusKm = checkRadius(radiusParam);

  // Étape 1 : on relit le technicien et l'intervention (données à jour)
  const tech = await User.findById(technician._id);
  const intervention = await findInterventionOrFail(id);

  // Étape 2 : les règles vérifient l'éligibilité et le statut, puis préparent la mise à jour
  const update = rules.buildTakeChargeUpdate(tech, intervention);

  // Étape 3 : on revérifie que l'intervention est bien dans le rayon
  const found = await Intervention.aggregate(nearbyPipeline(tech.location, radiusKm, id));
  if (found.length === 0) {
    throw ApiError.conflict("L'intervention est hors du rayon indiqué");
  }

  // Étape 4 : on réserve le technicien (il ne doit avoir aucune mission active).
  // Si deux requêtes arrivent en même temps, une seule passera ce filtre.
  const reservedTech = await User.findOneAndUpdate(
    { _id: tech._id, available: true, activeIntervention: null },
    { activeIntervention: intervention._id }
  );
  if (!reservedTech) {
    throw ApiError.forbidden('Technicien indisponible ou déjà occupé');
  }

  // Étape 5 : on affecte l'intervention, seulement si elle est TOUJOURS à prendre en charge
  const updated = await Intervention.findOneAndUpdate(
    { _id: id, status: STATUS.OPEN, technician: null },
    update,
    { new: true }
  );
  if (!updated) {
    // Un autre technicien a été plus rapide : on libère notre technicien
    await User.updateOne({ _id: tech._id }, { activeIntervention: null });
    throw ApiError.conflict("L'intervention vient d'être prise par un autre technicien");
  }

  return updated;
}

// ---------------------------------------------------------------
// Changer le statut (démarrer / terminer) : technicien affecté seulement
// ---------------------------------------------------------------
async function changeStatus(technician, id, targetStatus) {
  const intervention = await findInterventionOrFail(id);

  // Les règles vérifient la transition et préparent la mise à jour
  const update = rules.buildStatusUpdate(technician, intervention, targetStatus);

  // On filtre aussi sur le statut actuel : une transition ne peut pas être appliquée deux fois
  const updated = await Intervention.findOneAndUpdate(
    { _id: id, status: intervention.status, technician: technician._id },
    update,
    { new: true }
  );
  if (!updated) {
    throw ApiError.conflict('Transition invalide');
  }

  // La clôture libère le technicien
  if (targetStatus === STATUS.DONE) {
    await User.updateOne({ _id: technician._id }, { activeIntervention: null });
  }

  return updated;
}

// ---------------------------------------------------------------
// Ajouter une note
// ---------------------------------------------------------------
async function addNote(user, id, body) {
  const intervention = await findInterventionOrFail(id);

  rules.assertNoteAllowed(user, intervention, body.text);

  const note = { text: body.text.trim(), author: user._id, date: new Date() };
  intervention.notes.push(note);
  await intervention.save();

  return intervention.notes[intervention.notes.length - 1];
}

module.exports = { create, list, getById, findNearby, takeCharge, changeStatus, addNote, nearbyPipeline };
