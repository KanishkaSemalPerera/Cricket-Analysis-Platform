const Ball = require('../models/Ball');
const Player = require('../models/Player');
const Match = require('../models/Match');
const Innings = require('../models/Innings');
const Over = require('../models/Over');
const Team = require('../models/Team');

const LINES = ['off-stump', 'middle', 'leg', 'wide-off', 'wide-leg'];
const LENGTHS = ['full', 'good', 'short', 'halfVolley', 'yorker'];
const SHOT_TYPES = ['drive', 'pull', 'hook', 'cut', 'sweep', 'glance', 'defend', 'leave', 'flick', 'loft', 'slog', 'reverse'];
const SHOT_ZONES = ['mid-on', 'mid-off', 'cover', 'point', 'square-leg', 'fine-leg', 'third-man', 'long-on', 'long-off'];
const DELIVERY_TYPES = ['seam', 'swing', 'spin', 'googly', 'yorker', 'bouncer', 'slower', 'fullToss'];

function matchFilter(matchId) {
  return matchId ? { matchId } : {};
}

async function battingReport(req, res) {
  const { playerId } = req.params;
  const { matchId } = req.query;

  const balls = await Ball.find({ batsmanId: playerId, ...matchFilter(matchId) }).sort({ createdAt: 1 });
  const player = await Player.findById(playerId);
  if (!player) return res.status(404).json({ message: 'Player not found' });

  let runs = 0, ballsFaced = 0, fours = 0, sixes = 0;
  let dismissal = null;
  const shotTypeCount = {};
  const shotZoneRuns = {};
  const timeline = [];
  const footworkCount = { front: 0, back: 0, static: 0 };
  const timingCount = { early: 0, good: 0, late: 0 };
  const vsDelivery = {};
  const heatmap = {}; // "line|length" -> { runs, dismissals, balls }

  for (const b of balls) {
    const offBat = b.extras.type !== 'bye' && b.extras.type !== 'legbye' ? b.runs : 0;
    if (b.extras.type !== 'wide') ballsFaced += 1;
    runs += offBat;
    if (b.runs === 4 && !b.extras.type) fours += 1;
    if (b.runs === 6 && !b.extras.type) sixes += 1;
    timeline.push({ ball: ballsFaced, runs, over: b.overNumber + 1 });

    if (b.shotType) shotTypeCount[b.shotType] = (shotTypeCount[b.shotType] || 0) + 1;
    if (b.shotZone) shotZoneRuns[b.shotZone] = (shotZoneRuns[b.shotZone] || 0) + offBat;
    if (b.footwork) footworkCount[b.footwork] += 1;
    if (b.timing) timingCount[b.timing] += 1;
    if (b.deliveryType) {
      vsDelivery[b.deliveryType] = vsDelivery[b.deliveryType] || { runs: 0, balls: 0 };
      vsDelivery[b.deliveryType].runs += offBat;
      vsDelivery[b.deliveryType].balls += 1;
    }
    if (b.line && b.length) {
      const key = `${b.line}|${b.length}`;
      heatmap[key] = heatmap[key] || { runs: 0, balls: 0, dismissals: 0 };
      heatmap[key].runs += offBat;
      heatmap[key].balls += 1;
      if (b.isWicket && b.dismissedPlayerId?.toString() === playerId) heatmap[key].dismissals += 1;
    }
    if (b.isWicket && b.dismissedPlayerId?.toString() === playerId) dismissal = b.wicketType;
  }

  const heatmapGrid = LINES.map((line) =>
    LENGTHS.map((length) => {
      const cell = heatmap[`${line}|${length}`] || { runs: 0, balls: 0, dismissals: 0 };
      return { line, length, ...cell };
    })
  );

  res.json({
    player: { id: player._id, name: player.name, jerseyNumber: player.jerseyNumber, role: player.role, photoUrl: player.photoUrl },
    scorecard: {
      runs, balls: ballsFaced, fours, sixes,
      strikeRate: ballsFaced ? Number(((runs / ballsFaced) * 100).toFixed(2)) : 0,
      dismissal,
    },
    shotMap: SHOT_ZONES.map((zone) => ({ zone, runs: shotZoneRuns[zone] || 0 })),
    shotTypeBreakdown: SHOT_TYPES.map((type) => ({ type, count: shotTypeCount[type] || 0 })).filter((s) => s.count > 0),
    timeline,
    footwork: footworkCount,
    timing: timingCount,
    vsDeliveryType: DELIVERY_TYPES.map((d) => ({
      type: d,
      runs: vsDelivery[d]?.runs || 0,
      balls: vsDelivery[d]?.balls || 0,
    })).filter((d) => d.balls > 0),
    lineLengthHeatmap: heatmapGrid,
  });
}

