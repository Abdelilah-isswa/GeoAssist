const mongoose = require('mongoose');
const Intervention = require('../models/Intervention');
const ApiError = require('../utils/ApiError');
const { STATUS } = require('../utils/constants');
const { checkOptionalDate } = require('../utils/validators');

/**
 * Agrégation 2 : statistiques du client par secteur.
 * Étapes : $match -> $addFields -> $group -> $lookup -> $project -> $sort
 */
async function bySector(client, query) {
  const from = checkOptionalDate(query.from, 'from');
  const to = checkOptionalDate(query.to, 'to');
  if (from && to && from > to) {
    throw ApiError.badRequest('from doit être avant to');
  }

  // 1. $match : seulement les interventions du client connecté, dans la période
  const match = { client: new mongoose.Types.ObjectId(client._id) };
  if (from || to) {
    match.createdAt = {};
    if (from) {
      match.createdAt.$gte = from;
    }
    if (to) {
      match.createdAt.$lte = to;
    }
  }

  const pipeline = [
    { $match: match },

    // 2. Durée en minutes, seulement pour les interventions terminées (sinon null)
    {
      $addFields: {
        isDone: { $eq: ['$status', STATUS.DONE] },
        durationMinutes: {
          $cond: [
            { $eq: ['$status', STATUS.DONE] },
            { $divide: [{ $subtract: ['$closedAt', '$createdAt'] }, 60000] },
            null,
          ],
        },
      },
    },

    // 3. $group : un résultat par secteur. $avg ignore les valeurs null.
    {
      $group: {
        _id: '$sector',
        total: { $sum: 1 },
        completed: { $sum: { $cond: ['$isDone', 1, 0] } },
        avgResolutionMinutes: { $avg: '$durationMinutes' },
      },
    },

    // 4. $lookup : récupère le code et le libellé du secteur (actif ou non)
    { $lookup: { from: 'secteurs', localField: '_id', foreignField: '_id', as: 'sector' } },
    { $unwind: '$sector' },

    // 5. $project : forme finale de la réponse
    {
      $project: {
        _id: 0,
        sectorId: '$_id',
        code: '$sector.code',
        label: '$sector.label',
        active: '$sector.active',
        total: 1,
        completed: 1,
        avgResolutionMinutes: { $round: ['$avgResolutionMinutes', 1] }, // null reste null
      },
    },
    { $sort: { code: 1 } },
  ];

  return Intervention.aggregate(pipeline);
}

module.exports = { bySector };
