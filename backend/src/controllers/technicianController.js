const technicianService = require('../services/technicianService');
const asyncHandler = require('../utils/asyncHandler');

const updatePosition = asyncHandler(async (req, res) => {
  const user = await technicianService.updatePosition(req.user, req.body);
  res.json(user.toSafeJSON());
});

const updateAvailability = asyncHandler(async (req, res) => {
  const user = await technicianService.updateAvailability(req.user, req.body);
  res.json(user.toSafeJSON());
});

module.exports = { updatePosition, updateAvailability };