async function bowlingReport(req, res) {
  const { playerId } = req.params;
  const { matchId } = req.query;

  const balls = await Ball.find({ bowlerId: playerId, ...matchFilter(matchId) }).sort({ createdAt: 1 });
  const player = await Player.findById(playerId);
  if (!player) return res.status(404).json({ message: 'Player not found' });

  let legalBalls = 0, runsConceded = 0, wickets = 0;
  const wicketShotTypes = {};
  const deliveryDist = {};
  const heatmap = {};
  const overEconomy = {}; // overNumber -> { runs, balls }
  const matchupMap = {}; // batsmanId -> { runs, balls, dismissals }

  for (const b of balls) {
    const isLegal = b.extras.type !== 'wide' && b.extras.type !== 'noball';
    if (isLegal) legalBalls += 1;
    const conceded = !isLegal ? b.runs + b.extras.value : b.runs;
    runsConceded += conceded;
    if (b.isWicket && b.wicketType !== 'runout') {
      wickets += 1;
      if (b.shotType) wicketShotTypes[b.shotType] = (wicketShotTypes[b.shotType] || 0) + 1;
    }
    if (b.deliveryType) deliveryDist[b.deliveryType] = (deliveryDist[b.deliveryType] || 0) + 1;
    if (b.line && b.length) {
      const key = `${b.line}|${b.length}`;
      heatmap[key] = heatmap[key] || { runs: 0, balls: 0 };
      heatmap[key].runs += conceded;
      heatmap[key].balls += 1;
    }
    overEconomy[b.overNumber] = overEconomy[b.overNumber] || { runs: 0, balls: 0 };
    overEconomy[b.overNumber].runs += conceded;
    overEconomy[b.overNumber].balls += 1;

    matchupMap[b.batsmanId.toString()] = matchupMap[b.batsmanId.toString()] || { runs: 0, balls: 0, dismissals: 0 };
    matchupMap[b.batsmanId.toString()].runs += b.extras.type !== 'bye' && b.extras.type !== 'legbye' ? b.runs : 0;
    if (b.extras.type !== 'wide') matchupMap[b.batsmanId.toString()].balls += 1;
    if (b.isWicket && b.dismissedPlayerId?.toString() === b.batsmanId.toString()) matchupMap[b.batsmanId.toString()].dismissals += 1;
  }

  const heatmapGrid = LINES.map((line) =>
    LENGTHS.map((length) => {
      const cell = heatmap[`${line}|${length}`] || { runs: 0, balls: 0 };
      return { line, length, ...cell };
    })
  );

  const oversBowled = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
  const oversDecimal = legalBalls / 6;
  const maidens = Object.values(overEconomy).filter((o) => o.balls >= 6 && o.runs === 0).length;

  const batsmanIds = Object.keys(matchupMap);
  const batsmen = await Player.find({ _id: { $in: batsmanIds } });
  const nameOf = (id) => batsmen.find((p) => p._id.toString() === id)?.name || 'Unknown';

  res.json({
    player: { id: player._id, name: player.name, jerseyNumber: player.jerseyNumber, role: player.role, photoUrl: player.photoUrl },
    figures: {
      overs: oversBowled,
      maidens,
      runs: runsConceded,
      wickets,
      economy: oversDecimal ? Number((runsConceded / oversDecimal).toFixed(2)) : 0,
      average: wickets ? Number((runsConceded / wickets).toFixed(2)) : null,
    },
    wicketMap: Object.entries(wicketShotTypes).map(([type, count]) => ({ type, count })),
    deliveryDistribution: DELIVERY_TYPES.map((d) => ({ type: d, count: deliveryDist[d] || 0 })).filter((d) => d.count > 0),
    lineLengthHeatmap: heatmapGrid,
    overEconomy: Object.entries(overEconomy)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([over, s]) => ({ over: Number(over) + 1, runs: s.runs, economy: Number((s.runs / (s.balls / 6)).toFixed(2)) })),
    matchups: batsmanIds.map((id) => ({ batsmanId: id, name: nameOf(id), ...matchupMap[id] })),
    deliveries: balls
      .filter((b) => b.line && b.length)
      .map((b) => ({ line: b.line, length: b.length, runs: b.runs, isWicket: b.isWicket, speed: b.speed })),
  });
}

