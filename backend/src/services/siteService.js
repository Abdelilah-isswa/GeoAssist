const Site = require('../models/Site');
const Sector = require('../models/Sector');
const Intervention = require('../models/Intervention');
const ApiError = require('../utils/ApiError');
const { checkPoint } = require('../utils/geo');
const { checkText, checkId } = require('../utils/validators');

function listForClient(clientId) {
  return Site.find({ client: clientId }).populate('sector', 'code label active').sort({ name: 1 });
}

module.exports = { listForClient };
