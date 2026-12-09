const siteService = require('../services/siteService');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const sites = await siteService.listForClient(req.user._id);
  res.json(sites);
});

module.exports = { list };