async function matchSummary(req, res) {
  const { matchId } = req.params;
  const match = await Match.findById(matchId).populate('team1Id').populate('team2Id').populate('venueId');
  if (!match) return res.status(404).json({ message: 'Match not found' });

  const inningsList = await Innings.find({ matchId });
  const balls = await Ball.find({ matchId });

  const runsByPlayer = {};
  const wicketsByPlayer = {};
  for (const b of balls) {
    const off = b.extras.type !== 'bye' && b.extras.type !== 'legbye' ? b.runs : 0;
    runsByPlayer[b.batsmanId.toString()] = (runsByPlayer[b.batsmanId.toString()] || 0) + off;
    if (b.isWicket && b.wicketType !== 'runout') {
      wicketsByPlayer[b.bowlerId.toString()] = (wicketsByPlayer[b.bowlerId.toString()] || 0) + 1;
    }
  }
  const topRunsEntry = Object.entries(runsByPlayer).sort((a, b) => b[1] - a[1])[0];
  const topWicketsEntry = Object.entries(wicketsByPlayer).sort((a, b) => b[1] - a[1])[0];
  const [topRunsPlayer, topWicketsPlayer] = await Promise.all([
    topRunsEntry ? Player.findById(topRunsEntry[0]) : null,
    topWicketsEntry ? Player.findById(topWicketsEntry[0]) : null,
  ]);

  res.json({
    match,
    innings: inningsList,
    manOfTheMatchSuggestion: {
      topScorer: topRunsPlayer ? { name: topRunsPlayer.name, runs: topRunsEntry[1] } : null,
      topWicketTaker: topWicketsPlayer ? { name: topWicketsPlayer.name, wickets: topWicketsEntry[1] } : null,
    },
  });
}

async function teamHistory(req, res) {
  const { teamId } = req.params;
  const matches = await Match.find({ $or: [{ team1Id: teamId }, { team2Id: teamId }] })
    .populate('team1Id', 'name shortCode')
    .populate('team2Id', 'name shortCode')
    .populate('venueId', 'name city')
    .sort({ scheduledAt: -1 });
  res.json(matches);
}

// ---------- career stats (aggregated across every match a player has played) ----------

function aggregateBatting(balls, playerId) {
  const byInnings = {};
  let runs = 0, ballsFaced = 0, fours = 0, sixes = 0, timesOut = 0;
  for (const b of balls) {
    const key = b.inningsId.toString();
    const offBat = b.extras.type !== 'bye' && b.extras.type !== 'legbye' ? b.runs : 0;
    byInnings[key] = (byInnings[key] || 0) + offBat;
    runs += offBat;
    if (b.extras.type !== 'wide') ballsFaced += 1;
    if (b.runs === 4 && !b.extras.type) fours += 1;
    if (b.runs === 6 && !b.extras.type) sixes += 1;
    if (b.isWicket && b.dismissedPlayerId?.toString() === playerId) timesOut += 1;
  }
  const innings = Object.keys(byInnings).length;
  return {
    innings,
    runs,
    balls: ballsFaced,
    fours,
    sixes,
    highScore: innings ? Math.max(...Object.values(byInnings)) : 0,
    average: timesOut ? Number((runs / timesOut).toFixed(2)) : null,
    strikeRate: ballsFaced ? Number(((runs / ballsFaced) * 100).toFixed(2)) : 0,
    timesOut,
  };
}

