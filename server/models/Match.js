const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema(
  {
    matchType: { type: String, enum: ['T20', 'ODI', 'Test'], required: true },
    totalOvers: { type: Number, required: true },
    team1Id: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    team2Id: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    venueId: { type: mongoose.Schema.Types.ObjectId, ref: 'Venue', required: true },
    scheduledAt: { type: Date, required: true },

    tossWinner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    tossChoice: { type: String, enum: ['bat', 'field'], default: null },

    status: { type: String, enum: ['scheduled', 'live', 'completed'], default: 'scheduled' },

    playing11Team1: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
    playing11Team2: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],

    currentInningsId: { type: mongoose.Schema.Types.ObjectId, ref: 'Innings', default: null },
    inningsOrder: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Innings' }],

    videoFeedUrl: { type: String, default: '' },
    recordingUrl: { type: String, default: '' },
    result: { type: String, default: '' },
    manOfTheMatch: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Match', matchSchema);
