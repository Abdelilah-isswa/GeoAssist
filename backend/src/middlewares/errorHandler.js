const ApiError = require('../utils/ApiError');

// Route inconnue -> 404
function notFoundHandler(req, res, next) {
  next(ApiError.notFound('Route introuvable : ' + req.method + ' ' + req.originalUrl));
}

// Toutes les erreurs de l'application passent ici (gestion centralisée)
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;

  if (err.name === 'ValidationError') {
    // Erreur de validation Mongoose
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    // Valeur du mauvais type (ex : id invalide)
    status = 400;
    message = 'Valeur invalide pour ' + err.path;
  } else if (err.code === 11000) {
    // Doublon sur un champ unique (ex : e-mail)
    status = 409;
    message = 'Cette valeur existe déjà';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'JSON invalide';
  }

  if (status === 500) {
    console.error(err);
    message = 'Erreur interne du serveur';
  }

  res.status(status).json({ error: { status: status, message: message } });
}

module.exports = { errorHandler, notFoundHandler };
