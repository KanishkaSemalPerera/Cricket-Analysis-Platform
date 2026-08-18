import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useActiveMatch } from '../../context/MatchContext';

const MATCH_TYPE_LABEL = { T20: 'T20', ODI: 'ODI', Test: 'TEST' };

export default function MatchPrep() {
  const { user } = useAuth();
  const { selectMatch } = useActiveMatch();
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await api.get('/api/matches');
      setMatches(data);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="p-8 text-text-muted text-sm">Loading…</div>;

  if (matches.length === 0) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Match Preparation</p>
        <h1 className="font-display text-4xl tracking-wide mb-4">NO ASSIGNED MATCH</h1>
        <p className="text-text-muted text-sm">You'll see your match here once a Super Admin schedules a fixture for your team.</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Match Preparation</p>
        <h1 className="font-display text-4xl tracking-wide">YOUR FIXTURES</h1>
      </div>

      <div className="space-y-4">
        {matches.map((m) => {
          const mySide = m.team1Id?._id === user.teamId ? 'team1' : 'team2';
          const opponent = mySide === 'team1' ? m.team2Id : m.team1Id;
          const myXI = mySide === 'team1' ? m.playing11Team1 : m.playing11Team2;
          const xiReady = myXI?.length === 11;
          const tossReady = !!m.tossChoice;

          return (
            <motion.div key={m._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="chip border-accent/30 text-accent bg-accent/10 mr-2">{MATCH_TYPE_LABEL[m.matchType]}</span>
                  <span
                    className={`chip ${
                      m.status === 'live' ? 'text-danger border-danger/30 bg-danger/10' :
                      m.status === 'completed' ? 'text-text-muted border-border bg-surface2' :
                      'text-accent-alt border-accent-alt/30 bg-accent-alt/10'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
                <p className="text-xs text-text-muted font-mono">{new Date(m.scheduledAt).toLocaleString()}</p>
              </div>

              <p className="font-display text-3xl tracking-wide mb-1">vs {opponent?.shortCode}</p>
              <p className="text-sm text-text-muted mb-5">{m.venueId?.name}, {m.venueId?.city} · {m.totalOvers} overs</p>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="flex items-center gap-2 text-sm">
                  <span className={`w-2 h-2 rounded-full ${xiReady ? 'bg-success' : 'bg-border'}`} />
                  Playing XI {xiReady ? 'set' : 'not set'}
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className={`w-2 h-2 rounded-full ${tossReady ? 'bg-success' : 'bg-border'}`} />
                  Toss {tossReady ? 'recorded' : 'pending'}
                </div>
              </div>

              <div className="flex gap-2">
                {m.status === 'live' ? (
                  <button
                    onClick={() => {
                      selectMatch(m._id);
                      navigate(`/admin/live/${m._id}`);
                    }}
                    className="btn-primary flex-1 py-2.5"
                  >
                    Go to Live Analysis
                  </button>
                ) : m.status === 'completed' ? (
                  <button onClick={() => navigate(`/reports/match/${m._id}`)} className="btn-secondary flex-1 py-2.5">
                    View Match Summary
                  </button>
                ) : (
                  <>
                    <button onClick={() => navigate(`/admin/playing-xi/${m._id}`)} className="btn-secondary flex-1 py-2.5">
                      {xiReady ? 'Edit Playing XI' : 'Select Playing XI'}
                    </button>
                    <button
                      onClick={() => navigate(`/admin/toss/${m._id}`)}
                      disabled={!xiReady}
                      className="btn-primary flex-1 py-2.5 disabled:opacity-40"
                    >
                      Toss &amp; Start
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
