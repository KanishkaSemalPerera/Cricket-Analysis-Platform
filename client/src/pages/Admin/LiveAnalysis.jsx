import React, { useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useMatch } from '../../hooks/useMatch';
import ScoreHeader from '../../components/ScoreHeader';
import BallEntry from '../../components/BallEntry';
import OverLog from '../../components/OverLog';
import VideoFeed from '../../components/VideoFeed';
import WagonWheel from '../../components/WagonWheel';
import PitchMap from '../../components/PitchMap';
import { computeNextBallDefaults } from '../../lib/strikeRotation';
import { battingLine, bowlingLine } from '../../lib/liveStats';

export default function LiveAnalysis() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const { match, innings, balls, loading, lastEvent } = useMatch(matchId);

  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.type === 'over:completed') toast('Over complete', { icon: '🏏' });
    if (lastEvent.type === 'innings:ended') toast.success('Innings break');
    if (lastEvent.type === 'match:completed') toast.success(`Match complete — ${lastEvent.payload.result}`);
  }, [lastEvent]);

  const currentInnings = useMemo(() => {
    if (!match || !innings.length) return null;
    return innings.find((i) => i._id === (match.currentInningsId?._id || match.currentInningsId)) || innings[innings.length - 1];
  }, [match, innings]);

  const inningsBalls = useMemo(
    () => balls.filter((b) => b.inningsId === currentInnings?._id),
    [balls, currentInnings]
  );

  const battingIsTeam1 = currentInnings && match && currentInnings.battingTeamId?._id === match.team1Id?._id;
  const battingPlayers = battingIsTeam1 ? match?.playing11Team1 : match?.playing11Team2;
  const bowlingPlayers = battingIsTeam1 ? match?.playing11Team2 : match?.playing11Team1;
  const playerById = useMemo(() => {
    const map = new Map();
    [...(match?.playing11Team1 || []), ...(match?.playing11Team2 || [])].forEach((p) => map.set(p._id, p));
    return map;
  }, [match]);

  const lastBall = inningsBalls[inningsBalls.length - 1];
  const currentOverNumber = lastBall ? lastBall.overNumber : 0;
  const currentOverBalls = inningsBalls.filter((b) => b.overNumber === currentOverNumber);

  // Who's actually facing the next ball, and who should bowl it — derived
  // from cricket's strike-rotation rules, not just "whoever was on the last ball".
  const nextBall = computeNextBallDefaults(inningsBalls);
  const strikerPlayer = nextBall.striker ? playerById.get(nextBall.striker) : null;
  const nonStrikerPlayer = nextBall.nonStriker ? playerById.get(nextBall.nonStriker) : null;
  const bowlerPlayer = nextBall.bowler ? playerById.get(nextBall.bowler) : null;
  const strikerStats = strikerPlayer ? battingLine(nextBall.striker, inningsBalls) : null;
  const nonStrikerStats = nonStrikerPlayer ? battingLine(nextBall.nonStriker, inningsBalls) : null;
  const bowlerStats = bowlerPlayer ? bowlingLine(nextBall.bowler, inningsBalls) : null;

  const totalBalls = currentInnings?.totalBalls || 0;
  const oversDisplay = `${Math.floor(totalBalls / 6)}.${totalBalls % 6}`;
  const crr = totalBalls ? ((currentInnings.totalRuns / totalBalls) * 6).toFixed(2) : '0.00';

  // partnership: runs since the last wicket ball in this innings
  const lastWicketIdx = [...inningsBalls].map((b) => b.isWicket).lastIndexOf(true);
  const partnershipBalls = lastWicketIdx === -1 ? inningsBalls : inningsBalls.slice(lastWicketIdx + 1);
  const partnershipRuns = partnershipBalls.reduce((s, b) => s + b.runs + (b.extras?.value || 0), 0);
  const partnershipLegalBalls = partnershipBalls.filter((b) => b.extras?.type !== 'wide' && b.extras?.type !== 'noball').length;

  const shots = inningsBalls.filter((b) => b.shotZone).map((b) => ({ zone: b.shotZone, runs: b.runs, isWicket: b.isWicket }));
  const deliveries = inningsBalls
    .filter((b) => b.line && b.length)
    .map((b) => ({ line: b.line, length: b.length, runs: b.runs, isWicket: b.isWicket, speed: b.speed }));

  const submitBall = async (payload) => {
    await api.post(`/api/matches/${matchId}/balls`, payload);
  };

  if (loading || !match) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <div className="w-10 h-10 rounded-full border-2 border-accent/30 border-t-accent animate-spin" />
      </div>
    );
  }

  if (match.status === 'completed') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg px-4">
        <div className="card p-8 max-w-md text-center">
          <h1 className="font-display text-3xl tracking-wide mb-2">MATCH COMPLETE</h1>
          <p className="text-text-muted mb-6">{match.result}</p>
          <button onClick={() => navigate(`/reports/match/${matchId}`)} className="btn-primary w-full py-2.5">View Match Summary</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border px-6 py-3 flex items-center justify-between bg-surface/60 backdrop-blur-sm shrink-0">
        <Link to="/admin" className="text-xs text-text-muted hover:text-accent">← Exit live view</Link>
        <p className="font-display text-lg tracking-wide">{match.team1Id.shortCode} vs {match.team2Id.shortCode} · {match.matchType}</p>
        <span className="text-xs text-text-muted font-mono">{match.venueId.name}</span>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[60%_40%] overflow-hidden">
        <section className="overflow-y-auto p-5 space-y-4 border-r border-border">
          <ScoreHeader
            team1={match.team1Id}
            team2={match.team2Id}
            battingTeam={currentInnings?.battingTeamId}
            score={currentInnings?.totalRuns ?? 0}
            wickets={currentInnings?.totalWickets ?? 0}
            overs={oversDisplay}
            crr={crr}
            striker={strikerPlayer}
            strikerStats={strikerStats}
            nonStriker={nonStrikerPlayer}
            nonStrikerStats={nonStrikerStats}
            bowler={bowlerPlayer}
            bowlerStats={bowlerStats}
          />

          {battingPlayers && bowlingPlayers && (
            <BallEntry
              battingPlayers={battingPlayers}
              bowlingPlayers={bowlingPlayers}
              defaultStriker={nextBall.striker}
              defaultNonStriker={nextBall.nonStriker}
              defaultBowler={nextBall.bowler}
              onSubmit={submitBall}
            />
          )}

          <OverLog currentOverBalls={currentOverBalls} fullLog={inningsBalls} />
        </section>

        <section className="overflow-y-auto p-5 space-y-4 bg-surface/20">
          <VideoFeed matchId={matchId} initialUrl={match.videoFeedUrl} />

          <div className="card p-4">
            <p className="label mb-2">Wagon Wheel — This Innings</p>
            <WagonWheel size={280} shots={shots} />
          </div>

          <div className="card p-4">
            <p className="label mb-2">Bowling Pitch Map — This Innings</p>
            <PitchMap deliveries={deliveries} width={260} height={320} />
          </div>

          <div className="card p-4">
            <p className="label mb-2">Current Partnership</p>
            <p className="font-display text-3xl tracking-wide">
              {partnershipRuns} <span className="text-text-muted text-xl">({partnershipLegalBalls} balls)</span>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
