// Règles métier des interventions.
// Ces fonctions ne touchent pas à la base de données : elles vérifient les règles
// et préparent les mises à jour. C'est pour ça qu'elles sont faciles à tester.
const ApiError = require('../utils/ApiError');
const { STATUS, NOTE_MAX } = require('../utils/constants');

// Seuls le client auteur et le technicien affecté participent à l'intervention
function assertParticipant(user, intervention) {
  const isClientAuthor = String(intervention.client) === String(user._id);
  const isAssignedTechnician = intervention.technician && String(intervention.technician) === String(user._id);

  if (!isClientAuthor && !isAssignedTechnician) {
    throw ApiError.forbidden('Accès refusé à cette intervention');
  }
}

module.exports = {
  assertParticipant,
};
