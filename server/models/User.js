const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['superadmin', 'admin', 'player'], required: true, default: 'admin' },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    matchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', default: null },
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    inviteToken: { type: String, default: null },
    inviteExpiry: { type: Date, default: null },
    inviteStatus: { type: String, enum: ['pending', 'accepted'], default: 'accepted' },
    isVerified: { type: Boolean, default: false },
    refreshTokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
