const mongoose = require('mongoose');

const venueSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    pitchType: { type: String, enum: ['pace', 'spin', 'balanced'], default: 'balanced' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Venue', venueSchema);
