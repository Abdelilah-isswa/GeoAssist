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

async function update(client, siteId, body) {
  checkId(siteId, 'Site');

  // On cherche le site parmi les sites du client : un site d'un autre client = 404
  const site = await Site.findOne({ _id: siteId, client: client._id });
  if (!site) {
    throw ApiError.notFound('Site introuvable');
  }

  if (body.name !== undefined) {
    site.name = checkText(body.name, 'Nom', 1, 120);
  }
  if (body.address !== undefined) {
    site.address = checkText(body.address, 'Adresse', 1, 250);
  }

  // Le point et le secteur ne changent plus après le premier signalement
  const wantsToChangeLocation = body.location !== undefined || body.sector !== undefined;
  if (wantsToChangeLocation) {
    const hasIntervention = await Intervention.exists({ site: site._id });
    if (hasIntervention) {
      throw ApiError.conflict('Le point et le secteur sont figés dès le premier signalement');
    }
    if (body.location !== undefined) {
      site.location = checkPoint(body.location, 'location');
    }
    if (body.sector !== undefined) {
      const sector = await getActiveSector(body.sector);
      site.sector = sector._id;
    }
  }

  await site.save();
  return site;
}

module.exports = { listForClient, create, update };
