import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const PALETTE = ['#22D3EE', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6', '#EC4899', '#3B82F6', '#F97316', '#14B8A6', '#A3E635', '#F472B6', '#38BDF8'];

export default function ShotPieChart({ data, dataKey = 'count', nameKey = 'type' }) {
  if (!data?.length) return <EmptyState />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={data} dataKey={dataKey} nameKey={nameKey} innerRadius={55} outerRadius={90} paddingAngle={2}>
          {data.map((_, i) => (
            <Cell key={i} fill={PALETTE[i % PALETTE.length]} stroke="#0A0E17" strokeWidth={1} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ background: '#111827', border: '1px solid #1F2937', borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: '#F1F5F9', textTransform: 'capitalize' }}
        />
        <Legend
          verticalAlign="bottom"
          iconType="circle"
          wrapperStyle={{ fontSize: 11, textTransform: 'capitalize', color: '#64748B' }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function EmptyState() {
  return <div className="h-[260px] flex items-center justify-center text-xs text-text-muted">No data yet</div>;
}
