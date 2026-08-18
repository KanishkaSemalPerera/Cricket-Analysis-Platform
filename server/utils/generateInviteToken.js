const jwt = require('jsonwebtoken');

function generateInviteToken({ email, teamId, playerId = null, purpose = 'admin-invite' }) {
  const hours = Number(process.env.INVITE_TOKEN_EXPIRY_HOURS || 48);
  const token = jwt.sign({ email, teamId, playerId, purpose }, process.env.INVITE_TOKEN_SECRET, {
    expiresIn: `${hours}h`,
  });
  const expiry = new Date(Date.now() + hours * 60 * 60 * 1000);
  return { token, expiry };
}

function verifyInviteToken(token) {
  return jwt.verify(token, process.env.INVITE_TOKEN_SECRET);
}

module.exports = { generateInviteToken, verifyInviteToken };
