import React, { useEffect, useMemo, useRef } from 'react';
import * as d3 from 'd3';

// Zones ordered clockwise around the field, starting straight down the ground (off side).
const ZONES = [
  { key: 'long-off', label: 'Long Off', angle: 0 },
  { key: 'cover', label: 'Cover', angle: 40 },
  { key: 'point', label: 'Point', angle: 80 },
  { key: 'third-man', label: 'Third Man', angle: 120 },
  { key: 'fine-leg', label: 'Fine Leg', angle: 160 },
  { key: 'square-leg', label: 'Square Leg', angle: 200 },
  { key: 'mid-on', label: 'Mid On', angle: 240 },
  { key: 'long-on', label: 'Long On', angle: 280 },
  { key: 'mid-off', label: 'Mid Off', angle: 320 },
];
const WEDGE = 40;

const RUN_COLOR = {
  0: '#3A4658',
  1: '#F1F5F9',
  2: '#22D3EE',
  3: '#22D3EE',
  4: '#10B981',
  6: '#F59E0B',
  wicket: '#EF4444',
};

function colorFor(shot) {
  if (shot.isWicket) return RUN_COLOR.wicket;
  return RUN_COLOR[shot.runs] || '#22D3EE';
}

export default function WagonWheel({ size = 300, selectedZone, onSelectZone, shots = [], interactive = false }) {
  const svgRef = useRef(null);
  // Leave enough margin outside the field circle for the longest zone label
  // ("SQUARE LEG") to render fully inside the SVG's own clip bounds.
  const R = size / 2 - 50;
  const center = size / 2;

  // stable pseudo-random jitter per shot index so re-renders don't reshuffle points
  const seeded = useMemo(
    () => shots.map((s, i) => ({ ...s, jitter: ((i * 137) % 100) / 100 })),
    [shots]
  );

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg.append('g').attr('transform', `translate(${center},${center})`);

    // field boundary rings
    [R, R * 0.66, R * 0.33].forEach((r, i) => {
      g.append('circle')
        .attr('r', r)
        .attr('fill', 'none')
        .attr('stroke', '#1F2937')
        .attr('stroke-width', i === 0 ? 1.5 : 1)
        .attr('stroke-dasharray', i === 0 ? '0' : '3,4');
    });

    // clickable wedges
    const arc = d3
      .arc()
      .innerRadius(R * 0.12)
      .outerRadius(R)
      .padAngle(0.012);

    const wedgeG = g.append('g');
    ZONES.forEach((z) => {
      const startAngle = ((z.angle - WEDGE / 2) * Math.PI) / 180;
      const endAngle = ((z.angle + WEDGE / 2) * Math.PI) / 180;
      const isSelected = selectedZone === z.key;

      const path = wedgeG
        .append('path')
        .attr('d', arc({ startAngle, endAngle }))
        .attr('fill', isSelected ? 'rgba(34,211,238,0.22)' : 'rgba(255,255,255,0.02)')
        .attr('stroke', isSelected ? '#22D3EE' : '#1F2937')
        .attr('stroke-width', isSelected ? 1.5 : 1)
        .style('cursor', interactive ? 'pointer' : 'default')
        .style('transition', 'fill 120ms ease');

      if (interactive) {
        path
          .on('click', () => onSelectZone?.(z.key))
          .on('mouseenter', function () {
            if (selectedZone !== z.key) d3.select(this).attr('fill', 'rgba(34,211,238,0.1)');
          })
          .on('mouseleave', function () {
            if (selectedZone !== z.key) d3.select(this).attr('fill', 'rgba(255,255,255,0.02)');
          });
      }

      // label
      const labelAngle = ((z.angle - 90) * Math.PI) / 180;
      const lx = Math.cos(labelAngle) * (R + 10);
      const ly = Math.sin(labelAngle) * (R + 10);
      g.append('text')
        .attr('x', lx)
        .attr('y', ly)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('fill', isSelected ? '#22D3EE' : '#64748B')
        .attr('font-size', 9.5)
        .attr('font-family', 'Inter, sans-serif')
        .attr('font-weight', isSelected ? 700 : 500)
        .text(z.label.toUpperCase());
    });

    // pitch strip
    g.append('rect')
      .attr('x', -R * 0.045)
      .attr('y', -R * 0.16)
      .attr('width', R * 0.09)
      .attr('height', R * 0.32)
      .attr('fill', '#161F2E')
      .attr('stroke', '#F59E0B')
      .attr('stroke-width', 0.75)
      .attr('rx', 2);

    // shot lines from center to zone at variable radius (weighted by runs)
    const lineGen = d3.line().curve(d3.curveBasis);
    seeded.forEach((s) => {
      const zone = ZONES.find((z) => z.key === s.zone);
      if (!zone) return;
      const angle = ((zone.angle - 90 + (s.jitter - 0.5) * (WEDGE - 8)) * Math.PI) / 180;
      const dist = s.isWicket ? R * 0.55 : R * (0.35 + Math.min(s.runs, 6) / 6 * 0.6);
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;
      const midX = Math.cos(angle) * dist * 0.4;
      const midY = Math.sin(angle) * dist * 0.4;

      g.append('path')
        .attr('d', lineGen([[0, 0], [midX, midY], [x, y]]))
        .attr('fill', 'none')
        .attr('stroke', colorFor(s))
        .attr('stroke-width', 1.5)
        .attr('opacity', 0.85);

      g.append('circle')
        .attr('cx', x)
        .attr('cy', y)
        .attr('r', s.isWicket ? 4.5 : 3)
        .attr('fill', colorFor(s))
        .attr('stroke', '#0A0E17')
        .attr('stroke-width', 1);
    });

    // center mark
    g.append('circle').attr('r', 3).attr('fill', '#F1F5F9');
  }, [selectedZone, seeded, interactive, R, center, onSelectZone]);

  return <svg ref={svgRef} width={size} height={size} className="mx-auto" />;
}

export { ZONES };
