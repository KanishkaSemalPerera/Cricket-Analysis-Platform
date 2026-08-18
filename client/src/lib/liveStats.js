// Live per-player figures computed straight from this innings' ball-by-ball
// data — no server round-trip, so the dashboard updates the instant a ball
// is submitted.
export function battingLine(playerId, balls) {
  let runs = 0, ballsFaced = 0, fours = 0, sixes = 0, isOut = false;
  for (const b of balls) {
    if (b.batsmanId !== playerId) continue;
    if (b.extras?.type !== 'bye' && b.extras?.type !== 'legbye') runs += b.runs;
    if (b.extras?.type !== 'wide') ballsFaced += 1;
    if (b.runs === 4 && !b.extras?.type) fours += 1;
    if (b.runs === 6 && !b.extras?.type) sixes += 1;
    if (b.isWicket && b.dismissedPlayerId === playerId) isOut = true;
  }
  const strikeRate = ballsFaced ? ((runs / ballsFaced) * 100).toFixed(1) : '0.0';
  return { runs, balls: ballsFaced, fours, sixes, strikeRate, isOut };
}

export function bowlingLine(playerId, balls) {
  let legalBalls = 0, runsConceded = 0, wickets = 0;
  for (const b of balls) {
    if (b.bowlerId !== playerId) continue;
    const isLegal = b.extras?.type !== 'wide' && b.extras?.type !== 'noball';
    if (isLegal) legalBalls += 1;
    runsConceded += !isLegal ? b.runs + (b.extras?.value || 0) : b.runs;
    if (b.isWicket && b.wicketType !== 'runout') wickets += 1;
  }
  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
  const economy = legalBalls ? (runsConceded / (legalBalls / 6)).toFixed(2) : '0.00';
  return { overs, runs: runsConceded, wickets, economy };
}
