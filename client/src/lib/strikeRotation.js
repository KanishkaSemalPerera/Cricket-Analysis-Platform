// Derives who should be on strike, at the non-striker's end, and who should
// bowl next — purely from the ball-by-ball history of the current innings.
// Mirrors real cricket rules: batsmen cross on an odd number of runs run
// (including byes/leg-byes), and ends swap again when an over completes.
export function computeNextBallDefaults(inningsBalls) {
  if (!inningsBalls.length) {
    return { striker: '', nonStriker: '', bowler: '' };
  }

  const lastBall = inningsBalls[inningsBalls.length - 1];
  let striker = lastBall.batsmanId || '';
  let nonStriker = lastBall.nonStrikerId || '';

  const isByeOrLegbye = lastBall.extras?.type === 'bye' || lastBall.extras?.type === 'legbye';
  const runsRun = isByeOrLegbye ? lastBall.extras.value || 0 : lastBall.runs || 0;
  if (runsRun % 2 === 1) {
    [striker, nonStriker] = [nonStriker, striker];
  }

  const isLegal = lastBall.extras?.type !== 'wide' && lastBall.extras?.type !== 'noball';
  let overJustCompleted = false;
  if (isLegal) {
    const legalInOver = inningsBalls.filter(
      (b) => b.overNumber === lastBall.overNumber && b.extras?.type !== 'wide' && b.extras?.type !== 'noball'
    ).length;
    if (legalInOver >= 6) overJustCompleted = true;
  }
  if (overJustCompleted) {
    [striker, nonStriker] = [nonStriker, striker];
  }

  // A dismissed batsman can't continue — leave that slot blank so the
  // analyst has to pick the incoming batsman.
  if (lastBall.isWicket && lastBall.dismissedPlayerId) {
    if (striker === lastBall.dismissedPlayerId) striker = '';
    if (nonStriker === lastBall.dismissedPlayerId) nonStriker = '';
  }

  // Same bowler can't open the next over — clear it so a new one must be picked.
  const bowler = overJustCompleted ? '' : lastBall.bowlerId || '';

  return { striker, nonStriker, bowler };
}
