const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { checkPoint } = require('../utils/geo');

async function updatePosition(technician, body) {
  const location = checkPoint(body.location, 'location');

  // Le point et la date sont enregistrés ensemble, la date vient du serveur
  technician.location = location;
  technician.locationUpdatedAt = new Date();
  await technician.save();
  return technician;
}

async function updateAvailability(technician, body) {
  if (typeof body.available !== 'boolean') {
    throw ApiError.badRequest('available doit être true ou false');
  }
  technician.available = body.available;
  await technician.save();
  return technician;
}

module.exports = { updatePosition, updateAvailability };
