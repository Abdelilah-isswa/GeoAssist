const Site = require('../models/Site');
const Sector = require('../models/Sector');
const Intervention = require('../models/Intervention');
const ApiError = require('../utils/ApiError');
const { checkPoint } = require('../utils/geo');
const { checkText, checkId } = require('../utils/validators');

// Retourne le secteur s'il existe ET s'il est actif
async function getActiveSector(sectorId) {
  checkId(sectorId, 'Secteur');
  const sector = await Sector.findById(sectorId);
  if (!sector) {
    throw ApiError.badRequest('Secteur inconnu');
  }
  if (!sector.active) {
    throw ApiError.badRequest('Secteur inactif');
  }
  return sector;
}

function listForClient(clientId) {
  return Site.find({ client: clientId }).populate('sector', 'code label active').sort({ name: 1 });
}

async function create(client, body) {
  const name = checkText(body.name, 'Nom', 1, 120);
  const address = checkText(body.address, 'Adresse', 1, 250);
  const location = checkPoint(body.location, 'location');
  const sector = await getActiveSector(body.sector);

  // Le client vient du token JWT, jamais du body
  return Site.create({
    name: name,
    address: address,
    location: location,
    sector: sector._id,
    client: client._id,
  });
}

module.exports = { listForClient, create };
