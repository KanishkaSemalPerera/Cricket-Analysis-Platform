const Match = require('../models/Match');
const Team = require('../models/Team');
const Player = require('../models/Player');
const Innings = require('../models/Innings');
const Over = require('../models/Over');
const Ball = require('../models/Ball');
const { emitToMatch } = require('../services/socketService');

const OVERS_BY_TYPE = { T20: 20, ODI: 50, Test: 1000 };

// Handles both raw ObjectId refs and populated documents (populate() replaces
// the ref with a full doc, whose .toString() is not the id string).
function toIdString(val) {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (val._id) return val._id.toString();
  return val.toString();
}

const MATCH_POPULATE = [
  { path: 'team1Id' },
  { path: 'team2Id' },
  { path: 'venueId' },
  { path: 'playing11Team1' },
  { path: 'playing11Team2' },
  { path: 'tossWinner', select: 'name shortCode' },
];

function isAdminOnMatch(user, match) {
  if (user.role === 'superadmin') return true;
  if (!user.teamId) return false;
  const teamId = toIdString(user.teamId);
  return teamId === toIdString(match.team1Id) || teamId === toIdString(match.team2Id);
}

// ---------- SUPER ADMIN: setup ----------

async function createMatch(req, res) {
  const { matchType, totalOvers, team1Id, team2Id, venueId, scheduledAt } = req.body;
  if (!matchType || !team1Id || !team2Id || !venueId || !scheduledAt) {
    return res.status(400).json({ message: 'matchType, team1Id, team2Id, venueId, scheduledAt are required' });
  }
  if (team1Id === team2Id) return res.status(400).json({ message: 'Team 1 and Team 2 must be different' });

  const [team1, team2] = await Promise.all([Team.findById(team1Id), Team.findById(team2Id)]);
  if (!team1 || !team2) return res.status(404).json({ message: 'One or both teams not found' });

  let overs = OVERS_BY_TYPE[matchType];
  if (matchType === 'Test') {
    overs = Math.min(Number(totalOvers) || 90, 1000);
  }

  const match = await Match.create({
    matchType,
    totalOvers: overs,
    team1Id,
    team2Id,
    venueId,
    scheduledAt,
    createdBy: req.user._id,
  });
  res.status(201).json(match);
}

async function listMatches(req, res) {
  const filter = {};
  if (req.user.role === 'admin' && req.user.teamId) {
    filter.$or = [{ team1Id: req.user.teamId }, { team2Id: req.user.teamId }];
  }
  const matches = await Match.find(filter)
    .populate('team1Id', 'name shortCode colorHex logoUrl')
    .populate('team2Id', 'name shortCode colorHex logoUrl')
    .populate('venueId', 'name city pitchType')
    .sort({ scheduledAt: -1 });
  res.json(matches);
}

async function getMatch(req, res) {
  const match = await Match.findById(req.params.id).populate(MATCH_POPULATE);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!isAdminOnMatch(req.user, match)) return res.status(403).json({ message: 'Not your assigned match' });
  res.json(match);
}

// ---------- ADMIN: prep ----------

async function setPlaying11(req, res) {
  const match = await Match.findById(req.params.id);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!isAdminOnMatch(req.user, match)) return res.status(403).json({ message: 'Not your assigned match' });
  if (match.status !== 'scheduled') return res.status(400).json({ message: 'Playing XI can only be set before the match starts' });

  const { playerIds } = req.body;
  if (!Array.isArray(playerIds) || playerIds.length !== 11) {
    return res.status(400).json({ message: 'Exactly 11 players must be selected' });
  }

  let side;
  if (req.user.role === 'superadmin') {
    const { team } = req.body;
    if (team !== 'team1' && team !== 'team2') return res.status(400).json({ message: 'team must be team1 or team2' });
    side = team;
  } else {
    side = req.user.teamId.toString() === match.team1Id.toString() ? 'team1' : 'team2';
  }
  const teamId = side === 'team1' ? match.team1Id : match.team2Id;

  const count = await Player.countDocuments({ _id: { $in: playerIds }, teamId });
  if (count !== 11) return res.status(400).json({ message: 'All selected players must belong to your squad' });

  if (side === 'team1') match.playing11Team1 = playerIds;
  else match.playing11Team2 = playerIds;
  await match.save();
  await match.populate(MATCH_POPULATE);

  res.json(match);
}

