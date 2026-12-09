const statsService = require('../services/statsService');
const asyncHandler = require('../utils/asyncHandler');

const bySector = asyncHandler(async (req, res) => {
  const stats = await statsService.bySector(req.user, req.query);
  res.json(stats);
});

module.exports = { bySector };
