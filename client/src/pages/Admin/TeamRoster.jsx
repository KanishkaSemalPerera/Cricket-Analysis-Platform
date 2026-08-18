import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { battingStyleAbbr, bowlingStyleAbbr } from '../../lib/playerStyles';

export default function TeamRoster() {
  const { user } = useAuth();
  const [roster, setRoster] = useState(null);

  useEffect(() => {
    if (!user?.teamId) return;
    api.get(`/api/reports/team/${user.teamId}/roster`).then(({ data }) => setRoster(data));
  }, [user]);

  if (!roster) return <div className="p-8 text-text-muted text-sm">Loading…</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Squad Overview</p>
        <h1 className="font-display text-4xl tracking-wide">TEAM ROSTER</h1>
        <p className="text-text-muted text-sm mt-1">Career stats across every match your players have taken part in.</p>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] text-text-muted uppercase tracking-wide border-b border-border">
              <th className="py-3 px-4">Player</th>
              <th className="py-3 px-2 text-right">Matches</th>
              <th className="py-3 px-2 text-right">Runs</th>
              <th className="py-3 px-2 text-right">Bat Avg</th>
              <th className="py-3 px-2 text-right">Wickets</th>
              <th className="py-3 px-4 text-right">Economy</th>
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
                <td className="py-2.5 px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-surface2 border border-border overflow-hidden flex items-center justify-center shrink-0">
                      {p.photoUrl ? <img src={p.photoUrl} className="w-full h-full object-cover" /> : <span className="font-display text-sm text-text-muted">{p.name[0]}</span>}
                    </div>
                    <div>
                      <p className="font-medium">#{p.jerseyNumber} {p.name}</p>
                      <p className="text-[10px] text-text-muted font-mono">
                        {[battingStyleAbbr(p.battingStyle), bowlingStyleAbbr(p.bowlingStyle)].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-2 text-right font-mono">{p.matchesPlayed}</td>
                <td className="py-2.5 px-2 text-right font-mono font-semibold">{p.runs}</td>
                <td className="py-2.5 px-2 text-right font-mono text-text-muted">{p.battingAverage ?? '—'}</td>
                <td className="py-2.5 px-2 text-right font-mono font-semibold">{p.wickets}</td>
                <td className="py-2.5 px-4 text-right font-mono text-text-muted">{p.economy}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        {roster.length === 0 && <p className="text-sm text-text-muted p-4">No players in your squad yet.</p>}
      </div>
    </div>
  );
}
