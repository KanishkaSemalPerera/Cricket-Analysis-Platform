const mongoose = require('mongoose');

const overSchema = new mongoose.Schema(
  {
    inningsId: { type: mongoose.Schema.Types.ObjectId, ref: 'Innings', required: true },
    overNumber: { type: Number, required: true }, // 0-indexed
    bowlerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    balls: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Ball' }],
    runsConceded: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    isMaiden: { type: Boolean, default: false },
    isComplete: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Over', overSchema);