async function setToss(req, res) {
  const match = await Match.findById(req.params.id);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!isAdminOnMatch(req.user, match)) return res.status(403).json({ message: 'Not your assigned match' });
  if (match.status !== 'scheduled') return res.status(400).json({ message: 'Toss can only be set before the match starts' });

  const { tossWinner, tossChoice } = req.body;
  if (![match.team1Id.toString(), match.team2Id.toString()].includes(tossWinner)) {
    return res.status(400).json({ message: 'tossWinner must be one of the two competing teams' });
  }
  if (!['bat', 'field'].includes(tossChoice)) return res.status(400).json({ message: 'tossChoice must be bat or field' });

  match.tossWinner = tossWinner;
  match.tossChoice = tossChoice;
  await match.save();
  await match.populate(MATCH_POPULATE);
  res.json(match);
}

async function startMatch(req, res) {
  const match = await Match.findById(req.params.id);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!isAdminOnMatch(req.user, match)) return res.status(403).json({ message: 'Not your assigned match' });
  if (match.status !== 'scheduled') return res.status(400).json({ message: 'Match already started or completed' });
  if (match.playing11Team1.length !== 11 || match.playing11Team2.length !== 11) {
    return res.status(400).json({ message: 'Both Playing XIs must be set (11 each)' });
  }
  if (!match.tossWinner || !match.tossChoice) {
    return res.status(400).json({ message: 'Toss result must be recorded first' });
  }

  const battingTeamId =
    match.tossChoice === 'bat'
      ? match.tossWinner
      : match.tossWinner.toString() === match.team1Id.toString()
      ? match.team2Id
      : match.team1Id;
  const bowlingTeamId = battingTeamId.toString() === match.team1Id.toString() ? match.team2Id : match.team1Id;

  const innings = await Innings.create({
    matchId: match._id,
    inningsNumber: 1,
    battingTeamId,
    bowlingTeamId,
  });

  match.status = 'live';
  match.currentInningsId = innings._id;
  match.inningsOrder = [innings._id];
  await match.save();
  await match.populate(MATCH_POPULATE);

  emitToMatch(match._id, 'match:started', { matchId: match._id, inningsId: innings._id });
  res.json({ match, innings });
}

async function setVideoFeed(req, res) {
  const match = await Match.findById(req.params.id);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!isAdminOnMatch(req.user, match)) return res.status(403).json({ message: 'Not your assigned match' });

  match.videoFeedUrl = req.body.videoFeedUrl || '';
  await match.save();
  await match.populate(MATCH_POPULATE);
  res.json(match);
}

async function uploadRecording(req, res) {
  const match = await Match.findById(req.params.id);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!isAdminOnMatch(req.user, match)) return res.status(403).json({ message: 'Not your assigned match' });
  if (!req.file) return res.status(400).json({ message: 'No video file received' });

  match.recordingUrl = `/uploads/recordings/${req.file.filename}`;
  await match.save();
  res.json({ recordingUrl: match.recordingUrl });
}

// ---------- LIVE SCORING ----------

