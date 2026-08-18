const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    jerseyNumber: { type: Number, required: true },
    role: { type: String, enum: ['batsman', 'bowler', 'allrounder', 'wk'], required: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    photoUrl: { type: String, default: '' },
    battingStyle: { type: String, enum: ['right-hand', 'left-hand'], default: 'right-hand' },
    bowlingStyle: {
      type: String,
      enum: [
        'right-arm-fast', 'right-arm-medium', 'right-arm-offbreak', 'right-arm-legbreak',
        'left-arm-fast', 'left-arm-medium', 'left-arm-orthodox', 'left-arm-chinaman',
        null,
      ],
      default: null,
    },
    stats: {
      matches: { type: Number, default: 0 },
      innings: { type: Number, default: 0 },
      runs: { type: Number, default: 0 },
      balls: { type: Number, default: 0 },
      fours: { type: Number, default: 0 },
      sixes: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      oversBowled: { type: Number, default: 0 },
      runsConceded: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Player', playerSchema);
