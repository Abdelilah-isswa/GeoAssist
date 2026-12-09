const interventionService = require('../services/interventionService');
const asyncHandler = require('../utils/asyncHandler');

const create = asyncHandler(async (req, res) => {
  const intervention = await interventionService.create(req.user, req.body);
  res.status(201).json(intervention);
});

module.exports = { create };
