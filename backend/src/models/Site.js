const { Schema, model } = require('mongoose');
const pointSchema = require('./pointSchema');

const siteSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    address: { type: String, required: true, trim: true, maxlength: 250 },
    client: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sector: { type: Schema.Types.ObjectId, ref: 'Sector', required: true },
    location: { type: pointSchema, required: true },
  },
  { timestamps: true }
);

siteSchema.index({ location: '2dsphere' });

module.exports = model('Site', siteSchema);
