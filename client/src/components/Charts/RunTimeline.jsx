import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { EmptyState } from './ShotPieChart';

export default function RunTimeline({ data }) {
  if (!data?.length) return <EmptyState />;
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="#1F2937" vertical={false} />
        <XAxis dataKey="ball" tick={{ fill: '#64748B', fontSize: 11 }} label={{ value: 'Balls faced', position: 'insideBottom', offset: -2, fill: '#64748B', fontSize: 10 }} />
        <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
        <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1F2937', borderRadius: 8, fontSize: 12 }} />
        <Line type="monotone" dataKey="runs" stroke="#22D3EE" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
