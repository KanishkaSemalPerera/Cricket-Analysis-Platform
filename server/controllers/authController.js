const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Team = require('../models/Team');
const Player = require('../models/Player');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/tokens');
const { verifyInviteToken } = require('../utils/generateInviteToken');

const REFRESH_COOKIE = 'cap_refresh';
const cookieOpts = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/auth',
};

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    teamId: user.teamId,
    matchId: user.matchId,
    playerId: user.playerId,
  };
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) return res.status(401).json({ message: 'Invalid credentials' });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOpts);
  res.json({ accessToken, user: publicUser(user) });
}

async function verifyInvite(req, res) {
  const { token } = req.params;
  try {
    const payload = verifyInviteToken(token);
    const existing = await User.findOne({ email: payload.email });
    if (existing && existing.isVerified) {
      return res.status(400).json({ message: 'This invitation has already been used' });
    }
    const team = await Team.findById(payload.teamId);
    if (!team) return res.status(404).json({ message: 'Team not found' });

    const purpose = payload.purpose || 'admin-invite';
    let playerName = null;
    if (purpose === 'player-invite') {
      const player = await Player.findById(payload.playerId);
      if (!player) return res.status(404).json({ message: 'Player not found' });
      playerName = player.name;
    }

    res.json({ email: payload.email, teamName: team.name, teamId: team._id, purpose, playerName });
  } catch (err) {
    res.status(400).json({ message: 'Invite link is invalid or has expired' });
  }
}

async function registerViaInvite(req, res) {
  const { token, name, password } = req.body;
  if (!token || !name || !password) {
    return res.status(400).json({ message: 'Token, name and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  let payload;
  try {
    payload = verifyInviteToken(token);
  } catch (err) {
    return res.status(400).json({ message: 'Invite link is invalid or has expired' });
  }

  const pendingUser = await User.findOne({ email: payload.email, inviteToken: token });
  if (!pendingUser) return res.status(400).json({ message: 'Invitation record not found' });
  if (pendingUser.isVerified) return res.status(400).json({ message: 'This invitation has already been used' });

  pendingUser.name = name.trim();
  pendingUser.passwordHash = await bcrypt.hash(password, 10);
  pendingUser.isVerified = true;
  pendingUser.inviteStatus = 'accepted';
  pendingUser.inviteToken = null;
  pendingUser.inviteExpiry = null;
  await pendingUser.save();

  const accessToken = signAccessToken(pendingUser);
  const refreshToken = signRefreshToken(pendingUser);
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOpts);
  res.status(201).json({ accessToken, user: publicUser(pendingUser) });
}

async function refresh(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) return res.status(401).json({ message: 'No refresh token' });

  try {
    const payload = verifyRefreshToken(token);
    const user = await User.findById(payload.sub);
    if (!user || user.refreshTokenVersion !== payload.v) {
      return res.status(401).json({ message: 'Refresh token invalid' });
    }
    const accessToken = signAccessToken(user);
    res.json({ accessToken, user: publicUser(user) });
  } catch (err) {
    res.status(401).json({ message: 'Refresh token expired' });
  }
}

async function logout(req, res) {
  res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
  res.json({ ok: true });
}

async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

module.exports = { login, verifyInvite, registerViaInvite, refresh, logout, me };
