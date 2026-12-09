const { Schema, model } = require('mongoose');
const pointSchema = require('./pointSchema');
const { STATUS, NOTE_MAX } = require('../utils/constants');

const historySchema = new Schema(
  {
    status: { type: String, enum: Object.values(STATUS), required: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true },
  },
  { _id: false }
);

const noteSchema = new Schema({
  text: { type: String, required: true, minlength: 1, maxlength: NOTE_MAX },
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
});

const interventionSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    client: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    site: { type: Schema.Types.ObjectId, ref: 'Site', required: true },
    sector: { type: Schema.Types.ObjectId, ref: 'Sector', required: true },
    technician: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    // Copie de la position du site pour permettre $geoNear directement
    location: { type: pointSchema, required: true },
    status: { type: String, enum: Object.values(STATUS), default: STATUS.OPEN, index: true },
    createdAt: { type: Date, default: Date.now },
    closedAt: { type: Date, default: null },
    history: [historySchema],
    notes: [noteSchema],
  },
  { versionKey: false }
);

// Index obligatoire pour la recherche par proximité
interventionSchema.index({ location: '2dsphere' });

module.exports = model('Intervention', interventionSchema);
