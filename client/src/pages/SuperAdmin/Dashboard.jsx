import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import api from '../../api/axios';

function StatCard({ label, value, accent, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="card p-5"
    >
      <p className="label mb-2">{label}</p>
      <p className={`font-display text-4xl tracking-wide ${accent || 'text-text-primary'}`}>{value}</p>
    </motion.div>
  );
}

const STATUS_STYLE = {
  scheduled: 'text-accent-alt border-accent-alt/30 bg-accent-alt/10',
  live: 'text-danger border-danger/30 bg-danger/10',
  completed: 'text-text-muted border-border bg-surface2',
};

export default function Dashboard() {
  const [teams, setTeams] = useState([]);
  const [venues, setVenues] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [t, v, m] = await Promise.all([
        api.get('/api/teams'),
        api.get('/api/venues'),
        api.get('/api/matches'),
      ]);
      setTeams(t.data);
      setVenues(v.data);
      setMatches(m.data);
      setLoading(false);
    })();
  }, []);

  const liveCount = matches.filter((m) => m.status === 'live').length;
  const playerCount = teams.reduce((s, t) => s + (t.playerCount || 0), 0);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Control Room</p>
        <h1 className="font-display text-4xl tracking-wide">SUPER ADMIN OVERVIEW</h1>
      </div>

      {loading ? (
        <div className="text-text-muted text-sm">Loading…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard label="Teams" value={teams.length} delay={0} />
            <StatCard label="Players" value={playerCount} delay={0.05} />
            <StatCard label="Venues" value={venues.length} delay={0.1} />
            <StatCard label="Live Matches" value={liveCount} accent={liveCount ? 'text-danger' : undefined} delay={0.15} />
          </div>

          <div className="grid md:grid-cols-2 gap-4 mb-8">
            <Link to="/superadmin/teams" className="card p-5 hover:border-accent/40 transition-colors group">
              <p className="font-display text-2xl tracking-wide group-hover:text-accent transition-colors">Teams &amp; Squads</p>
              <p className="text-text-muted text-sm mt-1">Create teams and manage 15-player squads</p>
            </Link>
            <Link to="/superadmin/matches/new" className="card p-5 hover:border-accent/40 transition-colors group">
              <p className="font-display text-2xl tracking-wide group-hover:text-accent transition-colors">Match Setup</p>
              <p className="text-text-muted text-sm mt-1">Schedule fixtures across venues</p>
            </Link>
            <Link to="/superadmin/venues" className="card p-5 hover:border-accent/40 transition-colors group">
              <p className="font-display text-2xl tracking-wide group-hover:text-accent transition-colors">Venues</p>
              <p className="text-text-muted text-sm mt-1">Manage grounds and pitch types</p>
            </Link>
            <Link to="/superadmin/invite" className="card p-5 hover:border-accent/40 transition-colors group">
              <p className="font-display text-2xl tracking-wide group-hover:text-accent transition-colors">Invite Analyst</p>
              <p className="text-text-muted text-sm mt-1">Send secure onboarding links</p>
            </Link>
          </div>

          <div className="card p-5">
            <p className="label mb-4">Recent Matches</p>
            <div className="space-y-2">
              {matches.slice(0, 8).map((m) => (
                <div key={m._id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div className="flex items-center gap-3">
                    <span className={`chip ${STATUS_STYLE[m.status]}`}>{m.status}</span>
                    <span className="text-sm font-medium">
                      {m.team1Id?.shortCode} vs {m.team2Id?.shortCode}
                    </span>
                    <span className="text-xs text-text-muted">{m.matchType}</span>
                  </div>
                  <span className="text-xs text-text-muted font-mono">
                    {new Date(m.scheduledAt).toLocaleString()}
                  </span>
                </div>
              ))}
              {matches.length === 0 && <p className="text-sm text-text-muted">No matches scheduled yet.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
