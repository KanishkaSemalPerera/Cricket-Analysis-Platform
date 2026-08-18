const mongoose = require('mongoose');

const inningsSchema = new mongoose.Schema(
  {
    matchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },
    inningsNumber: { type: Number, required: true },
    battingTeamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    bowlingTeamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },

    totalRuns: { type: Number, default: 0 },
    totalWickets: { type: Number, default: 0 },
    totalBalls: { type: Number, default: 0 }, // legal balls only
    extras: {
      wide: { type: Number, default: 0 },
      noball: { type: Number, default: 0 },
      bye: { type: Number, default: 0 },
      legbye: { type: Number, default: 0 },
    },

    overs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Over' }],
    status: { type: String, enum: ['in-progress', 'completed'], default: 'in-progress' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Innings', inningsSchema);
