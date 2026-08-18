import React from 'react';

function ballLabel(ball) {
  if (ball.isWicket) return 'W';
  if (ball.extras?.type === 'wide') return `Wd${ball.extras.value > 1 ? `+${ball.extras.value - 1}` : ''}`;
  if (ball.extras?.type === 'noball') return `Nb${ball.runs ? `+${ball.runs}` : ''}`;
  if (ball.extras?.type === 'bye') return `${ball.extras.value}b`;
  if (ball.extras?.type === 'legbye') return `${ball.extras.value}lb`;
  return String(ball.runs);
}

function dotStyle(ball) {
  if (ball.isWicket) return 'bg-danger text-white';
  if (ball.extras?.type === 'wide' || ball.extras?.type === 'noball') return 'bg-accent-alt text-bg';
  if (ball.extras?.type === 'bye' || ball.extras?.type === 'legbye') return 'bg-surface2 text-text-primary border border-border';
  if (ball.runs === 0) return 'bg-surface2 text-text-muted border border-border';
  if (ball.runs === 4) return 'bg-success text-bg';
  if (ball.runs === 6) return 'bg-accent-alt text-bg';
  return 'bg-text-primary text-bg';
}

export default function OverLog({ currentOverBalls = [], fullLog = [] }) {
  return (
    <div className="card p-4">
      <p className="label mb-3">This Over</p>
      <div className="flex flex-wrap gap-2 mb-4">
        {currentOverBalls.length === 0 && <span className="text-xs text-text-muted">No balls bowled yet</span>}
        {currentOverBalls.map((b, i) => (
          <span
            key={b._id || i}
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-bold ${dotStyle(b)}`}
          >
            {ballLabel(b)}
          </span>
        ))}
      </div>

      <p className="label mb-2">Ball-by-ball</p>
      <div className="max-h-64 overflow-y-auto font-mono text-xs space-y-1 pr-1">
        {[...fullLog].reverse().map((b, i) => (
          <div key={b._id || i} className="flex items-center gap-2 py-1 border-b border-border/60 last:border-0">
            <span className="text-text-muted w-10 shrink-0">{b.overNumber}.{b.ballNumber}</span>
            <span className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold shrink-0 ${dotStyle(b)}`}>
              {ballLabel(b)}
            </span>
            <span className="text-text-muted truncate">{b.commentary || '—'}</span>
          </div>
        ))}
        {fullLog.length === 0 && <p className="text-text-muted">Ball log will appear here.</p>}
      </div>
    </div>
  );
}
