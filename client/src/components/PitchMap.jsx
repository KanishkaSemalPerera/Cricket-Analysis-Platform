import React, { useEffect, useMemo, useRef } from 'react';
import * as d3 from 'd3';

// Length rows ordered top (bowler's end) to bottom (batsman's stumps) —
// matches where each length actually pitches on a real 22-yard strip.
const LENGTHS = [
  { key: 'short', label: 'Short' },
  { key: 'good', label: 'Good' },
  { key: 'halfVolley', label: 'Half Volley' },
  { key: 'full', label: 'Full' },
  { key: 'yorker', label: 'Yorker' },
];
const LINES = [
  { key: 'wide-leg', label: 'Wide Leg' },
  { key: 'leg', label: 'Leg' },
  { key: 'middle', label: 'Middle' },
  { key: 'off-stump', label: 'Off' },
  { key: 'wide-off', label: 'Wide Off' },
];

const RUN_COLOR = {
  0: '#3A4658',
  1: '#F1F5F9',
  2: '#22D3EE',
  3: '#22D3EE',
  4: '#10B981',
  6: '#F59E0B',
  wicket: '#EF4444',
};

function colorFor(d) {
  if (d.isWicket) return RUN_COLOR.wicket;
  return RUN_COLOR[d.runs] ?? RUN_COLOR[2];
}

const LEGEND = [
  { label: 'Dot', color: RUN_COLOR[0] },
  { label: '1–3', color: RUN_COLOR[1] },
  { label: '4', color: RUN_COLOR[4] },
  { label: '6', color: RUN_COLOR[6] },
  { label: 'Wicket', color: RUN_COLOR.wicket },
];

export default function PitchMap({ deliveries = [], width = 260, height = 340 }) {
  const svgRef = useRef(null);

  const seeded = useMemo(() => {
    const seenInCell = {};
    return deliveries
      .filter((d) => d.line && d.length)
      .map((d, i) => {
        const key = `${d.line}|${d.length}`;
        const occurrence = seenInCell[key] || 0;
        seenInCell[key] = occurrence + 1;
        return { ...d, occurrence, seedX: ((i * 137 + occurrence * 53) % 100) / 100, seedY: ((i * 89 + occurrence * 31) % 100) / 100 };
      });
  }, [deliveries]);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 14, right: 10, bottom: 28, left: 58 };
    const plotW = width - margin.left - margin.right;
    const plotH = height - margin.top - margin.bottom;
    const cellW = plotW / LINES.length;
    const cellH = plotH / LENGTHS.length;

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // alternating row bands (recessive, purely for scanability)
    LENGTHS.forEach((len, i) => {
      g.append('rect')
        .attr('x', 0)
        .attr('y', i * cellH)
        .attr('width', plotW)
        .attr('height', cellH)
        .attr('fill', i % 2 === 0 ? 'rgba(255,255,255,0.015)' : 'transparent');
    });

    // grid lines
    for (let i = 0; i <= LINES.length; i++) {
      g.append('line')
        .attr('x1', i * cellW).attr('x2', i * cellW)
        .attr('y1', 0).attr('y2', plotH)
        .attr('stroke', '#1F2937').attr('stroke-width', 1);
    }
    for (let i = 0; i <= LENGTHS.length; i++) {
      g.append('line')
        .attr('x1', 0).attr('x2', plotW)
        .attr('y1', i * cellH).attr('y2', i * cellH)
        .attr('stroke', '#1F2937').attr('stroke-width', 1);
    }

    // pitch strip outline + creases
    g.append('rect')
      .attr('x', cellW * 1.15).attr('y', -2)
      .attr('width', plotW - cellW * 2.3).attr('height', plotH + 4)
      .attr('fill', 'none').attr('stroke', '#F59E0B').attr('stroke-width', 1).attr('stroke-opacity', 0.4);
    g.append('line') // bowling crease
      .attr('x1', cellW * 1.15).attr('x2', plotW - cellW * 1.15)
      .attr('y1', 6).attr('y2', 6)
      .attr('stroke', '#64748B').attr('stroke-width', 1);
    g.append('line') // batting crease
      .attr('x1', cellW * 1.15).attr('x2', plotW - cellW * 1.15)
      .attr('y1', plotH - 6).attr('y2', plotH - 6)
      .attr('stroke', '#64748B').attr('stroke-width', 1);

    // stumps at the batsman's end
    [-6, 0, 6].forEach((dx) => {
      g.append('line')
        .attr('x1', plotW / 2 + dx).attr('x2', plotW / 2 + dx)
        .attr('y1', plotH - 2).attr('y2', plotH + 6)
        .attr('stroke', '#F1F5F9').attr('stroke-width', 1.5);
    });

    // row (length) labels
    LENGTHS.forEach((len, i) => {
      g.append('text')
        .attr('x', -8).attr('y', i * cellH + cellH / 2)
        .attr('text-anchor', 'end').attr('dominant-baseline', 'middle')
        .attr('fill', '#64748B').attr('font-size', 9.5).attr('font-family', 'Inter, sans-serif')
        .text(len.label);
    });
    // column (line) labels
    LINES.forEach((ln, i) => {
      g.append('text')
        .attr('x', i * cellW + cellW / 2).attr('y', plotH + 18)
        .attr('text-anchor', 'middle')
        .attr('fill', '#64748B').attr('font-size', 8.5).attr('font-family', 'Inter, sans-serif')
        .text(ln.label);
    });

    // delivery dots
    seeded.forEach((d) => {
      const li = LINES.findIndex((l) => l.key === d.line);
      const lj = LENGTHS.findIndex((l) => l.key === d.length);
      if (li === -1 || lj === -1) return;

      const jitterX = (d.seedX - 0.5) * (cellW * 0.6);
      const jitterY = (d.seedY - 0.5) * (cellH * 0.6);
      const cx = li * cellW + cellW / 2 + jitterX;
      const cy = lj * cellH + cellH / 2 + jitterY;

      const dot = g.append('circle')
        .attr('cx', cx).attr('cy', cy)
        .attr('r', d.isWicket ? 6 : 5)
        .attr('fill', colorFor(d))
        .attr('stroke', '#0A0E17')
        .attr('stroke-width', 1.5)
        .style('cursor', 'default');

      const runsLabel = d.isWicket ? 'Wicket' : `${d.runs} run${d.runs === 1 ? '' : 's'}`;
      dot.append('title').text(`${runsLabel} · ${d.length} · ${d.line}${d.speed ? ` · ${d.speed} km/h` : ''}`);
    });
  }, [seeded, width, height]);

  return (
    <div>
      <svg ref={svgRef} width={width} height={height} className="mx-auto block" />
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 mt-1">
        {LEGEND.map((l) => (
          <div key={l.label} className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full inline-block" style={{ background: l.color }} />
            <span className="text-[10px] text-text-muted">{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
