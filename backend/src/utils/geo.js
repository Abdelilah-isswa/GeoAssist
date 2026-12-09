const ApiError = require('./ApiError');

// Vérifie un Point GeoJSON : { type: "Point", coordinates: [longitude, latitude] }
function checkPoint(value, label) {
  if (!value || value.type !== 'Point') {
    throw ApiError.badRequest(label + ' doit être un GeoJSON de type Point');
  }

  const coords = value.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) {
    throw ApiError.badRequest(label + '.coordinates doit contenir [longitude, latitude]');
  }

  const longitude = coords[0];
  const latitude = coords[1];
  if (typeof longitude !== 'number' || typeof latitude !== 'number') {
    throw ApiError.badRequest(label + '.coordinates doit contenir des nombres');
  }
  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
    throw ApiError.badRequest(label + '.coordinates est hors limites');
  }

  return { type: 'Point', coordinates: [longitude, latitude] };
}

// Le rayon de recherche doit être compris entre 0,1 et 50 km
function checkRadius(value) {
  const radius = Number(value);
  if (!value || isNaN(radius) || radius < 0.1 || radius > 50) {
    throw ApiError.badRequest('Le rayon doit être compris entre 0,1 et 50 km');
  }
  return radius;
}

module.exports = { checkPoint, checkRadius };
