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

// Seuls le client auteur et le technicien affecté participent à l'intervention
function assertParticipant(user, intervention) {
  const isClientAuthor = String(intervention.client) === String(user._id);
  const isAssignedTechnician = intervention.technician && String(intervention.technician) === String(user._id);

  if (!isClientAuthor && !isAssignedTechnician) {
    throw ApiError.forbidden('Accès refusé à cette intervention');
  }
}

module.exports = {
  assertTechnicianEligible,
  buildTakeChargeUpdate,
  assertParticipant,
};
