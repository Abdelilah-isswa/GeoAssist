const { Schema, model } = require('mongoose');

const sectorSchema = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  label: { type: String, required: true, trim: true },
  active: { type: Boolean, default: true },
});

module.exports = model('Sector', sectorSchema, 'secteurs');
