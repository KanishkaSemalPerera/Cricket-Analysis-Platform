import React from 'react';
import { RadarChart as ReRadar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer } from 'recharts';
import { EmptyState } from './ShotPieChart';

export default function ScoringZonesRadar({ data }) {
  if (!data?.length) return <EmptyState />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ReRadar data={data} outerRadius={90}>
        <PolarGrid stroke="#1F2937" />
        <PolarAngleAxis dataKey="zone" tick={{ fill: '#64748B', fontSize: 10 }} />
        <PolarRadiusAxis tick={{ fill: '#64748B', fontSize: 9 }} axisLine={false} />
        <Radar dataKey="runs" stroke="#22D3EE" fill="#22D3EE" fillOpacity={0.25} />
      </ReRadar>
    </ResponsiveContainer>
  );
}
