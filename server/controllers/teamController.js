const Team = require('../models/Team');
const Player = require('../models/Player');

async function createTeam(req, res) {
  const { name, shortCode, logoUrl, colorHex } = req.body;
  if (!name || !shortCode) return res.status(400).json({ message: 'Name and short code are required' });

  const team = await Team.create({
    name: name.trim(),
    shortCode: shortCode.trim().toUpperCase(),
    logoUrl: logoUrl || '',
    colorHex: colorHex || '#22D3EE',
    createdBy: req.user._id,
  });
  res.status(201).json(team);
}

async function listTeams(req, res) {
  const teams = await Team.find().sort({ createdAt: -1 });
  const withCounts = await Promise.all(
    teams.map(async (t) => {
      const playerCount = await Player.countDocuments({ teamId: t._id });
      return { ...t.toObject(), playerCount };
    })
  );
  res.json(withCounts);
}

async function getTeam(req, res) {
  const team = await Team.findById(req.params.id);
  if (!team) return res.status(404).json({ message: 'Team not found' });
  res.json(team);
}

async function updateTeam(req, res) {
  const { name, shortCode, logoUrl, colorHex } = req.body;
  const team = await Team.findByIdAndUpdate(
    req.params.id,
    { name, shortCode: shortCode?.toUpperCase(), logoUrl, colorHex },
    { new: true, runValidators: true }
  );
  if (!team) return res.status(404).json({ message: 'Team not found' });
  res.json(team);
}

async function deleteTeam(req, res) {
  const team = await Team.findByIdAndDelete(req.params.id);
  if (!team) return res.status(404).json({ message: 'Team not found' });
  await Player.deleteMany({ teamId: team._id });
  res.json({ ok: true });
}

module.exports = { createTeam, listTeams, getTeam, updateTeam, deleteTeam };
