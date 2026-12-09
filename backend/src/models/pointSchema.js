const { Schema } = require('mongoose');

// Sous-schéma GeoJSON Point : coordinates = [longitude, latitude]
const pointSchema = new Schema(
  {
    type: { type: String, enum: ['Point'], required: true },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (c) =>
          Array.isArray(c) && c.length === 2 && c[0] >= -180 && c[0] <= 180 && c[1] >= -90 && c[1] <= 90,
        message: 'coordinates doit être [longitude, latitude] valide',
      },
    },
  },
  { _id: false }
);

module.exports = pointSchema;
