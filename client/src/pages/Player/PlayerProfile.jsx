import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { battingStyleAbbr, bowlingStyleAbbr } from '../../lib/playerStyles';

function StatTile({ label, value, delay }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className="card p-4 text-center">
      <p className="text-[10px] text-text-muted uppercase tracking-wider mb-1">{label}</p>
      <p className="font-display text-3xl">{value}</p>
    </motion.div>
  );
}

export default function PlayerProfile() {
  const { user } = useAuth();
  const [career, setCareer] = useState(null);

  useEffect(() => {
    if (!user?.playerId) return;
    api.get(`/api/reports/player/${user.playerId}/career`).then(({ data }) => setCareer(data));
  }, [user]);

  if (!user?.playerId) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Player Portal</p>
        <h1 className="font-display text-4xl tracking-wide mb-4">NO PROFILE LINKED</h1>
        <p className="text-text-muted text-sm">Your account isn't linked to a player record yet. Contact your Super Admin.</p>
      </div>
    );
  }

  if (!career) return <div className="p-8 text-text-muted text-sm">Loading…</div>;
  const { player, matchesPlayed, batting, bowling } = career;

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-16 h-16 rounded-full bg-surface2 border border-border overflow-hidden flex items-center justify-center shrink-0">
          {player.photoUrl ? <img src={player.photoUrl} className="w-full h-full object-cover" /> : <span className="font-display text-3xl text-text-muted">{player.name[0]}</span>}
        </div>
        <div>
          <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">My Player Profile</p>
          <h1 className="font-display text-4xl tracking-wide">{player.name.toUpperCase()}</h1>
          <p className="text-text-muted text-sm mt-0.5">
            #{player.jerseyNumber} · {player.team?.name} ({player.team?.shortCode}) ·{' '}
            {[battingStyleAbbr(player.battingStyle), bowlingStyleAbbr(player.bowlingStyle)].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <StatTile label="Matches Played" value={matchesPlayed} delay={0} />
        <StatTile label="Total Runs" value={batting.runs} delay={0.05} />
        <StatTile label="Total Wickets" value={bowling.wickets} delay={0.1} />
        <StatTile label="High Score" value={batting.highScore} delay={0.15} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card p-5">
          <p className="label mb-4">Career Batting</p>
          <div className="space-y-2 text-sm">
            {[
              ['Innings', batting.innings],
              ['Runs', batting.runs],
              ['Balls Faced', batting.balls],
              ['4s', batting.fours],
              ['6s', batting.sixes],
              ['High Score', batting.highScore],
              ['Average', batting.average ?? '—'],
              ['Strike Rate', batting.strikeRate],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-1.5 border-b border-border/60 last:border-0">
                <span className="text-text-muted">{label}</span>
                <span className="font-mono font-semibold">{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <p className="label mb-4">Career Bowling</p>
          <div className="space-y-2 text-sm">
            {[
              ['Innings', bowling.innings],
              ['Overs', bowling.overs],
              ['Runs Conceded', bowling.runs],
              ['Wickets', bowling.wickets],
              ['Average', bowling.average ?? '—'],
              ['Economy', bowling.economy],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-1.5 border-b border-border/60 last:border-0">
                <span className="text-text-muted">{label}</span>
                <span className="font-mono font-semibold">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
