const ApiError = require('./ApiError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Un id MongoDB = 24 caractères hexadécimaux
function isValidId(id) {
  return /^[0-9a-fA-F]{24}$/.test(String(id));
}

// Si l'id est invalide, on répond 404 (la ressource ne peut pas exister)
function checkId(id, label) {
  if (!isValidId(id)) {
    throw ApiError.notFound(label + ' introuvable');
  }
  return id;
}

// Vérifie qu'un texte existe et que sa longueur est correcte. Retourne le texte nettoyé.
function checkText(value, label, min, max) {
  if (typeof value !== 'string') {
    throw ApiError.badRequest(label + ' est requis');
  }
  const text = value.trim();
  if (text.length < min || text.length > max) {
    throw ApiError.badRequest(label + ' doit contenir entre ' + min + ' et ' + max + ' caractères');
  }
  return text;
}

// Date facultative : retourne null si absente, sinon un objet Date
function checkOptionalDate(value, label) {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (isNaN(date.getTime())) {
    throw ApiError.badRequest(label + " n'est pas une date valide");
  }
  return date;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

module.exports = { EMAIL_REGEX, isValidId, checkId, checkText, checkOptionalDate, normalizeEmail };
