const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { normalizeEmail, EMAIL_REGEX } = require('../utils/validators');

async function login(body) {
  const email = normalizeEmail(body.email);
  const password = body.password;

  if (!EMAIL_REGEX.test(email) || !password) {
    throw ApiError.badRequest('E-mail et mot de passe requis');
  }

  // Le mot de passe est caché par défaut : on le demande avec select('+password')
  const user = await User.findOne({ email: email }).select('+password');
  if (!user) {
    throw ApiError.unauthorized('Identifiants invalides');
  }

  const passwordOk = await bcrypt.compare(password, user.password);
  if (!passwordOk) {
    throw ApiError.unauthorized('Identifiants invalides');
  }

  // Le token contient seulement l'id et le rôle de l'utilisateur
  const token = jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

  return { token: token, user: user.toSafeJSON() };
}

module.exports = { login };
