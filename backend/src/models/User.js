const { Schema, model } = require('mongoose');
const pointSchema = require('./pointSchema');
const { ROLES } = require('../utils/constants');

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), required: true },
    // Champs réservés aux techniciens
    available: { type: Boolean, default: false },
    location: { type: pointSchema },
    locationUpdatedAt: { type: Date },
    // Mission active (une seule à la fois), utilisée pour garantir l'unicité de façon atomique
    activeIntervention: { type: Schema.Types.ObjectId, ref: 'Intervention', default: null },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const o = this.toObject();
  delete o.password;
  delete o.__v;
  return o;
};

module.exports = model('User', userSchema);





