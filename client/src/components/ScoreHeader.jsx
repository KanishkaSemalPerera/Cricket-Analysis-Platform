import React from 'react';
import { motion } from 'framer-motion';

export default function ScoreHeader({
  team1, team2, battingTeam, score, wickets, overs, crr,
  striker, strikerStats, nonStriker, nonStrikerStats, bowler, bowlerStats,
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-danger animate-pulseDot" />
          <span className="text-xs font-bold text-danger uppercase tracking-widest">Live</span>
        </div>
        <p className="text-xs text-text-muted font-mono">CRR {crr}</p>
      </div>

      <div className="flex items-end justify-between mb-4">
        <div>
          <p className="text-sm text-text-muted font-medium">
            {team1?.shortCode} <span className="text-text-primary/40">vs</span> {team2?.shortCode}
          </p>
          <p className="text-xs text-accent uppercase tracking-wide mt-0.5">{battingTeam?.name} batting</p>
        </div>
        <motion.div key={score} initial={{ scale: 1.08 }} animate={{ scale: 1 }} className="text-right">
          <p className="font-display text-5xl leading-none tracking-wide stat-num">
            {score}
            <span className="text-3xl text-text-muted">/{wickets}</span>
          </p>
          <p className="text-sm text-text-muted font-mono mt-1">Over {overs}</p>
        </motion.div>
      </div>

      <div className="grid grid-cols-3 gap-3 pt-3 border-t border-border text-sm">
        <div>
          <p className="text-text-muted text-xs">Striker</p>
          <p className="font-semibold truncate">{striker ? `${striker.name}*` : '—'}</p>
          {striker && (
            <p className="text-xs font-mono text-text-muted stat-num">
              {strikerStats.runs} ({strikerStats.balls}) · SR {strikerStats.strikeRate}
            </p>
          )}
        </div>
        <div>
          <p className="text-text-muted text-xs">Non-striker</p>
          <p className="font-semibold truncate">{nonStriker ? nonStriker.name : '—'}</p>
          {nonStriker && (
            <p className="text-xs font-mono text-text-muted stat-num">
              {nonStrikerStats.runs} ({nonStrikerStats.balls})
            </p>
          )}
        </div>
        <div>
          <p className="text-text-muted text-xs">Bowler</p>
          <p className="font-semibold truncate">{bowler ? bowler.name : '—'}</p>
          {bowler && (
            <p className="text-xs font-mono text-text-muted stat-num">
              {bowlerStats.wickets}/{bowlerStats.runs} ({bowlerStats.overs} ov)
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
