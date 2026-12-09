const Sector = require('../models/Sector');

// ?active=true : ne retourne que les secteurs actifs
function list(query) {
  const filter = {};
  if (query.active === 'true') {
    filter.active = true;
  }
  return Sector.find(filter).sort({ code: 1 });
}

module.exports = { list };