async function submitBall(req, res) {
  const match = await Match.findById(req.params.id);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!isAdminOnMatch(req.user, match)) return res.status(403).json({ message: 'Not your assigned match' });
  if (match.status !== 'live') return res.status(400).json({ message: 'Match is not live' });

  const innings = await Innings.findById(match.currentInningsId);
  if (!innings || innings.status !== 'in-progress') return res.status(400).json({ message: 'No active innings' });

  const {
    batsmanId, bowlerId, nonStrikerId,
    runs = 0, extras = {}, isWicket = false, wicketType = null, fielder = null, dismissedPlayerId = null,
    shotType, shotZone, footwork, timing,
    deliveryType, line, length, speed,
    commentary,
  } = req.body;

  if (!batsmanId || !bowlerId) return res.status(400).json({ message: 'batsmanId and bowlerId are required' });

  const extraType = extras.type || null;
  const extraValue = Number(extras.value || 0);
  const isLegal = extraType !== 'wide' && extraType !== 'noball';

  const overNumber = Math.floor(innings.totalBalls / 6);
  let over = await Over.findOne({ inningsId: innings._id, overNumber, isComplete: false });
  if (!over) {
    over = await Over.create({ inningsId: innings._id, overNumber, bowlerId, balls: [] });
    innings.overs.push(over._id);
  }

  const ball = await Ball.create({
    overId: over._id,
    inningsId: innings._id,
    matchId: match._id,
    overNumber,
    ballNumber: over.balls.length + 1,
    batsmanId,
    bowlerId,
    nonStrikerId,
    runs: Number(runs),
    extras: { type: extraType, value: extraValue },
    isWicket: !!isWicket,
    wicketType: isWicket ? wicketType : null,
    fielder: isWicket ? fielder : null,
    dismissedPlayerId: isWicket ? dismissedPlayerId || batsmanId : null,
    shotType, shotZone, footwork, timing,
    deliveryType, line, length, speed,
    commentary: commentary || '',
  });

  over.balls.push(ball._id);
  const teamRunsThisBall = Number(runs) + extraValue;
  over.runsConceded += teamRunsThisBall;
  if (isWicket) over.wickets += 1;
  if (isLegal && over.balls.filter((b) => b).length >= 0) {
    // will finalize legal-ball count below
  }

  const legalBallsInOver = await countLegalBalls(over._id);
  if (legalBallsInOver >= 6) {
    over.isComplete = true;
    over.isMaiden = over.runsConceded === 0;
  }
  await over.save();

  // team totals
  innings.totalRuns += teamRunsThisBall;
  if (isWicket) innings.totalWickets += 1;
  if (isLegal) innings.totalBalls += 1;
  if (extraType && ['wide', 'noball', 'bye', 'legbye'].includes(extraType)) {
    innings.extras[extraType] += extraValue;
  }

  // player stat updates
  const batStatInc = {};
  if (extraType !== 'bye' && extraType !== 'legbye') batStatInc['stats.runs'] = Number(runs);
  if (extraType !== 'wide') batStatInc['stats.balls'] = 1;
  if (Number(runs) === 4 && !extraType) batStatInc['stats.fours'] = 1;
  if (Number(runs) === 6 && !extraType) batStatInc['stats.sixes'] = 1;
  if (Object.keys(batStatInc).length) await Player.findByIdAndUpdate(batsmanId, { $inc: batStatInc });

  const bowlerConceded = extraType === 'wide' || extraType === 'noball' ? Number(runs) + extraValue : Number(runs);
  const bowlerInc = { 'stats.runsConceded': bowlerConceded };
  if (isWicket && wicketType !== 'runout') bowlerInc['stats.wickets'] = 1;
  await Player.findByIdAndUpdate(bowlerId, { $inc: bowlerInc });

  let inningsEnded = false;
  const oversUp = innings.totalBalls >= match.totalOvers * 6;
  const allOut = innings.totalWickets >= 10;

  // In the second innings, the match ends the instant the target is passed —
  // no need to bowl out the remaining overs, same as real cricket.
  let targetChased = false;
  if (match.inningsOrder.length === 2) {
    const firstInnings = await Innings.findById(match.inningsOrder[0]);
    if (firstInnings && innings.totalRuns > firstInnings.totalRuns) targetChased = true;
  }

  if (match.status === 'live' && (oversUp || allOut || targetChased)) {
    innings.status = 'completed';
    inningsEnded = true;
  }
  await innings.save();

  emitToMatch(match._id, 'ball:submitted', { ball, innings, over });
  if (over.isComplete) emitToMatch(match._id, 'over:completed', { over, innings });

  let matchCompleted = false;
  if (inningsEnded) {
    if (match.inningsOrder.length === 1) {
      const second = await Innings.create({
        matchId: match._id,
        inningsNumber: 2,
        battingTeamId: innings.bowlingTeamId,
        bowlingTeamId: innings.battingTeamId,
      });
      match.currentInningsId = second._id;
      match.inningsOrder.push(second._id);
      await match.save();
      emitToMatch(match._id, 'innings:ended', { finishedInningsId: innings._id, nextInningsId: second._id });
    } else {
      const first = await Innings.findById(match.inningsOrder[0]);
      const target = first.totalRuns;
      match.status = 'completed';
      const battingTeam = await Team.findById(innings.battingTeamId);
      const bowlingTeam = await Team.findById(innings.bowlingTeamId);
      if (innings.totalRuns > target) {
        match.result = `${battingTeam.shortCode} won by ${10 - innings.totalWickets} wickets`;
      } else if (innings.totalRuns === target) {
        match.result = 'Match tied';
      } else {
        match.result = `${bowlingTeam.shortCode} won by ${target - innings.totalRuns} runs`;
      }
      await match.save();
      matchCompleted = true;
      emitToMatch(match._id, 'match:completed', { matchId: match._id, result: match.result });
    }
  }

  res.status(201).json({ ball, innings, over, inningsEnded, matchCompleted });
}

