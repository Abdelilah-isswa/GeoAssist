const siteService = require('../services/siteService');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const sites = await siteService.listForClient(req.user._id);
  res.json(sites);
});

const create = asyncHandler(async (req, res) => {
  const site = await siteService.create(req.user, req.body);
  res.status(201).json(site);
});

module.exports = { list, create };
