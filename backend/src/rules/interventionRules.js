// Règles métier des interventions.
// Ces fonctions ne touchent pas à la base de données : elles vérifient les règles
// et préparent les mises à jour. C'est pour ça qu'elles sont faciles à tester.
const ApiError = require('../utils/ApiError');
const { STATUS, NOTE_MAX } = require('../utils/constants');

// Un technicien peut chercher ou prendre une demande seulement s'il est
// disponible, s'il a une position et s'il n'a aucune mission active.
// Sinon : 403 (il n'a pas le droit de le faire dans son état actuel).
function assertTechnicianEligible(technician) {
  if (!technician.available) {
    throw ApiError.forbidden('Technicien indisponible');
  }
  if (!technician.location) {
    throw ApiError.forbidden('Aucune position enregistrée');
  }
  if (technician.activeIntervention) {
    throw ApiError.forbidden('Une mission est déjà active');
  }
}

// Prépare la prise en charge : nouveau statut, technicien et entrée d'historique
function buildTakeChargeUpdate(technician, intervention, now) {
  const date = now || new Date();

  assertTechnicianEligible(technician);
  if (intervention.status !== STATUS.OPEN) {
    throw ApiError.conflict("L'intervention n'est plus disponible");
  }

  return {
    $set: { status: STATUS.ASSIGNED, technician: technician._id },
    $push: { history: { status: STATUS.ASSIGNED, actor: technician._id, date: date } },
  };
}

// Statut suivant autorisé pour chaque statut actuel
const NEXT_STATUS = {
  affectee: STATUS.IN_PROGRESS,
  en_cours: STATUS.DONE,
};

// Prépare un changement de statut (démarrer ou terminer)
function buildStatusUpdate(technician, intervention, targetStatus, now) {
  const date = now || new Date();

  if (targetStatus !== STATUS.IN_PROGRESS && targetStatus !== STATUS.DONE) {
    throw ApiError.badRequest('Statut cible invalide (en_cours ou terminee)');
  }

  // Seul le technicien affecté peut changer le statut
  const assignedId = intervention.technician ? String(intervention.technician) : null;
  if (assignedId !== String(technician._id)) {
    throw ApiError.forbidden('Seul le technicien affecté peut modifier le statut');
  }

  // Exemple : passer de "affectee" à "terminee" directement est interdit
  if (NEXT_STATUS[intervention.status] !== targetStatus) {
    throw ApiError.conflict('Transition invalide : ' + intervention.status + ' -> ' + targetStatus);
  }

  const fieldsToSet = { status: targetStatus };
  if (targetStatus === STATUS.DONE) {
    fieldsToSet.closedAt = date; // la clôture enregistre sa date
  }

  return {
    $set: fieldsToSet,
    $push: { history: { status: targetStatus, actor: technician._id, date: date } },
  };
}

// Seuls le client auteur et le technicien affecté participent à l'intervention
function assertParticipant(user, intervention) {
  const isClientAuthor = String(intervention.client) === String(user._id);
  const isAssignedTechnician = intervention.technician && String(intervention.technician) === String(user._id);

  if (!isClientAuthor && !isAssignedTechnician) {
    throw ApiError.forbidden('Accès refusé à cette intervention');
  }
}

// Une note est possible seulement pour un participant, avant la clôture, avec 1 à 1000 caractères
function assertNoteAllowed(user, intervention, text) {
  assertParticipant(user, intervention);

  if (intervention.status === STATUS.DONE) {
    throw ApiError.conflict('Intervention clôturée : notes impossibles');
  }
  if (typeof text !== 'string' || text.trim().length < 1 || text.trim().length > NOTE_MAX) {
    throw ApiError.badRequest('La note doit contenir entre 1 et ' + NOTE_MAX + ' caractères');
  }
}

module.exports = {
  assertTechnicianEligible,
  buildTakeChargeUpdate,
  buildStatusUpdate,
  assertParticipant,
  assertNoteAllowed,
};
