const User = require('../models/User');
const Team = require('../models/Team');
const Player = require('../models/Player');
const { generateInviteToken } = require('../utils/generateInviteToken');
const { sendInviteEmail } = require('../services/emailService');

async function createInvite(req, res) {
  const { email, teamId, playerId } = req.body;
  if (!email) return res.status(400).json({ message: 'email is required' });

  const normalizedEmail = email.toLowerCase().trim();
  let user = await User.findOne({ email: normalizedEmail });
  if (user && user.isVerified) {
    return res.status(400).json({ message: 'This email already belongs to an active account' });
  }

  let team, player, purpose, defaultName, resolvedTeamId;

  if (playerId) {
    player = await Player.findById(playerId);
    if (!player) return res.status(404).json({ message: 'Player not found' });
    const existingLink = await User.findOne({ playerId, isVerified: true });
    if (existingLink) return res.status(400).json({ message: 'This player already has an active portal login' });
    team = await Team.findById(player.teamId);
    resolvedTeamId = player.teamId;
    purpose = 'player-invite';
    defaultName = player.name;
  } else {
    if (!teamId) return res.status(400).json({ message: 'teamId is required for an analyst invite' });
    team = await Team.findById(teamId);
    if (!team) return res.status(404).json({ message: 'Team not found' });
    resolvedTeamId = teamId;
    purpose = 'admin-invite';
    defaultName = normalizedEmail.split('@')[0];
  }

  const { token, expiry } = generateInviteToken({
    email: normalizedEmail,
    teamId: resolvedTeamId,
    playerId: playerId || null,
    purpose,
  });

  if (user) {
    user.teamId = resolvedTeamId;
    user.playerId = playerId || null;
    user.role = playerId ? 'player' : 'admin';
    user.inviteToken = token;
    user.inviteExpiry = expiry;
    user.inviteStatus = 'pending';
    await user.save();
  } else {
    user = await User.create({
      name: defaultName,
      email: normalizedEmail,
      passwordHash: 'PENDING_INVITE',
      role: playerId ? 'player' : 'admin',
      teamId: resolvedTeamId,
      playerId: playerId || null,
      inviteToken: token,
      inviteExpiry: expiry,
      inviteStatus: 'pending',
      isVerified: false,
    });
  }

  const inviteLink = `${process.env.CLIENT_URL}/invite?token=${token}`;
  const emailResult = await sendInviteEmail({
    to: normalizedEmail,
    inviteLink,
    teamName: team.name,
    purpose,
    playerName: player?.name,
  });

  res.status(201).json({
    inviteLink,
    delivered: emailResult.delivered,
    userId: user._id,
    expiresAt: expiry,
  });
}

async function listInvites(req, res) {
  const invites = await User.find({ role: { $in: ['admin', 'player'] } })
    .populate('teamId', 'name shortCode colorHex')
    .populate('playerId', 'name jerseyNumber')
    .select('name email role inviteStatus inviteExpiry inviteToken teamId playerId createdAt')
    .sort({ createdAt: -1 });

  const withLinks = invites.map((inv) => {
    const obj = inv.toObject();
    obj.inviteLink =
      obj.inviteStatus === 'pending' && obj.inviteToken
        ? `${process.env.CLIENT_URL}/invite?token=${obj.inviteToken}`
        : null;
    obj.isExpired = obj.inviteExpiry ? new Date(obj.inviteExpiry) < new Date() : false;
    delete obj.inviteToken;
    return obj;
  });

  res.json(withLinks);
}

module.exports = { createInvite, listInvites };
