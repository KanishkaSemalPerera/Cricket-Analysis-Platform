const mongoose = require('mongoose');

const ballSchema = new mongoose.Schema(
  {
    overId: { type: mongoose.Schema.Types.ObjectId, ref: 'Over', required: true },
    inningsId: { type: mongoose.Schema.Types.ObjectId, ref: 'Innings', required: true },
    matchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },

    overNumber: { type: Number, required: true },
    ballNumber: { type: Number, required: true }, // legal ball count within over (1-6)

    batsmanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    bowlerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    nonStrikerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },

    runs: { type: Number, default: 0 },
    extras: {
      type: { type: String, enum: ['wide', 'noball', 'bye', 'legbye', null], default: null },
      value: { type: Number, default: 0 },
    },

    isWicket: { type: Boolean, default: false },
    wicketType: {
      type: String,
      enum: ['bowled', 'caught', 'lbw', 'runout', 'stumped', 'hitwicket', null],
      default: null,
    },
    fielder: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    dismissedPlayerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },

    // BATTING ANALYSIS
    shotType: {
      type: String,
      enum: ['drive', 'pull', 'hook', 'cut', 'sweep', 'glance', 'defend', 'leave', 'flick', 'loft', 'slog', 'reverse', null],
      default: null,
    },
    shotZone: {
      type: String,
      enum: ['mid-on', 'mid-off', 'cover', 'point', 'square-leg', 'fine-leg', 'third-man', 'long-on', 'long-off', null],
      default: null,
    },
    footwork: { type: String, enum: ['front', 'back', 'static', null], default: null },
    timing: { type: String, enum: ['early', 'good', 'late', null], default: null },

    // BOWLING ANALYSIS
    deliveryType: {
      type: String,
      enum: ['seam', 'swing', 'spin', 'googly', 'yorker', 'bouncer', 'slower', 'fullToss', null],
      default: null,
    },
    line: { type: String, enum: ['off-stump', 'middle', 'leg', 'wide-off', 'wide-leg', null], default: null },
    length: { type: String, enum: ['full', 'good', 'short', 'halfVolley', 'yorker', null], default: null },
    speed: { type: Number, default: null },

    commentary: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

ballSchema.index({ matchId: 1, timestamp: 1 });
ballSchema.index({ inningsId: 1 });
ballSchema.index({ batsmanId: 1 });
ballSchema.index({ bowlerId: 1 });

module.exports = mongoose.model('Ball', ballSchema);