async function countLegalBalls(overId) {
  const balls = await Ball.find({ overId }, 'extras.type');
  return balls.filter((b) => b.extras.type !== 'wide' && b.extras.type !== 'noball').length;
}

async function getBalls(req, res) {
  const match = await Match.findById(req.params.id);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!isAdminOnMatch(req.user, match)) return res.status(403).json({ message: 'Not your assigned match' });

  const { inningsId } = req.query;
  const filter = { matchId: match._id };
  if (inningsId) filter.inningsId = inningsId;

  const balls = await Ball.find(filter).sort({ createdAt: 1 });
  res.json(balls);
}

async function getInnings(req, res) {
  const match = await Match.findById(req.params.id);
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!isAdminOnMatch(req.user, match)) return res.status(403).json({ message: 'Not your assigned match' });

  const innings = await Innings.find({ matchId: match._id })
    .populate('battingTeamId', 'name shortCode')
    .populate('bowlingTeamId', 'name shortCode');
  res.json(innings);
}

async function getScorecard(req, res) {
  const match = await Match.findById(req.params.id)
    .populate('team1Id')
    .populate('team2Id')
    .populate('venueId');
  if (!match) return res.status(404).json({ message: 'Match not found' });
  if (!isAdminOnMatch(req.user, match)) return res.status(403).json({ message: 'Not your assigned match' });

  const inningsList = await Innings.find({ matchId: match._id })
    .populate('battingTeamId', 'name shortCode')
    .populate('bowlingTeamId', 'name shortCode');
  const scorecard = [];
  for (const inn of inningsList) {
    const balls = await Ball.find({ inningsId: inn._id }).sort({ createdAt: 1 });
    const battingMap = new Map();
    const bowlingMap = new Map();

    for (const b of balls) {
      const bs = battingMap.get(b.batsmanId.toString()) || { runs: 0, balls: 0, fours: 0, sixes: 0, out: null };
      if (b.extras.type !== 'bye' && b.extras.type !== 'legbye') bs.runs += b.runs;
      if (b.extras.type !== 'wide') bs.balls += 1;
      if (b.runs === 4 && !b.extras.type) bs.fours += 1;
      if (b.runs === 6 && !b.extras.type) bs.sixes += 1;
      if (b.isWicket && b.dismissedPlayerId?.toString() === b.batsmanId.toString()) bs.out = b.wicketType;
      battingMap.set(b.batsmanId.toString(), bs);

      const bw = bowlingMap.get(b.bowlerId.toString()) || { balls: 0, runs: 0, wickets: 0 };
      if (b.extras.type !== 'wide' && b.extras.type !== 'noball') bw.balls += 1;
      bw.runs += b.extras.type === 'wide' || b.extras.type === 'noball' ? b.runs + b.extras.value : b.runs;
      if (b.isWicket && b.wicketType !== 'runout') bw.wickets += 1;
      bowlingMap.set(b.bowlerId.toString(), bw);
    }

    const playerIds = [...new Set([...battingMap.keys(), ...bowlingMap.keys()])];
    const players = await Player.find({ _id: { $in: playerIds } });
    const nameOf = (id) => players.find((p) => p._id.toString() === id)?.name || 'Unknown';

    scorecard.push({
      inningsId: inn._id,
      inningsNumber: inn.inningsNumber,
      battingTeamId: inn.battingTeamId,
      bowlingTeamId: inn.bowlingTeamId,
      totalRuns: inn.totalRuns,
      totalWickets: inn.totalWickets,
      totalBalls: inn.totalBalls,
      extras: inn.extras,
      status: inn.status,
      batting: [...battingMap.entries()].map(([id, s]) => ({ playerId: id, name: nameOf(id), ...s })),
      bowling: [...bowlingMap.entries()].map(([id, s]) => ({
        playerId: id,
        name: nameOf(id),
        overs: `${Math.floor(s.balls / 6)}.${s.balls % 6}`,
        ...s,
        economy: s.balls ? (s.runs / (s.balls / 6)).toFixed(2) : '0.00',
      })),
    });
  }

  res.json({ match, scorecard });
}

module.exports = {
  createMatch, listMatches, getMatch,
  setPlaying11, setToss, startMatch, setVideoFeed, uploadRecording,
  submitBall, getBalls, getInnings, getScorecard,
};
