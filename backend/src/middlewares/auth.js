const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Vérifie le token JWT (en-tête "Authorization: Bearer <token>") et charge l'utilisateur
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const parts = header.split(' ');
  const token = parts[1];

  if (parts[0] !== 'Bearer' || !token) {
    throw ApiError.unauthorized();
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (error) {
    throw ApiError.unauthorized('Session expirée ou invalide');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw ApiError.unauthorized('Compte introuvable');
  }

  req.user = user; // l'identité vient toujours du token, jamais du body
  next();
});

// Autorise seulement certains rôles : requireRole('client'), requireRole('technicien')
function requireRole(...roles) {
  return function (req, res, next) {
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('Rôle non autorisé'));
    }
    next();
  };
}

module.exports = { authenticate, requireRole };