function aggregateBowling(balls) {
  const inningsSet = new Set();
  let legalBalls = 0, runsConceded = 0, wickets = 0;
  for (const b of balls) {
    inningsSet.add(b.inningsId.toString());
    const isLegal = b.extras.type !== 'wide' && b.extras.type !== 'noball';
    if (isLegal) legalBalls += 1;
    runsConceded += !isLegal ? b.runs + b.extras.value : b.runs;
    if (b.isWicket && b.wicketType !== 'runout') wickets += 1;
  }
  return {
    innings: inningsSet.size,
    overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
    runs: runsConceded,
    wickets,
    average: wickets ? Number((runsConceded / wickets).toFixed(2)) : null,
    economy: legalBalls ? Number((runsConceded / (legalBalls / 6)).toFixed(2)) : 0,
  };
}

function canViewPlayer(user, player) {
  if (user.role === 'superadmin') return true;
  if (user.role === 'admin') return user.teamId?.toString() === player.teamId.toString();
  if (user.role === 'player') return user.playerId?.toString() === player._id.toString();
  return false;
}

async function playerCareer(req, res) {
  const { playerId } = req.params;
  const player = await Player.findById(playerId).populate('teamId', 'name shortCode colorHex');
  if (!player) return res.status(404).json({ message: 'Player not found' });
  if (!canViewPlayer(req.user, player)) return res.status(403).json({ message: 'Not authorized to view this profile' });

  const [battingBalls, bowlingBalls] = await Promise.all([
    Ball.find({ batsmanId: playerId }),
    Ball.find({ bowlerId: playerId }),
  ]);

  const matchIds = new Set([
    ...battingBalls.map((b) => b.matchId.toString()),
    ...bowlingBalls.map((b) => b.matchId.toString()),
  ]);

  res.json({
    player: {
      id: player._id,
      name: player.name,
      jerseyNumber: player.jerseyNumber,
      role: player.role,
      photoUrl: player.photoUrl,
      battingStyle: player.battingStyle,
      bowlingStyle: player.bowlingStyle,
      team: player.teamId,
    },
    matchesPlayed: matchIds.size,
    batting: aggregateBatting(battingBalls, playerId),
    bowling: aggregateBowling(bowlingBalls),
  });
}

async function teamRoster(req, res) {
  const { teamId } = req.params;
  if (req.user.role === 'admin' && req.user.teamId?.toString() !== teamId) {
    return res.status(403).json({ message: 'Not your team' });
  }

  const players = await Player.find({ teamId }).sort({ jerseyNumber: 1 });
  const roster = await Promise.all(
    players.map(async (p) => {
      const [battingBalls, bowlingBalls] = await Promise.all([
        Ball.find({ batsmanId: p._id }),
        Ball.find({ bowlerId: p._id }),
      ]);
      const matchIds = new Set([
        ...battingBalls.map((b) => b.matchId.toString()),
        ...bowlingBalls.map((b) => b.matchId.toString()),
      ]);
      const batting = aggregateBatting(battingBalls, p._id.toString());
      const bowling = aggregateBowling(bowlingBalls);
      return {
        id: p._id,
        name: p.name,
        jerseyNumber: p.jerseyNumber,
        role: p.role,
        photoUrl: p.photoUrl,
        battingStyle: p.battingStyle,
        bowlingStyle: p.bowlingStyle,
        matchesPlayed: matchIds.size,
        runs: batting.runs,
        battingAverage: batting.average,
        wickets: bowling.wickets,
        economy: bowling.economy,
      };
    })
  );

  res.json(roster);
}

module.exports = { battingReport, bowlingReport, matchSummary, teamHistory, playerCareer, teamRoster };
