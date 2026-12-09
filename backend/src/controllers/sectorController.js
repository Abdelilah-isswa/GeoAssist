const sectorService = require('../services/sectorService');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const sectors = await sectorService.list(req.query);
  res.json(sectors);
});

module.exports = { list };
