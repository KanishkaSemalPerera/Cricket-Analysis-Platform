import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

const STATUS_STYLE = {
  scheduled: 'text-accent-alt border-accent-alt/30 bg-accent-alt/10',
  live: 'text-danger border-danger/30 bg-danger/10',
  completed: 'text-text-muted border-border bg-surface2',
};

export default function Reports() {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [m, r] = await Promise.all([
        api.get('/api/matches'),
        user?.teamId ? api.get(`/api/reports/team/${user.teamId}/roster`) : Promise.resolve({ data: [] }),
      ]);
      setMatches(m.data);
      setRoster(r.data);
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <div className="p-8 text-text-muted text-sm">Loading…</div>;

  // GET /api/matches already sorts by scheduledAt desc
  const reportableMatches = matches.filter((m) => m.status !== 'scheduled');
  const latestMatch = reportableMatches[0];

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Analyst Tools</p>
        <h1 className="font-display text-4xl tracking-wide">GENERATE REPORTS</h1>
        <p className="text-text-muted text-sm mt-1">Full match scorecards and individual player reports — exportable as PDF from each page.</p>
      </div>

      <div className="mb-10">
        <p className="label mb-3">Match Reports</p>
        <div className="space-y-2">
          {reportableMatches.map((m, i) => (
            <motion.div
              key={m._id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="card p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-4 min-w-0">
                <span className={`chip shrink-0 ${STATUS_STYLE[m.status]}`}>{m.status}</span>
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{m.team1Id?.shortCode} vs {m.team2Id?.shortCode} · {m.matchType}</p>
                  <p className="text-xs text-text-muted truncate">
                    {m.venueId?.name} · {new Date(m.scheduledAt).toLocaleDateString()}
                    {m.result ? ` · ${m.result}` : ''}
                  </p>
                </div>
              </div>
              <Link to={`/reports/match/${m._id}`} className="btn-secondary text-xs px-4 py-2 shrink-0">
                Full Match Report
              </Link>
            </motion.div>
          ))}
          {reportableMatches.length === 0 && (
            <p className="text-sm text-text-muted">No match data yet — reports appear once a match goes live.</p>
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="label mb-0">Player Reports</p>
          {latestMatch && (
            <p className="text-xs text-text-muted">
              From most recent match: {latestMatch.team1Id?.shortCode} vs {latestMatch.team2Id?.shortCode} ({new Date(latestMatch.scheduledAt).toLocaleDateString()})
            </p>
          )}
        </div>

        {!latestMatch ? (
          <p className="text-sm text-text-muted">No match data yet.</p>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] text-text-muted uppercase tracking-wide border-b border-border">
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-2 text-right">Career Runs</th>
                  <th className="py-3 px-2 text-right">Career Wickets</th>
                  <th className="py-3 px-4 text-right">Reports</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((p, i) => (
                  <motion.tr
                    key={p.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="border-b border-border/60 last:border-0 hover:bg-surface2/50"
                  >
                    <td className="py-2.5 px-4 font-medium">#{p.jerseyNumber} {p.name}</td>
                    <td className="py-2.5 px-2 text-right font-mono">{p.runs}</td>
                    <td className="py-2.5 px-2 text-right font-mono">{p.wickets}</td>
                    <td className="py-2.5 px-4">
                      <div className="flex gap-2 justify-end">
                        <Link to={`/reports/batting/${latestMatch._id}/${p.id}`} className="btn-secondary text-[10px] px-2.5 py-1.5 whitespace-nowrap">
                          Batting Report
                        </Link>
                        <Link to={`/reports/bowling/${latestMatch._id}/${p.id}`} className="btn-secondary text-[10px] px-2.5 py-1.5 whitespace-nowrap">
                          Bowling Report
                        </Link>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            {roster.length === 0 && <p className="text-sm text-text-muted p-4">No players in your squad yet.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
