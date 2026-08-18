import React from 'react';
import { motion } from 'framer-motion';
import { battingStyleAbbr, bowlingStyleAbbr } from '../lib/playerStyles';

const ROLE_LABEL = { batsman: 'BAT', bowler: 'BWL', allrounder: 'A/R', wk: 'WK' };
const ROLE_COLOR = {
  batsman: 'text-accent border-accent/30 bg-accent/10',
  bowler: 'text-danger border-danger/30 bg-danger/10',
  allrounder: 'text-accent-alt border-accent-alt/30 bg-accent-alt/10',
  wk: 'text-success border-success/30 bg-success/10',
};

export default function PlayerCard({ player, selected, onClick, right, small }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={onClick ? { scale: 0.97 } : {}}
      className={`relative flex items-center gap-3 text-left card ${small ? 'p-2.5' : 'p-3.5'} transition-all ${
        selected ? 'border-accent bg-accent/5 shadow-glow' : onClick ? 'hover:border-accent/40' : ''
      } ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className={`relative shrink-0 ${small ? 'w-9 h-9' : 'w-11 h-11'} rounded-full bg-surface2 border border-border overflow-hidden flex items-center justify-center`}>
        {player.photoUrl ? (
          <img src={player.photoUrl} alt={player.name} className="w-full h-full object-cover" />
        ) : (
          <span className="font-display text-lg text-text-muted">{player.name?.[0]}</span>
        )}
        <span className="absolute -bottom-1 -right-1 bg-bg border border-border rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-mono font-bold">
          {player.jerseyNumber}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className={`font-semibold truncate ${small ? 'text-sm' : 'text-base'}`}>{player.name}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className={`chip inline-block ${ROLE_COLOR[player.role]}`} style={{ fontSize: '10px', padding: '1px 8px' }}>
            {ROLE_LABEL[player.role]}
          </span>
          {!small && (player.battingStyle || player.bowlingStyle) && (
            <span className="text-[10px] text-text-muted font-mono">
              {[battingStyleAbbr(player.battingStyle), bowlingStyleAbbr(player.bowlingStyle)].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>
      </div>
      {selected && (
        <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-accent flex items-center justify-center text-bg text-[10px] font-bold">
          ✓
        </span>
      )}
      {right}
    </motion.button>
  );
}
