import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { exportNodeToPdf } from '../../lib/exportPdf';

export default function MatchSummary() {
  const { matchId } = useParams();
  const [data, setData] = useState(null);
  const [mom, setMom] = useState(null);
  const [exporting, setExporting] = useState(false);
  const pageRef = useRef(null);

  useEffect(() => {
    (async () => {
      const [{ data: sc }, { data: summary }] = await Promise.all([
        api.get(`/api/matches/${matchId}/scorecard`),
        api.get(`/api/reports/match/${matchId}/summary`),
      ]);
      setData(sc);
      setMom(summary.manOfTheMatchSuggestion);
    })();
  }, [matchId]);

  const download = async () => {
    setExporting(true);
    try {
      await exportNodeToPdf(pageRef.current, `match_summary_${matchId}.pdf`);
    } catch (err) {
      toast.error('Failed to export PDF');
    } finally {
      setExporting(false);
    }
  };

  if (!data) return <div className="p-8 text-text-muted text-sm">Loading…</div>;
  const { match, scorecard } = data;

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <p className="text-xs text-text-muted">{match.venueId.name}, {match.venueId.city}</p>
        <button onClick={download} disabled={exporting} className="btn-secondary text-xs px-4 py-2 disabled:opacity-50">
          {exporting ? 'Exporting…' : 'Export PDF'}
        </button>
      </div>

      {match.recordingUrl && (
        <div className="card p-4 mb-6">
          <p className="label mb-2">Match Recording</p>
          <video src={match.recordingUrl} controls className="w-full rounded-lg border border-border bg-black aspect-video" />
        </div>
      )}

      <div ref={pageRef} className="bg-bg p-2">
        <div className="mb-8">
          <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Match Summary</p>
          <h1 className="font-display text-4xl tracking-wide">
            {match.team1Id.name.toUpperCase()} <span className="text-text-muted">vs</span> {match.team2Id.name.toUpperCase()}
          </h1>
          <p className="text-text-muted text-sm mt-1">{match.matchType} · {new Date(match.scheduledAt).toLocaleString()}</p>
          {match.result && <p className="text-success font-semibold mt-2">{match.result}</p>}
        </div>

        {mom && (mom.topScorer || mom.topWicketTaker) && (
          <div className="grid md:grid-cols-2 gap-4 mb-8">
            {mom.topScorer && (
              <div className="card p-5 border-accent/30">
                <p className="label mb-1">Top Scorer</p>
                <p className="font-display text-2xl">{mom.topScorer.name}</p>
                <p className="text-text-muted text-sm">{mom.topScorer.runs} runs</p>
              </div>
            )}
            {mom.topWicketTaker && (
              <div className="card p-5 border-accent-alt/30">
                <p className="label mb-1">Top Wicket-taker</p>
                <p className="font-display text-2xl">{mom.topWicketTaker.name}</p>
                <p className="text-text-muted text-sm">{mom.topWicketTaker.wickets} wickets</p>
              </div>
            )}
          </div>
        )}

        {scorecard.map((inn) => (
          <div key={inn.inningsId} className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-2xl tracking-wide">{inn.battingTeamId.name.toUpperCase()} — Innings {inn.inningsNumber}</h2>
              <p className="font-display text-3xl">{inn.totalRuns}/{inn.totalWickets} <span className="text-text-muted text-lg">({Math.floor(inn.totalBalls / 6)}.{inn.totalBalls % 6} ov)</span></p>
            </div>

            <div className="card p-4 mb-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[10px] text-text-muted uppercase tracking-wide border-b border-border">
                    <th className="py-2 pr-2">Batter</th>
                    <th className="py-2 px-2 text-right">R</th>
                    <th className="py-2 px-2 text-right">B</th>
                    <th className="py-2 px-2 text-right">4s</th>
                    <th className="py-2 px-2 text-right">6s</th>
                    <th className="py-2 px-2 text-right">SR</th>
                    <th className="py-2 pl-2 text-right">Dismissal</th>
                  </tr>
                </thead>
                <tbody>
                  {inn.batting.map((b) => (
                    <tr key={b.playerId} className="border-b border-border/60 last:border-0">
                      <td className="py-2 pr-2">
                        <Link to={`/reports/batting/${matchId}/${b.playerId}`} className="hover:text-accent font-medium">{b.name}</Link>
                      </td>
                      <td className="py-2 px-2 text-right font-mono font-bold">{b.runs}</td>
                      <td className="py-2 px-2 text-right font-mono text-text-muted">{b.balls}</td>
                      <td className="py-2 px-2 text-right font-mono text-text-muted">{b.fours}</td>
                      <td className="py-2 px-2 text-right font-mono text-text-muted">{b.sixes}</td>
                      <td className="py-2 px-2 text-right font-mono text-text-muted">{b.balls ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0'}</td>
                      <td className="py-2 pl-2 text-right text-xs text-text-muted">{b.out || 'not out'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card p-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[10px] text-text-muted uppercase tracking-wide border-b border-border">
                    <th className="py-2 pr-2">Bowler</th>
                    <th className="py-2 px-2 text-right">O</th>
                    <th className="py-2 px-2 text-right">R</th>
                    <th className="py-2 px-2 text-right">W</th>
                    <th className="py-2 pl-2 text-right">Econ</th>
                  </tr>
                </thead>
                <tbody>
                  {inn.bowling.map((b) => (
                    <tr key={b.playerId} className="border-b border-border/60 last:border-0">
                      <td className="py-2 pr-2">
                        <Link to={`/reports/bowling/${matchId}/${b.playerId}`} className="hover:text-accent font-medium">{b.name}</Link>
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-text-muted">{b.overs}</td>
                      <td className="py-2 px-2 text-right font-mono text-text-muted">{b.runs}</td>
                      <td className="py-2 px-2 text-right font-mono font-bold">{b.wickets}</td>
                      <td className="py-2 pl-2 text-right font-mono text-text-muted">{b.economy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex gap-4 mt-2 text-xs text-text-muted font-mono">
              <span>Extras: {Object.values(inn.extras).reduce((a, b) => a + b, 0)}</span>
              <span>(wd {inn.extras.wide} · nb {inn.extras.noball} · b {inn.extras.bye} · lb {inn.extras.legbye})</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
