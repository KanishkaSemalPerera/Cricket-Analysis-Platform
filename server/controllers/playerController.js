const Player = require('../models/Player');
const Team = require('../models/Team');

const MAX_SQUAD_SIZE = 15;

async function addPlayer(req, res) {
  const teamId = req.params.id;
  const team = await Team.findById(teamId);
  if (!team) return res.status(404).json({ message: 'Team not found' });

  const count = await Player.countDocuments({ teamId });
  if (count >= MAX_SQUAD_SIZE) {
    return res.status(400).json({ message: `Squad already has the maximum of ${MAX_SQUAD_SIZE} players` });
  }

  const { name, jerseyNumber, role, battingStyle, bowlingStyle } = req.body;
  if (!name || jerseyNumber === undefined || !role) {
    return res.status(400).json({ message: 'name, jerseyNumber and role are required' });
  }

  const photoUrl = req.file ? `/uploads/players/${req.file.filename}` : req.body.photoUrl || '';

  const player = await Player.create({
    name: name.trim(),
    jerseyNumber: Number(jerseyNumber),
    role,
    teamId,
    photoUrl,
    battingStyle: battingStyle || 'right-hand',
    bowlingStyle: bowlingStyle || null,
  });
  res.status(201).json(player);
}

async function listPlayers(req, res) {
  const players = await Player.find({ teamId: req.params.id }).sort({ jerseyNumber: 1 });
  res.json(players);
}

async function updatePlayer(req, res) {
  const { name, jerseyNumber, role, photoUrl, battingStyle, bowlingStyle } = req.body;
  const update = { name, role };
  if (jerseyNumber !== undefined) update.jerseyNumber = Number(jerseyNumber);
  if (req.file) update.photoUrl = `/uploads/players/${req.file.filename}`;
  else if (photoUrl !== undefined) update.photoUrl = photoUrl;
  if (battingStyle !== undefined) update.battingStyle = battingStyle;
  if (bowlingStyle !== undefined) update.bowlingStyle = bowlingStyle || null;

  const player = await Player.findByIdAndUpdate(req.params.playerId, update, { new: true, runValidators: true });
  if (!player) return res.status(404).json({ message: 'Player not found' });
  res.json(player);
}

async function deletePlayer(req, res) {
  const player = await Player.findByIdAndDelete(req.params.playerId);
  if (!player) return res.status(404).json({ message: 'Player not found' });
  res.json({ ok: true });
}

module.exports = { addPlayer, listPlayers, updatePlayer, deletePlayer };
