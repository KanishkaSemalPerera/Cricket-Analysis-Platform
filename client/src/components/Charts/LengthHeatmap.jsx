import React from 'react';

const LINES = ['off-stump', 'middle', 'leg', 'wide-off', 'wide-leg'];
const LENGTHS = ['full', 'good', 'short', 'halfVolley', 'yorker'];

function heat(runs, balls) {
  if (!balls) return 'rgba(255,255,255,0.02)';
  const rpb = runs / balls;
  if (rpb === 0) return 'rgba(16,185,129,0.35)'; // dot-heavy = good for bowler = green tint
  if (rpb < 0.8) return 'rgba(34,211,238,0.25)';
  if (rpb < 1.5) return 'rgba(245,158,11,0.35)';
  return 'rgba(239,68,68,0.45)';
}

export default function LengthHeatmap({ grid, metricLabel = 'runs' }) {
  if (!grid?.length) return <div className="h-[200px] flex items-center justify-center text-xs text-text-muted">No data yet</div>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-center border-collapse">
        <thead>
          <tr>
            <th className="text-[10px] text-text-muted font-normal p-1"></th>
            {LENGTHS.map((l) => (
              <th key={l} className="text-[10px] text-text-muted font-medium p-1.5 capitalize whitespace-nowrap">{l}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {LINES.map((line) => (
            <tr key={line}>
              <td className="text-[10px] text-text-muted font-medium pr-2 text-right capitalize whitespace-nowrap">{line}</td>
              {LENGTHS.map((length) => {
                const cell = grid.find((c) => c.line === line && c.length === length) || { runs: 0, balls: 0, dismissals: 0 };
                return (
                  <td key={length} className="p-0.5">
                    <div
                      className="rounded-md border border-border/60 py-2.5 flex flex-col items-center justify-center"
                      style={{ background: heat(cell.runs, cell.balls) }}
                      title={`${cell.balls} balls, ${cell.runs} ${metricLabel}`}
                    >
                      <span className="text-xs font-mono font-bold">{cell.runs}</span>
                      {cell.dismissals > 0 && <span className="text-[9px] text-danger font-bold">{cell.dismissals}W</span>}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
